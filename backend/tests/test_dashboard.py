"""Dashboard overview and per-form analytics tests."""

from datetime import UTC, datetime, timedelta

from app.models.response import Response, SentimentLabel


def add(db, form, rating, days_ago=0, label=None, score=None):
    r = Response(
        form_id=form.id,
        overall_rating=rating,
        sentiment_label=label,
        sentiment_score=score,
        submitted_at=datetime.now(UTC) - timedelta(days=days_ago),
    )
    db.add(r)
    db.commit()
    return r


def test_overview_requires_auth(client):
    assert client.get("/api/v1/dashboard/overview").status_code == 401


def test_overview_empty(client, auth_headers):
    r = client.get("/api/v1/dashboard/overview", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total_forms"] == 0 and body["total_responses"] == 0
    assert body["average_rating"] is None and body["recent_reviews"] == []


def test_overview_aggregates_only_own_data(client, db, form, make_form, other_user, auth_headers):
    add(db, form, 5, 1, SentimentLabel.positive, 0.9)
    add(db, form, 3, 10, SentimentLabel.neutral, 0.0)
    add(db, form, 1, 40, None)
    add(db, make_form(other_user), 1, 0)
    body = client.get("/api/v1/dashboard/overview", headers=auth_headers).json()
    assert body["total_forms"] == 1 and body["total_responses"] == 3
    assert body["average_rating"] == 3.0
    assert body["responses_last_7_days"] == 1 and body["responses_last_30_days"] == 2
    assert body["sentiment_split"] == {"positive": 1, "neutral": 1, "negative": 0, "unanalyzed": 1}
    assert len(body["recent_reviews"]) == 3
    assert body["recent_reviews"][0]["form_title"] == form.title


def test_form_analytics(client, db, form, auth_headers):
    add(db, form, 5, 0, SentimentLabel.positive, 0.8)
    add(db, form, 5, 0, SentimentLabel.positive, 0.6)
    add(db, form, 2, 3, SentimentLabel.negative, -0.5)
    add(db, form, 4, 100, None)  # outside 30 day window
    r = client.get(f"/api/v1/forms/{form.id}/analytics", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total_responses"] == 4
    assert sum(d["count"] for d in body["responses_per_day"]) == 3
    dist = {b["rating"]: b["count"] for b in body["rating_distribution"]}
    assert dist == {1: 0, 2: 1, 3: 0, 4: 1, 5: 2}
    assert body["sentiment_split"]["positive"] == 2 and body["sentiment_split"]["unanalyzed"] == 1
    today = [p for p in body["sentiment_trend"] if p["positive"] == 2]
    assert len(today) == 1 and today[0]["average_score"] == 0.7
    wide = client.get(f"/api/v1/forms/{form.id}/analytics?days=365", headers=auth_headers).json()
    assert sum(d["count"] for d in wide["responses_per_day"]) == 4


def test_form_analytics_access(client, form, auth_headers, other_headers, admin_headers):
    url = f"/api/v1/forms/{form.id}/analytics"
    assert client.get(url).status_code == 401
    assert client.get(url, headers=other_headers).status_code == 404
    assert client.get(url, headers=admin_headers).status_code == 200
    assert client.get("/api/v1/forms/999/analytics", headers=auth_headers).status_code == 404
    assert client.get(url + "?days=0", headers=auth_headers).status_code == 422
