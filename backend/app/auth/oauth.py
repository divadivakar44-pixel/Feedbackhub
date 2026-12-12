"""Google OAuth ID-token verification.

CSRF/state note: the frontend uses Google Identity Services and posts the signed ID token
directly (no redirect/code flow), so no ``state`` parameter is needed. The token's signature,
audience (our GOOGLE_CLIENT_ID), issuer and expiry are verified here. If a redirect-based
authorization-code flow is added later, a random ``state`` must be bound to the user session
and checked on callback.
"""

import logging
from dataclasses import dataclass

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from app.config import get_settings

logger = logging.getLogger(__name__)

_VALID_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


@dataclass(frozen=True)
class GoogleUser:
    """Verified Google identity."""

    email: str
    full_name: str | None
    email_verified: bool


def verify_google_token(token: str) -> GoogleUser | None:
    """Verify a Google ID token; return the identity or None if invalid."""
    client_id = get_settings().GOOGLE_CLIENT_ID
    if not client_id:
        logger.error("GOOGLE_CLIENT_ID is not configured")
        return None
    try:
        info = id_token.verify_oauth2_token(token, google_requests.Request(), client_id)
    except ValueError:
        logger.warning("Google ID token verification failed")
        return None
    if info.get("iss") not in _VALID_ISSUERS or not info.get("email"):
        return None
    return GoogleUser(
        email=str(info["email"]).lower(),
        full_name=info.get("name"),
        email_verified=bool(info.get("email_verified")),
    )
