"""Business logic for authentication."""

import logging
from datetime import UTC, datetime, timedelta
from functools import cache

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.jwt import (
    create_access_token,
    create_refresh_token,
    hash_password,
    verify_password,
    verify_refresh_token,
)
from app.auth.oauth import verify_google_token
from app.config import get_settings
from app.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.models.user import RefreshToken, User
from app.schemas.auth import TokenResponse, UserRegister, UserUpdate

logger = logging.getLogger(__name__)


@cache
def _dummy_hash() -> str:
    """A valid bcrypt hash used to equalise timing when the account does not exist."""
    return hash_password("dummy-password-for-timing")


def _revoke_all_refresh_tokens(db: Session, user_id: int) -> None:
    """Mark every live refresh token of the user as revoked (caller commits)."""
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user_id, RefreshToken.revoked.is_(False))
        .values(revoked=True)
    )


def get_user_by_email(db: Session, email: str) -> User | None:
    """Find a user by (case-insensitive) email."""
    return db.scalar(select(User).where(User.email == email.lower()))


def _issue_tokens(db: Session, user: User) -> TokenResponse:
    """Create an access/refresh pair and persist the refresh token."""
    refresh = create_refresh_token({"sub": str(user.id)})
    db.add(
        RefreshToken(
            user_id=user.id,
            token=refresh,
            expires_at=datetime.now(UTC) + timedelta(days=get_settings().REFRESH_TOKEN_EXPIRE_DAYS),
        )
    )
    db.commit()
    return TokenResponse(
        access_token=create_access_token({"sub": str(user.id)}), refresh_token=refresh
    )


def register_user(db: Session, data: UserRegister) -> User:
    """Create a new email/password user."""
    if get_user_by_email(db, data.email):
        raise ConflictError("Email already registered")
    user = User(
        email=data.email.lower(),
        hashed_password=hash_password(data.password),
        full_name=data.full_name,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:  # concurrent registration with the same email
        db.rollback()
        raise ConflictError("Email already registered") from exc
    db.refresh(user)
    logger.info("User registered id=%s", user.id)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    """Validate credentials and return the user."""
    user = get_user_by_email(db, email)
    if user is None or not user.hashed_password:
        verify_password(password, _dummy_hash())  # constant-ish time for unknown emails
        raise UnauthorizedError("Incorrect email or password")
    if not verify_password(password, user.hashed_password):
        raise UnauthorizedError("Incorrect email or password")
    if not user.is_active:
        raise ForbiddenError("Account is disabled")
    return user


def login_google(db: Session, id_token_str: str) -> User:
    """Log in (or register) a user from a Google ID token."""
    info = verify_google_token(id_token_str)
    if info is None or not info.email_verified:
        raise UnauthorizedError("Invalid Google token")
    user = get_user_by_email(db, info.email)
    if user is None:
        user = User(
            email=info.email,
            full_name=info.full_name,
            oauth_provider="google",
            is_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        logger.info("User registered via Google id=%s", user.id)
    elif not user.is_active:
        raise ForbiddenError("Account is disabled")
    elif not user.is_verified:
        # Pre-hijack defence: an unverified password account may have been created by someone
        # who does not own the mailbox. Google proves ownership, so drop the planted password
        # and any sessions that were opened with it.
        if user.hashed_password:
            logger.warning("Clearing password of unverified account %s on Google login", user.id)
            user.hashed_password = None
            _revoke_all_refresh_tokens(db, user.id)
        user.is_verified = True
        user.oauth_provider = user.oauth_provider or "google"
        db.commit()
        db.refresh(user)
    return user


def create_session(db: Session, user: User) -> TokenResponse:
    """Issue tokens for an authenticated user."""
    return _issue_tokens(db, user)


def rotate_refresh_token(db: Session, token: str) -> TokenResponse:
    """Validate a refresh token, revoke it and issue a new pair."""
    payload = verify_refresh_token(token)
    if payload is None:
        raise UnauthorizedError("Invalid refresh token")
    stored = db.scalar(select(RefreshToken).where(RefreshToken.token == token))
    expires_at = stored.expires_at if stored is not None else None
    if expires_at is not None and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)  # some DBs return naive UTC datetimes
    if stored is None or stored.revoked or expires_at is None or expires_at <= datetime.now(UTC):
        raise UnauthorizedError("Invalid refresh token")
    user = db.get(User, stored.user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("Invalid refresh token")
    stored.revoked = True
    return _issue_tokens(db, user)


def revoke_refresh_token(db: Session, token: str) -> None:
    """Revoke a refresh token (idempotent)."""
    stored = db.scalar(select(RefreshToken).where(RefreshToken.token == token))
    if stored is not None and not stored.revoked:
        stored.revoked = True
        db.commit()


def update_profile(db: Session, user: User, data: UserUpdate) -> User:
    """Update the current user's profile."""
    if data.full_name is not None:
        user.full_name = data.full_name
    if data.password is not None:
        if user.hashed_password and not verify_password(
            data.current_password or "", user.hashed_password
        ):
            raise ForbiddenError("Current password is incorrect")
        user.hashed_password = hash_password(data.password)
        _revoke_all_refresh_tokens(db, user.id)
    db.commit()
    db.refresh(user)
    return user
