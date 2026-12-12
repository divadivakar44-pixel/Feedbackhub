"""Public (unauthenticated) endpoints for viewing forms and submitting feedback."""

import logging

from fastapi import APIRouter, BackgroundTasks, Depends, Request, status
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session

from app.dependencies import get_db
from app.schemas.response import PublicFormRead, ResponseSubmit, SubmissionResult
from app.services import response_service
from app.services.sentiment_service import analyze_response_task

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/public", tags=["public"])
limiter = Limiter(key_func=get_remote_address)


@router.get("/forms/{slug}", response_model=PublicFormRead)
async def get_public_form(slug: str, db: Session = Depends(get_db)) -> PublicFormRead:
    """Return a public form (no owner info). 404 if unknown, 410 if inactive."""
    form = response_service.get_public_form(db, slug)
    return PublicFormRead.model_validate(form)


@router.post(
    "/forms/{slug}/responses",
    response_model=SubmissionResult,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("10/minute")
async def submit_response(
    request: Request,
    slug: str,
    payload: ResponseSubmit,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
) -> SubmissionResult:
    """Submit feedback for an active form; sentiment analysis runs in the background."""
    form = response_service.get_public_form(db, slug)
    response = response_service.create_response(db, form, payload)
    background_tasks.add_task(analyze_response_task, response.id)
    return SubmissionResult(id=response.id)
