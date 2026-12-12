"""QR code generation (no database storage)."""

import io
import logging
from typing import Literal

import qrcode
import qrcode.image.svg

from app.config import get_settings

logger = logging.getLogger(__name__)

QrFormat = Literal["png", "svg"]


def build_form_url(slug: str) -> str:
    """Return the public feedback URL for a form slug."""
    base = get_settings().FRONTEND_URL.rstrip("/")
    return f"{base}/f/{slug}"


def generate_qr(slug: str, fmt: QrFormat = "png") -> tuple[bytes, str]:
    """Generate a QR code for the form's public URL.

    Returns a tuple of (image bytes, media type).
    """
    url = build_form_url(slug)
    if fmt == "svg":
        img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, box_size=10)
        media_type = "image/svg+xml"
    else:
        img = qrcode.make(url, box_size=10, border=4)
        media_type = "image/png"
    buf = io.BytesIO()
    img.save(buf)
    logger.info("Generated %s QR code for slug %s", fmt, slug)
    return buf.getvalue(), media_type
