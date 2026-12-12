"""Business logic for public submissions and owner-side response management."""

import csv
import io
import logging
import re
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.exceptions import AppError, NotFoundError
from app.models.form import Form, Question, QuestionType
from app.models.response import Answer, Response
from app.schemas.response import (
    AnswerRead,
    ResponseFilters,
    ResponseListItem,
    ResponseRead,
    ResponseSubmit,
)

logger = logging.getLogger(__name__)

MAX_TEXT_LENGTH = 5000
RATING_MIN, RATING_MAX = 1, 5
_TAG_RE = re.compile(r"<[^>]*>")
_FORMULA_CHARS = ("=", "+", "-", "@", "\t", "\r")


class ValidationFailed(AppError):
    """Submission failed validation (422)."""

    status_code = 422
    default_detail = "Invalid submission"


class FormInactive(AppError):
    """Form no longer accepts responses (410)."""

    status_code = 410
    default_detail = "This form is no longer accepting responses"


def sanitize_text(value: str, max_length: int = MAX_TEXT_LENGTH) -> str:
    """Strip HTML tags and cap the length.

    Output is deliberately NOT HTML-escaped: escaping is the renderer's job (React escapes on
    render), and storing escaped text double-escapes it in the UI and corrupts CSV/AI input.
    """
    return _TAG_RE.sub("", value).strip()[:max_length]


def csv_safe(value: Any) -> str:
    """Convert a value to a CSV cell, neutralising spreadsheet formula injection."""
    if value is None:
        return ""
    text = str(value)
    if text.startswith(_FORMULA_CHARS):
        return "'" + text
    return text


def get_public_form(db: Session, slug: str) -> Form:
    """Fetch a form by slug for public display; 404 if missing, 410 if inactive."""
    form = db.scalar(select(Form).options(selectinload(Form.questions)).where(Form.slug == slug))
    if form is None:
        raise NotFoundError("Form not found")
    if not form.is_active:
        raise FormInactive()
    return form


def _validate_answer(question: Question, raw: Any) -> Any:
    """Validate and normalise one answer value against its question."""
    qtype = question.type
    if qtype == QuestionType.rating:
        if isinstance(raw, bool) or not isinstance(raw, int) or not RATING_MIN <= raw <= RATING_MAX:
            raise ValidationFailed(
                f"Question {question.id}: rating must be {RATING_MIN}-{RATING_MAX}"
            )
        return raw
    if qtype == QuestionType.text:
        if not isinstance(raw, str):
            raise ValidationFailed(f"Question {question.id}: text answer required")
        return sanitize_text(raw)
    if qtype == QuestionType.multiple_choice:
        options = question.options if isinstance(question.options, list) else []
        if not isinstance(raw, str) or raw not in options:
            raise ValidationFailed(f"Question {question.id}: invalid choice")
        return raw
    if qtype == QuestionType.yes_no:
        if isinstance(raw, bool):
            return raw
        if isinstance(raw, str) and raw.lower() in ("yes", "no"):
            return raw.lower() == "yes"
        raise ValidationFailed(f"Question {question.id}: yes/no answer required")
    raise ValidationFailed(f"Question {question.id}: unsupported type")


def create_response(db: Session, form: Form, payload: ResponseSubmit) -> Response:
    """Validate answers against the form and persist Response + Answers."""
    questions = {q.id: q for q in form.questions}
    seen: set[int] = set()
    answers: list[Answer] = []
    ratings: list[int] = []

    for item in payload.answers:
        question = questions.get(item.question_id)
        if question is None:
            raise ValidationFailed(f"Unknown question {item.question_id}")
        if item.question_id in seen:
            raise ValidationFailed(f"Duplicate answer for question {item.question_id}")
        seen.add(item.question_id)
        empty = item.value is None or (isinstance(item.value, str) and not item.value.strip())
        if empty:
            if question.required:
                raise ValidationFailed(f"Question {question.id} is required")
            continue
        value = _validate_answer(question, item.value)
        if question.type == QuestionType.rating:
            ratings.append(value)
        answers.append(Answer(question_id=question.id, value=value))

    missing = [q.id for q in questions.values() if q.required and q.id not in seen]
    if missing:
        raise ValidationFailed(f"Missing required questions: {sorted(missing)}")

    overall = round(sum(ratings) / len(ratings)) if ratings else None
    name = sanitize_text(payload.respondent_name, 100) if payload.respondent_name else None
    response = Response(
        form_id=form.id,
        respondent_name=name or None,
        respondent_email=str(payload.respondent_email) if payload.respondent_email else None,
        overall_rating=overall,
        answers=answers,
    )
    db.add(response)
    db.commit()
    db.refresh(response)
    logger.info("Response %s created for form %s", response.id, form.id)
    return response


def get_owned_form(db: Session, form_id: int, user: Any) -> Form:
    """Return a form if the user owns it (or is admin)."""
    form = db.get(Form, form_id)
    if form is None:
        raise NotFoundError("Form not found")
    if form.user_id != user.id and not getattr(user, "is_admin", False):
        raise NotFoundError("Form not found")
    return form


def _apply_filters(stmt: Any, filters: ResponseFilters) -> Any:
    """Apply optional rating/sentiment/date filters."""
    if filters.rating is not None:
        stmt = stmt.where(Response.overall_rating == filters.rating)
    if filters.sentiment is not None:
        stmt = stmt.where(Response.sentiment_label == filters.sentiment)
    if filters.date_from is not None:
        stmt = stmt.where(Response.submitted_at >= filters.date_from)
    if filters.date_to is not None:
        stmt = stmt.where(Response.submitted_at <= filters.date_to)
    return stmt


def list_responses(
    db: Session, form: Form, filters: ResponseFilters, page: int, page_size: int
) -> tuple[list[Response], int]:
    """Return a page of responses and the total matching count."""
    base = _apply_filters(select(Response).where(Response.form_id == form.id), filters)
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    items = db.scalars(
        base.order_by(Response.submitted_at.desc(), Response.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(items), total


def get_owned_response(db: Session, response_id: int, user: Any) -> Response:
    """Return a response if its form belongs to the user (or user is admin)."""
    response = db.scalar(
        select(Response)
        .options(selectinload(Response.answers).selectinload(Answer.question))
        .where(Response.id == response_id)
    )
    if response is None:
        raise NotFoundError("Response not found")
    get_owned_form(db, response.form_id, user)
    return response


def to_response_read(response: Response) -> ResponseRead:
    """Build the detail schema including question context."""
    answers = sorted(response.answers, key=lambda a: a.question.position)
    data = ResponseListItem.model_validate(response, from_attributes=True).model_dump()
    return ResponseRead(
        **data,
        sentiment_summary=response.sentiment_summary,
        sentiment_keywords=response.sentiment_keywords,
        answers=[
            AnswerRead(
                question_id=a.question_id,
                question_text=a.question.text,
                question_type=a.question.type,
                value=a.value,
            )
            for a in answers
        ],
    )


def delete_response(db: Session, response: Response) -> None:
    """Delete a response (answers cascade)."""
    db.delete(response)
    db.commit()
    logger.info("Response %s deleted", response.id)


def export_csv(db: Session, form: Form, filters: ResponseFilters) -> str:
    """Render filtered responses as CSV with formula-injection protection."""
    questions = list(form.questions)
    stmt = _apply_filters(
        select(Response).options(selectinload(Response.answers)).where(Response.form_id == form.id),
        filters,
    ).order_by(Response.submitted_at.asc(), Response.id.asc())
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "id",
            "submitted_at",
            "respondent_name",
            "respondent_email",
            "overall_rating",
            "sentiment_label",
            "sentiment_score",
        ]
        + [csv_safe(q.text) for q in questions]
    )
    for r in db.scalars(stmt).all():
        by_q = {a.question_id: a.value for a in r.answers}
        label = r.sentiment_label.value if r.sentiment_label else None
        writer.writerow(
            [
                r.id,
                r.submitted_at.isoformat() if r.submitted_at else "",
                csv_safe(r.respondent_name),
                csv_safe(r.respondent_email),
                r.overall_rating if r.overall_rating is not None else "",
                label or "",
                r.sentiment_score if r.sentiment_score is not None else "",
            ]
            + [csv_safe(by_q.get(q.id)) for q in questions]
        )
    return buf.getvalue()
