"""Admin endpoints (admin only)."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.dependencies import get_db, require_admin
from app.models import User
from app.schemas.admin import AdminUserList, AdminUserRead, AdminUserUpdate, PlatformStats
from app.services import admin_service

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=AdminUserList)
async def list_users(
    search: str | None = Query(None, max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> AdminUserList:
    users, total = admin_service.list_users(db, search, page, page_size)
    return AdminUserList(
        items=[AdminUserRead.model_validate(u) for u in users],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.put("/users/{user_id}", response_model=AdminUserRead)
async def update_user(
    user_id: int,
    payload: AdminUserUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
) -> User:
    return admin_service.update_user(db, admin, user_id, payload)


@router.get("/stats", response_model=PlatformStats)
async def platform_stats(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> PlatformStats:
    return admin_service.get_platform_stats(db)
