"""Owner-side endpoints for managing form responses."""

import logging
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, Query, status
from fastapi import Response as HttpResponse
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.models.response import SentimentLabel
from app.schemas.response import (
    ResponseFilters,
    ResponseListItem,
    ResponseListPage,
    ResponseRead,
)
from app.services import response_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1", tags=["responses"])


def _filters(
    rating: int | None = Query(None, ge=1, le=5),
    sentiment: SentimentLabel | None = Query(None),
    date_from: datetime | None = Query(None),
    date_to: datetime | None = Query(None),
) -> ResponseFilters:
    """Build filters from query params."""
    return ResponseFilters(rating=rating, sentiment=sentiment, date_from=date_from, date_to=date_to)


@router.get("/forms/{form_id}/responses", response_model=ResponseListPage)
async def list_form_responses(
    form_id: int,
    filters: ResponseFilters = Depends(_filters),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    user: Any = Depends(get_current_user),
) -> ResponseListPage:
    """List responses for an owned form with filters and pagination."""
    form = response_service.get_owned_form(db, form_id, user)
    items, total = response_service.list_responses(db, form, filters, page, page_size)
    return ResponseListPage(
        items=[ResponseListItem.model_validate(i) for i in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/forms/{form_id}/responses/export")
async def export_form_responses(
    form_id: int,
    filters: ResponseFilters = Depends(_filters),
    db: Session = Depends(get_db),
    user: Any = Depends(get_current_user),
) -> HttpResponse:
    """Export filtered responses as CSV."""
    form = response_service.get_owned_form(db, form_id, user)
    content = response_service.export_csv(db, form, filters)
    return HttpResponse(
        content=content,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="form-{form.id}-responses.csv"'},
    )


@router.get("/responses/{response_id}", response_model=ResponseRead)
async def get_response(
    response_id: int,
    db: Session = Depends(get_db),
    user: Any = Depends(get_current_user),
) -> ResponseRead:
    """Return full detail of one response."""
    response = response_service.get_owned_response(db, response_id, user)
    return response_service.to_response_read(response)


@router.delete("/responses/{response_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_response(
    response_id: int,
    db: Session = Depends(get_db),
    user: Any = Depends(get_current_user),
) -> None:
    """Delete a response."""
    response = response_service.get_owned_response(db, response_id, user)
    response_service.delete_response(db, response)
