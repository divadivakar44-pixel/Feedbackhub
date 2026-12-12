"""Database engine, session factory and FastAPI dependency."""

import logging
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import get_settings
from app.models.base import Base

logger = logging.getLogger(__name__)

DATABASE_URL: str = get_settings().DATABASE_URL
if not DATABASE_URL:
    logger.warning("DATABASE_URL is not set; database operations will fail.")

# create_engine is lazy: no connection is made until first use.
engine = create_engine(DATABASE_URL or "postgresql://", pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


__all__ = ["Base", "engine", "SessionLocal", "get_db"]
