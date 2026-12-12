"""Business logic for forms and questions."""

import logging
import secrets
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.exceptions import AppError, NotFoundError
from app.models.form import Form, Question
from app.models.response import Answer, Response
from app.models.user import User
from app.schemas.form import FormCreate, FormListItem, FormUpdate, QuestionCreate

logger = logging.getLogger(__name__)

_SLUG_ATTEMPTS = 10


def generate_unique_slug(db: Session) -> str:
    """Generate a URL-safe, non-guessable slug not yet used by any form."""
    for _ in range(_SLUG_ATTEMPTS):
        slug = secrets.token_urlsafe(9)  # 12 chars, 72 bits of entropy
        exists = db.execute(select(Form.id).where(Form.slug == slug)).first()
        if exists is None:
            return slug
    raise RuntimeError("Could not generate a unique slug")


def _build_questions(items: list[QuestionCreate]) -> list[Question]:
    return [
        Question(text=q.text, type=q.type, options=q.options, required=q.required, position=i)
        for i, q in enumerate(items)
    ]


class InvalidQuestionError(AppError):
    """Question update payload is inconsistent with the stored form (422)."""

    status_code = 422
    default_detail = "Invalid question reference"


def _sync_questions(db: Session, form: Form, items: list[QuestionCreate]) -> list[Question]:
    """Merge payload questions into the form's existing ones.

    Matching ids are updated in place (so their answers survive), new ones are inserted and
    only questions absent from the payload are removed (via delete-orphan).
    """
    existing = {q.id: q for q in form.questions}
    seen: set[int] = set()
    result: list[Question] = []
    for position, item in enumerate(items):
        if item.id is None:
            result.append(
                Question(
                    text=item.text,
                    type=item.type,
                    options=item.options,
                    required=item.required,
                    position=position,
                )
            )
            continue
        question = existing.get(item.id)
        if question is None or item.id in seen:
            raise InvalidQuestionError(f"Unknown or duplicate question id {item.id}")
        seen.add(item.id)
        if question.type != item.type:
            has_answers = db.scalar(
                select(func.count(Answer.id)).where(Answer.question_id == question.id)
            )
            if has_answers:
                raise InvalidQuestionError(
                    f"Question {item.id} already has answers; its type cannot change"
                )
        question.text = item.text
        question.type = item.type
        question.options = item.options
        question.required = item.required
        question.position = position
        result.append(question)
    return result


def get_form_for_user(db: Session, form_id: int, user: User) -> Form:
    """Fetch a form with questions; raise if missing or not owned (admins bypass)."""
    form = db.execute(
        select(Form).options(selectinload(Form.questions)).where(Form.id == form_id)
    ).scalar_one_or_none()
    if form is None:
        raise NotFoundError("Form not found")
    if form.user_id != user.id and not user.is_admin:
        logger.warning("User %s denied access to form %s", user.id, form_id)
        raise NotFoundError("Form not found")  # 404, not 403: do not leak existence
    return form


def list_forms(db: Session, user: User) -> list[FormListItem]:
    """List the user's forms with question and response counts."""
    q_count = select(func.count(Question.id)).where(Question.form_id == Form.id).scalar_subquery()
    r_count = select(func.count(Response.id)).where(Response.form_id == Form.id).scalar_subquery()
    rows = db.execute(
        select(
            Form.id,
            Form.title,
            Form.description,
            Form.slug,
            Form.is_active,
            Form.created_at,
            q_count.label("question_count"),
            r_count.label("response_count"),
        )
        .where(Form.user_id == user.id)
        .order_by(Form.created_at.desc(), Form.id.desc())
    ).all()
    return [FormListItem.model_validate(r, from_attributes=True) for r in rows]


def create_form(db: Session, user: User, data: FormCreate) -> Form:
    """Create a form with its questions."""
    form = Form(
        user_id=user.id,
        title=data.title,
        description=data.description,
        is_active=data.is_active,
        slug=generate_unique_slug(db),
    )
    form.questions = _build_questions(data.questions)
    db.add(form)
    db.commit()
    db.refresh(form)
    logger.info("User %s created form %s", user.id, form.id)
    return form


def update_form(db: Session, user: User, form_id: int, data: FormUpdate) -> Form:
    """Replace a form's fields and questions."""
    form = get_form_for_user(db, form_id, user)
    form.title = data.title
    form.description = data.description
    if data.is_active is not None:
        form.is_active = data.is_active
    form.questions = _sync_questions(db, form, data.questions)  # delete-orphan drops removed
    form.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(form)
    logger.info("User %s updated form %s", user.id, form.id)
    return form


def set_status(db: Session, user: User, form_id: int, is_active: bool) -> Form:
    """Activate or deactivate a form."""
    form = get_form_for_user(db, form_id, user)
    form.is_active = is_active
    db.commit()
    db.refresh(form)
    logger.info("User %s set form %s active=%s", user.id, form.id, is_active)
    return form


def delete_form(db: Session, user: User, form_id: int) -> None:
    """Delete a form (cascades to questions and responses)."""
    form = get_form_for_user(db, form_id, user)
    db.delete(form)
    db.commit()
    logger.info("User %s deleted form %s", user.id, form_id)
