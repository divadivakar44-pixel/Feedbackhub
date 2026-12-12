"""Admin business logic: user management and platform statistics."""

import logging

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.exceptions import ForbiddenError, NotFoundError
from app.models import Form, Response, SentimentLabel, User
from app.schemas.admin import AdminUserUpdate, PlatformStats

logger = logging.getLogger(__name__)


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def list_users(
    db: Session, search: str | None = None, page: int = 1, page_size: int = 20
) -> tuple[list[User], int]:
    """Return a page of users (optionally filtered by email/name) and the total count."""
    stmt = select(User)
    if search and search.strip():
        pattern = f"%{_escape_like(search.strip())}%"
        stmt = stmt.where(
            User.email.ilike(pattern, escape="\\") | User.full_name.ilike(pattern, escape="\\")
        )
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    users = db.scalars(stmt.order_by(User.id).offset((page - 1) * page_size).limit(page_size)).all()
    return list(users), total


def update_user(db: Session, admin: User, user_id: int, data: AdminUserUpdate) -> User:
    """Update flags on a user. Admins cannot deactivate or demote themselves."""
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundError("User not found")
    if user.id == admin.id:
        if data.is_active is False:
            raise ForbiddenError("Admins cannot deactivate themselves")
        if data.is_admin is False:
            raise ForbiddenError("Admins cannot remove their own admin rights")
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    logger.info(
        "Admin %s updated user %s: %s", admin.id, user.id, data.model_dump(exclude_none=True)
    )
    return user


def get_platform_stats(db: Session) -> PlatformStats:
    """Aggregate platform-wide counts."""
    total_users = db.scalar(select(func.count(User.id))) or 0
    active_users = db.scalar(select(func.count(User.id)).where(User.is_active.is_(True))) or 0
    total_forms = db.scalar(select(func.count(Form.id))) or 0
    total_responses = db.scalar(select(func.count(Response.id))) or 0
    sentiment: dict[str, int] = {label.value: 0 for label in SentimentLabel}
    rows = db.execute(
        select(Response.sentiment_label, func.count(Response.id))
        .where(Response.sentiment_label.is_not(None))
        .group_by(Response.sentiment_label)
    ).all()
    for label, count in rows:
        sentiment[label.value] = count
    return PlatformStats(
        total_users=total_users,
        active_users=active_users,
        total_forms=total_forms,
        total_responses=total_responses,
        responses_by_sentiment=sentiment,
    )
