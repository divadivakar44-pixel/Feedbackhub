"""Shared fixtures: in-memory SQLite DB, TestClient, users and auth headers."""

import os

# Must be set before any ``app`` import (settings and engine read these at import time).
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-0123456789"
os.environ["ANTHROPIC_API_KEY"] = ""
os.environ["GOOGLE_CLIENT_ID"] = "test-client-id"

from collections.abc import Callable, Generator  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import Session, sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app import models  # noqa: E402,F401
from app.auth.jwt import create_access_token, hash_password  # noqa: E402
from app.database import Base, get_db  # noqa: E402
from app.main import app, limiter  # noqa: E402
from app.models.form import Form, Question, QuestionType  # noqa: E402
from app.models.user import User  # noqa: E402
from app.routers import auth as auth_router  # noqa: E402
from app.routers import public as public_router  # noqa: E402
from app.routers import sentiment as sentiment_router  # noqa: E402
from app.services import sentiment_service  # noqa: E402

PASSWORD = "password123"


@pytest.fixture
def engine():
    eng = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=eng)
    yield eng
    Base.metadata.drop_all(bind=eng)
    eng.dispose()


@pytest.fixture
def session_factory(engine, monkeypatch) -> sessionmaker[Session]:
    factory = sessionmaker(bind=engine, autocommit=False, autoflush=False)
    # Background tasks open their own session through SessionLocal.
    monkeypatch.setattr(sentiment_service, "SessionLocal", factory)
    return factory


@pytest.fixture
def db(session_factory) -> Generator[Session, None, None]:
    session = session_factory()
    yield session
    session.close()


@pytest.fixture(autouse=True)
def _reset_state() -> Generator[None, None, None]:
    """Reset all slowapi limiters and the sentiment client factory between tests."""
    for lim in (limiter, auth_router.limiter, public_router.limiter, sentiment_router.limiter):
        lim.reset()
    sentiment_service.set_client_factory(None)
    sentiment_service.clear_summary_cache()
    yield
    sentiment_service.set_client_factory(None)
    sentiment_service.clear_summary_cache()


@pytest.fixture
def client(session_factory) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        s = session_factory()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def make_user(db: Session) -> Callable[..., User]:
    counter = {"n": 0}

    def _make(
        email: str | None = None,
        password: str = PASSWORD,
        is_admin: bool = False,
        is_active: bool = True,
        full_name: str = "Test User",
    ) -> User:
        counter["n"] += 1
        user = User(
            email=email or f"user{counter['n']}@example.com",
            hashed_password=hash_password(password),
            full_name=full_name,
            is_admin=is_admin,
            is_active=is_active,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    return _make


def headers_for(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token({'sub': str(user.id)})}"}


@pytest.fixture
def user(make_user) -> User:
    return make_user("owner@example.com")


@pytest.fixture
def other_user(make_user) -> User:
    return make_user("other@example.com")


@pytest.fixture
def admin_user(make_user) -> User:
    return make_user("admin@example.com", is_admin=True)


@pytest.fixture
def auth_headers(user: User) -> dict[str, str]:
    return headers_for(user)


@pytest.fixture
def other_headers(other_user: User) -> dict[str, str]:
    return headers_for(other_user)


@pytest.fixture
def admin_headers(admin_user: User) -> dict[str, str]:
    return headers_for(admin_user)


@pytest.fixture
def make_form(db: Session) -> Callable[..., Form]:
    def _make(owner: User, title: str = "My Form", is_active: bool = True, slug: str | None = None):
        form = Form(
            user_id=owner.id,
            title=title,
            slug=slug or f"slug-{owner.id}-{title.replace(' ', '-')}",
            is_active=is_active,
        )
        form.questions = [
            Question(text="Rate us", type=QuestionType.rating, required=True, position=0),
            Question(text="Comments", type=QuestionType.text, required=False, position=1),
            Question(
                text="Pick one",
                type=QuestionType.multiple_choice,
                options=["a", "b"],
                required=False,
                position=2,
            ),
            Question(text="Recommend?", type=QuestionType.yes_no, required=False, position=3),
        ]
        db.add(form)
        db.commit()
        db.refresh(form)
        return form

    return _make


@pytest.fixture
def form(make_form, user: User) -> Form:
    return make_form(user)


def qid(form: Form, type_: QuestionType) -> int:
    return next(q.id for q in form.questions if q.type == type_)
