"""Admin endpoint tests."""

from app.models.response import Response, SentimentLabel

BASE = "/api/v1/admin"


def test_non_admin_forbidden_and_anonymous_unauthorized(client, auth_headers):
    assert client.get(f"{BASE}/users").status_code == 401
    assert client.get(f"{BASE}/users", headers=auth_headers).status_code == 403
    assert client.get(f"{BASE}/stats", headers=auth_headers).status_code == 403
    assert (
        client.put(f"{BASE}/users/1", json={"is_active": False}, headers=auth_headers).status_code
        == 403
    )


def test_list_users_search_and_pagination(client, admin_headers, user, other_user):
    r = client.get(f"{BASE}/users", headers=admin_headers)
    assert r.status_code == 200 and r.json()["total"] == 3
    assert "hashed_password" not in r.text
    r = client.get(f"{BASE}/users?search=owner", headers=admin_headers).json()
    assert r["total"] == 1 and r["items"][0]["email"] == "owner@example.com"
    assert client.get(f"{BASE}/users?search=%25", headers=admin_headers).json()["total"] == 0
    page = client.get(f"{BASE}/users?page=2&page_size=2", headers=admin_headers).json()
    assert len(page["items"]) == 1


def test_update_user(client, admin_headers, user):
    r = client.put(
        f"{BASE}/users/{user.id}",
        json={"is_active": False, "is_verified": True},
        headers=admin_headers,
    )
    assert r.status_code == 200
    assert r.json()["is_active"] is False and r.json()["is_verified"] is True
    r = client.put(f"{BASE}/users/{user.id}", json={"is_admin": True}, headers=admin_headers)
    assert r.json()["is_admin"] is True
    assert (
        client.put(
            f"{BASE}/users/9999", json={"is_active": True}, headers=admin_headers
        ).status_code
        == 404
    )


def test_admin_cannot_self_demote_or_deactivate(client, admin_headers, admin_user):
    url = f"{BASE}/users/{admin_user.id}"
    assert client.put(url, json={"is_active": False}, headers=admin_headers).status_code == 403
    assert client.put(url, json={"is_admin": False}, headers=admin_headers).status_code == 403
    assert client.put(url, json={"is_verified": True}, headers=admin_headers).status_code == 200


def test_platform_stats(client, db, admin_headers, form, other_user):
    other_user.is_active = False
    db.add_all(
        [
            Response(form_id=form.id, sentiment_label=SentimentLabel.positive),
            Response(form_id=form.id),
        ]
    )
    db.commit()
    body = client.get(f"{BASE}/stats", headers=admin_headers).json()
    assert body["total_users"] == 3 and body["active_users"] == 2
    assert body["total_forms"] == 1 and body["total_responses"] == 2
    assert body["responses_by_sentiment"] == {"positive": 1, "neutral": 0, "negative": 0}
