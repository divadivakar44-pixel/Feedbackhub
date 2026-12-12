"""FastAPI application entrypoint."""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from slowapi.util import get_remote_address

from app.config import get_settings
from app.exceptions import register_exception_handlers
from app.middleware import BodySizeLimitMiddleware

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)

settings = get_settings()
limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])

app = FastAPI(title="FeedbackHub API", version="0.1.0")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]
app.add_middleware(SlowAPIMiddleware)
app.add_middleware(BodySizeLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
register_exception_handlers(app)

from app.routers.sentiment import router as sentiment_router  # noqa: E402

app.include_router(sentiment_router, prefix="/api/v1")

# Routers are included under /api/v1 in Phase 2, e.g.:
# app.include_router(auth_router, prefix="/api/v1")
from app.routers.auth import router as auth_router  # noqa: E402

app.include_router(auth_router, prefix="/api/v1")
from app.routers.forms import router as forms_router  # noqa: E402

app.include_router(forms_router, prefix="/api/v1")
from app.routers.admin import router as admin_router  # noqa: E402

app.include_router(admin_router, prefix="/api/v1")

from app.routers.dashboard import router as dashboard_router  # noqa: E402

app.include_router(dashboard_router, prefix="/api/v1")


from app.routers.public import router as public_router  # noqa: E402
from app.routers.responses import router as responses_router  # noqa: E402

app.include_router(public_router)
app.include_router(responses_router)


@app.get("/health")
async def health() -> dict[str, str]:
    """Liveness probe."""
    return {"status": "ok"}
