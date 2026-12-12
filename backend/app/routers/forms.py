"""Form management endpoints (owner/admin only)."""

import logging
from typing import Literal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.form import (
    FormCreate,
    FormListItem,
    FormRead,
    FormStatusUpdate,
    FormUpdate,
)
from app.services import form_service, qr_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/forms", tags=["forms"])


@router.get("", response_model=list[FormListItem])
async def list_forms(
    db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> list[FormListItem]:
    """List the current user's forms."""
    return form_service.list_forms(db, user)


@router.post("", response_model=FormRead, status_code=status.HTTP_201_CREATED)
async def create_form(
    data: FormCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> FormRead:
    """Create a form with questions."""
    return FormRead.model_validate(form_service.create_form(db, user, data))


@router.get("/{form_id}", response_model=FormRead)
async def get_form(
    form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> FormRead:
    """Get form detail."""
    return FormRead.model_validate(form_service.get_form_for_user(db, form_id, user))


@router.put("/{form_id}", response_model=FormRead)
async def update_form(
    form_id: int,
    data: FormUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> FormRead:
    """Update a form and replace its questions."""
    return FormRead.model_validate(form_service.update_form(db, user, form_id, data))


@router.delete("/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_form(
    form_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)
) -> Response:
    """Delete a form."""
    form_service.delete_form(db, user, form_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.patch("/{form_id}/status", response_model=FormRead)
async def update_form_status(
    form_id: int,
    data: FormStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> FormRead:
    """Activate or deactivate a form."""
    return FormRead.model_validate(form_service.set_status(db, user, form_id, data.is_active))


@router.get("/{form_id}/qr")
async def get_form_qr(
    form_id: int,
    format: Literal["png", "svg"] = Query("png"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Response:
    """Return a QR code (PNG or SVG) pointing to the public form URL."""
    form = form_service.get_form_for_user(db, form_id, user)
    content, media_type = qr_service.generate_qr(form.slug, format)
    return Response(content=content, media_type=media_type)
