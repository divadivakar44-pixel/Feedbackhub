"""Sentiment analysis endpoints."""

import logging
from typing import Any

from fastapi import APIRouter, Depends, Query, Request
from fastapi.concurrency import run_in_threadpool
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.dependencies import get_current_user, get_db
from app.exceptions import AppError, NotFoundError
from app.models.form import Form
from app.models.response import Answer, Response
from app.schemas.sentiment import FormSentimentSummaryOut, ResponseSentimentOut, SentimentCounts
from app.services import sentiment_service

logger = logging.getLogger(__name__)
router = APIRouter(tags=["sentiment"])
limiter = Limiter(key_func=get_remote_address)


class ServiceUnavailableError(AppError):
    status_code = 503
    default_detail = "Sentiment analysis is unavailable"


def _check_owner(user: Any, form: Form) -> None:
    if not (getattr(user, "is_admin", False) or form.user_id == user.id):
        raise NotFoundError("Form not found")  # 404, not 403: do not leak existence


@router.post("/responses/{response_id}/analyze", response_model=ResponseSentimentOut)
@limiter.limit("10/minute")
async def analyze_response(
    request: Request,
    response_id: int,
    force: bool = Query(False, description="Re-run even if already analyzed"),
    db: Session = Depends(get_db),
    user: Any = Depends(get_current_user),
) -> ResponseSentimentOut:
    """Run sentiment analysis for a response (no-op if already analyzed unless force=true)."""
    response = db.scalar(
        select(Response)
        .where(Response.id == response_id)
        .options(joinedload(Response.answers).joinedload(Answer.question))
    )
    if response is None:
        raise NotFoundError("Response not found")
    form = db.get(Form, response.form_id)
    if form is None:
        raise NotFoundError("Form not found")
    _check_owner(user, form)
    ok = await run_in_threadpool(sentiment_service.analyze_response, db, response, None, force)
    if not ok and response.sentiment_label is None:
        raise ServiceUnavailableError("Analysis could not be completed; try again later")
    return ResponseSentimentOut(
        response_id=response.id,
        sentiment_label=response.sentiment_label,
        sentiment_score=response.sentiment_score,
        sentiment_summary=response.sentiment_summary,
        sentiment_keywords=response.sentiment_keywords,
        analyzed=response.sentiment_label is not None,
    )


@router.get("/forms/{form_id}/sentiment/summary", response_model=FormSentimentSummaryOut)
async def form_sentiment_summary(
    form_id: int, db: Session = Depends(get_db), user: Any = Depends(get_current_user)
) -> FormSentimentSummaryOut:
    """Sentiment counts plus AI themes and keywords for a form."""
    form = db.get(Form, form_id)
    if form is None:
        raise NotFoundError("Form not found")
    _check_owner(user, form)
    counts, avg = sentiment_service.sentiment_counts(db, form_id)
    summary = await run_in_threadpool(sentiment_service.summarize_form_cached, db, form_id)
    return FormSentimentSummaryOut(
        form_id=form_id,
        counts=SentimentCounts(**counts),
        average_score=avg,
        themes=summary.themes,
        keywords=summary.keywords,
        overview=summary.overview,
        ai_available=bool(summary.themes or summary.overview),
    )
