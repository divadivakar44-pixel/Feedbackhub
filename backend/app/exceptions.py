"""Domain exceptions and their FastAPI handlers."""

import logging

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


class AppError(Exception):
    """Base class for application errors."""

    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    default_detail: str = "Internal server error"

    def __init__(self, detail: str | None = None) -> None:
        self.detail = detail or self.default_detail
        super().__init__(self.detail)


class NotFoundError(AppError):
    """Resource not found (404)."""

    status_code = status.HTTP_404_NOT_FOUND
    default_detail = "Resource not found"


class ConflictError(AppError):
    """Resource conflict (409)."""

    status_code = status.HTTP_409_CONFLICT
    default_detail = "Resource already exists"


class ForbiddenError(AppError):
    """Insufficient permissions (403)."""

    status_code = status.HTTP_403_FORBIDDEN
    default_detail = "Forbidden"


class UnauthorizedError(AppError):
    """Authentication failed (401)."""

    status_code = status.HTTP_401_UNAUTHORIZED
    default_detail = "Not authenticated"


async def app_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Convert AppError subclasses into JSON responses."""
    if not isinstance(exc, AppError):
        return await unhandled_error_handler(request, exc)
    headers = {"WWW-Authenticate": "Bearer"} if exc.status_code == 401 else None
    return JSONResponse(
        status_code=exc.status_code, content={"detail": exc.detail}, headers=headers
    )


async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    """Log and mask unexpected errors."""
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


def register_exception_handlers(app: FastAPI) -> None:
    """Register all exception handlers on the app."""
    app.add_exception_handler(AppError, app_error_handler)
    app.add_exception_handler(Exception, unhandled_error_handler)
