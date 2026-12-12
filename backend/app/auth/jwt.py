"""Password hashing and JWT helpers."""

import logging
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import bcrypt
import jwt

from app.config import get_settings

logger = logging.getLogger(__name__)

ACCESS = "access"
REFRESH = "refresh"


def hash_password(password: str) -> str:
    """Hash a plain password with bcrypt."""
    # bcrypt only uses the first 72 bytes; truncate explicitly to avoid errors in bcrypt>=5.
    return bcrypt.hashpw(password.encode("utf-8")[:72], bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str | None) -> bool:
    """Verify a plain password against a bcrypt hash."""
    if not hashed:
        return False
    try:
        return bcrypt.checkpw(plain.encode("utf-8")[:72], hashed.encode("utf-8"))
    except ValueError:
        return False


def _create_token(data: dict[str, Any], token_type: str, expires: timedelta) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        **data,
        "type": token_type,
        "iat": now,
        "exp": now + expires,
        "jti": uuid.uuid4().hex,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_access_token(data: dict[str, Any]) -> str:
    """Create a short-lived access token."""
    return _create_token(
        data, ACCESS, timedelta(minutes=get_settings().ACCESS_TOKEN_EXPIRE_MINUTES)
    )


def create_refresh_token(data: dict[str, Any]) -> str:
    """Create a long-lived refresh token (unique per call via jti)."""
    return _create_token(data, REFRESH, timedelta(days=get_settings().REFRESH_TOKEN_EXPIRE_DAYS))


def decode_token(token: str, expected_type: str) -> dict[str, Any] | None:
    """Decode and validate a token; return the payload or None if invalid/expired/wrong type."""
    settings = get_settings()
    try:
        payload: dict[str, Any] = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
    except jwt.PyJWTError:
        return None
    if payload.get("type") != expected_type or "sub" not in payload:
        return None
    return payload


def verify_access_token(token: str) -> dict[str, Any] | None:
    """Validate an access token."""
    return decode_token(token, ACCESS)


def verify_refresh_token(token: str) -> dict[str, Any] | None:
    """Validate a refresh token's signature, expiry and type."""
    return decode_token(token, REFRESH)
