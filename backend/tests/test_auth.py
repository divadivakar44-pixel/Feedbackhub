"""Auth endpoint tests, including refresh rotation and logout revocation."""

from unittest.mock import patch

from sqlalchemy import select

from app.auth import jwt as jwt_utils
from app.auth.oauth import GoogleUser
from app.models.user import RefreshToken

BASE = "/api/v1/auth"


def register(client, email="new@test.com", password="password123", **extra):  # noqa: S107
    return client.post(f"{BASE}/register", json={"email": email, "password": password, **extra})


def test_register_success_returns_tokens(client):
    r = register(client, full_name="New")
    assert r.status_code == 201
    body = r.json()
    assert body["user"]["email"] == "new@test.com"
    assert body["access_token"] and body["refresh_token"]
    assert "hashed_password" not in body["user"]


def test_register_duplicate_email_conflict(client):
    register(client)
    assert register(client, email="NEW@test.com").status_code == 409


def test_register_validation(client):
    assert register(client, password="short").status_code == 422
    assert register(client, email="not-an-email").status_code == 422


def test_login_form_and_json(client):
    register(client)
    r = client.post(f"{BASE}/login", data={"username": "new@test.com", "password": "password123"})
    assert r.status_code == 200 and r.json()["access_token"]
    r = client.post(f"{BASE}/login", json={"email": "new@test.com", "password": "password123"})
    assert r.status_code == 200


def test_login_wrong_password_and_unknown(client):
    register(client)
    r = client.post(f"{BASE}/login", data={"username": "new@test.com", "password": "bad"})
    assert r.status_code == 401
    r = client.post(f"{BASE}/login", data={"username": "no@test.com", "password": "password123"})
    assert r.status_code == 401


def test_login_invalid_payloads(client):
    assert client.post(f"{BASE}/login", data={"username": "a@b.com"}).status_code == 422
    assert client.post(f"{BASE}/login", json={"email": "bad"}).status_code == 422


def test_login_inactive_user_forbidden(client, make_user):
    make_user("off@example.com", is_active=False)
    r = client.post(
        f"{BASE}/login", data={"username": "off@example.com", "password": "password123"}
    )
    assert r.status_code == 403


def test_me_unauthorized_and_invalid_token(client):
    assert client.get(f"{BASE}/me").status_code == 401
    r = client.get(f"{BASE}/me", headers={"Authorization": "Bearer garbage"})
    assert r.status_code == 401


def test_me_rejects_refresh_token_as_access(client):
    tokens = register(client).json()
    r = client.get(f"{BASE}/me", headers={"Authorization": f"Bearer {tokens['refresh_token']}"})
    assert r.status_code == 401


def test_me_authorized_and_update(client, auth_headers):
    r = client.get(f"{BASE}/me", headers=auth_headers)
    assert r.status_code == 200 and r.json()["email"] == "owner@example.com"
    r = client.put(
        f"{BASE}/me",
        json={
            "full_name": "Renamed",
            "password": "newpassword1",
            "current_password": "password123",
        },
        headers=auth_headers,
    )
    assert r.status_code == 200 and r.json()["full_name"] == "Renamed"
    r = client.post(
        f"{BASE}/login", data={"username": "owner@example.com", "password": "newpassword1"}
    )
    assert r.status_code == 200


def test_me_inactive_user_rejected(client, make_user):
    from tests.conftest import headers_for

    u = make_user(is_active=False)
    assert client.get(f"{BASE}/me", headers=headers_for(u)).status_code == 401


def test_refresh_rotation(client, db):
    tokens = register(client).json()
    old = tokens["refresh_token"]
    r = client.post(f"{BASE}/refresh", json={"refresh_token": old})
    assert r.status_code == 200
    new = r.json()
    assert new["refresh_token"] != old
    # Old token is revoked and cannot be replayed.
    assert client.post(f"{BASE}/refresh", json={"refresh_token": old}).status_code == 401
    # New token works.
    assert (
        client.post(f"{BASE}/refresh", json={"refresh_token": new["refresh_token"]}).status_code
        == 200
    )
    stored = db.scalars(select(RefreshToken)).all()
    assert sum(1 for t in stored if t.revoked) == 2


def test_refresh_with_access_token_or_garbage_rejected(client):
    tokens = register(client).json()
    assert (
        client.post(f"{BASE}/refresh", json={"refresh_token": tokens["access_token"]}).status_code
        == 401
    )
    assert client.post(f"{BASE}/refresh", json={"refresh_token": "x" * 20}).status_code == 401


def test_refresh_unknown_valid_signature_rejected(client, user):
    token = jwt_utils.create_refresh_token({"sub": str(user.id)})  # never persisted
    assert client.post(f"{BASE}/refresh", json={"refresh_token": token}).status_code == 401


def test_logout_revokes_refresh_token(client):
    tokens = register(client).json()
    r = client.post(f"{BASE}/logout", json={"refresh_token": tokens["refresh_token"]})
    assert r.status_code == 200
    assert (
        client.post(f"{BASE}/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code
        == 401
    )
    # Idempotent, and unknown tokens do not error.
    assert (
        client.post(f"{BASE}/logout", json={"refresh_token": tokens["refresh_token"]}).status_code
        == 200
    )
    assert client.post(f"{BASE}/logout", json={"refresh_token": "y" * 20}).status_code == 200


def test_register_rate_limited(client):
    codes = [register(client, email=f"u{i}@test.com").status_code for i in range(7)]
    assert 429 in codes


def test_google_login_creates_and_reuses_user(client):
    info = GoogleUser(email="g@example.com", full_name="G User", email_verified=True)
    with patch("app.services.auth_service.verify_google_token", return_value=info):
        r1 = client.post(f"{BASE}/google", json={"id_token": "a" * 20})
        r2 = client.post(f"{BASE}/google", json={"id_token": "a" * 20})
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.json()["user"]["id"] == r2.json()["user"]["id"]
    assert r1.json()["user"]["oauth_provider"] == "google"


def test_google_login_invalid_token(client):
    with patch("app.services.auth_service.verify_google_token", return_value=None):
        assert client.post(f"{BASE}/google", json={"id_token": "a" * 20}).status_code == 401
    unverified = GoogleUser(email="g@example.com", full_name=None, email_verified=False)
    with patch("app.services.auth_service.verify_google_token", return_value=unverified):
        assert client.post(f"{BASE}/google", json={"id_token": "a" * 20}).status_code == 401


def test_google_login_inactive_user(client, make_user):
    make_user("g@example.com", is_active=False)
    info = GoogleUser(email="g@example.com", full_name=None, email_verified=True)
    with patch("app.services.auth_service.verify_google_token", return_value=info):
        assert client.post(f"{BASE}/google", json={"id_token": "a" * 20}).status_code == 403


def test_verify_google_token_unit():
    from app.auth import oauth

    with patch.object(
        oauth.id_token,
        "verify_oauth2_token",
        return_value={
            "iss": "accounts.google.com",
            "email": "A@B.com",
            "email_verified": True,
            "name": "N",
        },
    ):
        u = oauth.verify_google_token("tok")
    assert u is not None and u.email == "a@b.com" and u.email_verified
    with patch.object(oauth.id_token, "verify_oauth2_token", side_effect=ValueError("bad")):
        assert oauth.verify_google_token("tok") is None
    with patch.object(
        oauth.id_token, "verify_oauth2_token", return_value={"iss": "evil.com", "email": "a@b.com"}
    ):
        assert oauth.verify_google_token("tok") is None


def test_password_helpers():
    h = jwt_utils.hash_password("secret123")
    assert jwt_utils.verify_password("secret123", h)
    assert not jwt_utils.verify_password("nope", h)
    assert not jwt_utils.verify_password("x", None)
    assert not jwt_utils.verify_password("x", "not-a-hash")


def test_password_change_requires_current_password(client, auth_headers):
    url = f"{BASE}/me"
    r = client.put(url, json={"password": "newpassword1"}, headers=auth_headers)
    assert r.status_code == 403
    r = client.put(
        url, json={"password": "newpassword1", "current_password": "wrong"}, headers=auth_headers
    )
    assert r.status_code == 403
    # profile-only update needs no password
    assert client.put(url, json={"full_name": "X"}, headers=auth_headers).status_code == 200


def test_password_change_revokes_refresh_tokens(client):
    tokens = register(client).json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    r = client.put(
        f"{BASE}/me",
        json={"password": "brandnewpass1", "current_password": "password123"},
        headers=headers,
    )
    assert r.status_code == 200
    r = client.post(f"{BASE}/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert r.status_code == 401


def test_oauth_only_user_can_set_password_without_current(client, db, make_user):
    from tests.conftest import headers_for

    u = make_user("oauth@example.com")
    u.hashed_password = None
    db.commit()
    r = client.put(f"{BASE}/me", json={"password": "newpassword1"}, headers=headers_for(u))
    assert r.status_code == 200


def test_register_integrity_error_returns_409(client):
    with patch("app.services.auth_service.get_user_by_email", return_value=None):
        assert register(client, email="race@test.com").status_code == 201
        r = register(client, email="race@test.com")  # lookup misses; unique constraint fires
    assert r.status_code == 409


def test_google_login_clears_password_of_unverified_account(client, db, make_user):
    from app.models.user import User

    make_user("victim@example.com")  # unverified password account (pre-hijack)
    tokens = client.post(
        f"{BASE}/login", data={"username": "victim@example.com", "password": "password123"}
    ).json()
    info = GoogleUser(email="victim@example.com", full_name=None, email_verified=True)
    with patch("app.services.auth_service.verify_google_token", return_value=info):
        r = client.post(f"{BASE}/google", json={"id_token": "a" * 20})
    assert r.status_code == 200 and r.json()["user"]["is_verified"] is True
    db.expire_all()
    user = db.query(User).filter_by(email="victim@example.com").one()
    assert user.hashed_password is None
    r = client.post(
        f"{BASE}/login", data={"username": "victim@example.com", "password": "password123"}
    )
    assert r.status_code == 401
    assert (
        client.post(f"{BASE}/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code
        == 401
    )


def test_login_unknown_email_still_verifies_dummy_hash(client):
    with patch("app.services.auth_service.verify_password", return_value=False) as vp:
        r = client.post(f"{BASE}/login", data={"username": "ghost@test.com", "password": "x" * 9})
    assert r.status_code == 401 and vp.called


def test_database_url_uses_psycopg2_driver() -> None:
    from app.config import normalize_database_url

    assert normalize_database_url("postgresql://u:p@h/db") == "postgresql+psycopg2://u:p@h/db"
    assert normalize_database_url("postgres://u:p@h/db") == "postgresql+psycopg2://u:p@h/db"
    assert normalize_database_url("sqlite:///x.db") == "sqlite:///x.db"
