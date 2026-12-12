"""Authentication endpoints."""

import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    GoogleAuthRequest,
    MessageResponse,
    RefreshRequest,
    TokenResponse,
    UserLogin,
    UserRegister,
    UserResponse,
    UserUpdate,
)
from app.services import auth_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])
# Same key function as the app-level limiter; per-route limits apply on top of defaults.
limiter = Limiter(key_func=get_remote_address)


def _auth_response(db: Session, user: User) -> AuthResponse:
    tokens = auth_service.create_session(db, user)
    return AuthResponse(**tokens.model_dump(), user=UserResponse.model_validate(user))


@router.post("/register", response_model=AuthResponse, status_code=201)
@limiter.limit("5/minute")
async def register(
    request: Request, data: UserRegister, db: Session = Depends(get_db)
) -> AuthResponse:
    """Create an account and return tokens."""
    user = auth_service.register_user(db, data)
    return _auth_response(db, user)


@router.post("/login", response_model=AuthResponse)
@limiter.limit("10/minute")
async def login(request: Request, db: Session = Depends(get_db)) -> AuthResponse:
    """Authenticate with email and password.

    Accepts application/x-www-form-urlencoded (``username`` = email, ``password``) or JSON
    (``{"email": ..., "password": ...}``).
    """
    try:
        if "application/json" in request.headers.get("content-type", ""):
            creds = UserLogin(**(await request.json()))
            email, password = str(creds.email), creds.password
        else:
            form = await request.form()
            email = str(form.get("username") or form.get("email") or "")
            password = str(form.get("password") or "")
            if not email or not password:
                raise ValueError("missing credentials")
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail="Invalid login payload") from exc
    user = auth_service.authenticate_user(db, email, password)
    return _auth_response(db, user)


@router.post("/google", response_model=AuthResponse)
@limiter.limit("10/minute")
async def google_login(
    request: Request, data: GoogleAuthRequest, db: Session = Depends(get_db)
) -> AuthResponse:
    """Log in or register with a Google ID token."""
    user = auth_service.login_google(db, data.id_token)
    return _auth_response(db, user)


@router.post("/refresh", response_model=TokenResponse)
@limiter.limit("20/minute")
async def refresh(
    request: Request, data: RefreshRequest, db: Session = Depends(get_db)
) -> TokenResponse:
    """Rotate the refresh token and issue a new access token."""
    return auth_service.rotate_refresh_token(db, data.refresh_token)


@router.post("/logout", response_model=MessageResponse)
@limiter.limit("20/minute")
async def logout(
    request: Request, data: RefreshRequest, db: Session = Depends(get_db)
) -> MessageResponse:
    """Revoke the given refresh token."""
    auth_service.revoke_refresh_token(db, data.refresh_token)
    return MessageResponse(message="Logged out")


@router.get("/me", response_model=UserResponse)
async def me(user: User = Depends(get_current_user)) -> User:
    """Return the current user."""
    return user


@router.put("/me", response_model=UserResponse)
async def update_me(
    data: UserUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> User:
    """Update the current user's profile."""
    return auth_service.update_profile(db, user, data)
