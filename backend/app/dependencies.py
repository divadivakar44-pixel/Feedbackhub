"""Shared FastAPI dependencies."""

import logging

from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.auth.jwt import verify_access_token
from app.database import get_db
from app.exceptions import ForbiddenError, UnauthorizedError
from app.models.user import User

__all__ = ["get_db", "get_current_user", "require_admin", "oauth2_scheme"]

logger = logging.getLogger(__name__)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


def get_current_user(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve the authenticated, active user from the Bearer access token."""
    if not token:
        raise UnauthorizedError("Not authenticated")
    payload = verify_access_token(token)
    if payload is None:
        raise UnauthorizedError("Invalid or expired token")
    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError):
        raise UnauthorizedError("Invalid token") from None
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("User not found or inactive")
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    """Ensure the current user is an admin."""
    if not user.is_admin:
        raise ForbiddenError("Admin privileges required")
    return user
