"""Public submission and owner-side response management tests."""

import csv
import io
from datetime import UTC, datetime, timedelta

from app.models.form import QuestionType
from app.models.response import Answer, Response, SentimentLabel
from app.routers import public as public_router
from tests.conftest import qid

PUB = "/api/v1/public/forms"


def submit(client, form, answers=None, slug=None, **extra):
    if answers is None:
        answers = [{"question_id": qid(form, QuestionType.rating), "value": 5}]
    return client.post(f"{PUB}/{slug or form.slug}/responses", json={"answers": answers, **extra})


def test_get_public_form_hides_owner(client, form):
    r = client.get(f"{PUB}/{form.slug}")
    assert r.status_code == 200
    body = r.json()
    assert body["title"] == form.title and len(body["questions"]) == 4
    assert "user_id" not in body and "id" not in body


def test_get_public_form_unknown_404(client):
    assert client.get(f"{PUB}/nope").status_code == 404


def test_inactive_form_410(client, make_form, user):
    f = make_form(user, title="Off", is_active=False)
    assert client.get(f"{PUB}/{f.slug}").status_code == 410
    assert submit(client, f).status_code == 410


def test_submit_success_stores_answers(client, form, db):
    r = submit(
        client,
        form,
        [
            {"question_id": qid(form, QuestionType.rating), "value": 4},
            {
                "question_id": qid(form, QuestionType.text),
                "value": "<b>Great</b> & <script>x</script>",
            },
            {"question_id": qid(form, QuestionType.multiple_choice), "value": "a"},
            {"question_id": qid(form, QuestionType.yes_no), "value": "Yes"},
        ],
        respondent_name="  Ann <i>B</i> ",
        respondent_email="ann@example.com",
    )
    assert r.status_code == 201, r.text
    resp = db.get(Response, r.json()["id"])
    assert resp.overall_rating == 4
    assert resp.respondent_name == "Ann B"
    values = {a.question_id: a.value for a in resp.answers}
    assert values[qid(form, QuestionType.yes_no)] is True
    text = values[qid(form, QuestionType.text)]
    assert "<" not in text and "&" in text and text == "Great & x"


def test_validation_errors(client, form):
    rating, mc, yn, text = (
        qid(form, t)
        for t in (
            QuestionType.rating,
            QuestionType.multiple_choice,
            QuestionType.yes_no,
            QuestionType.text,
        )
    )
    cases = [
        [],  # missing required
        [{"question_id": rating, "value": 6}],
        [{"question_id": rating, "value": 0}],
        [{"question_id": rating, "value": True}],
        [{"question_id": rating, "value": "3"}],
        [{"question_id": rating, "value": None}],
        [{"question_id": rating, "value": 3}, {"question_id": rating, "value": 4}],
        [{"question_id": 99999, "value": 3}],
        [{"question_id": rating, "value": 3}, {"question_id": mc, "value": "zzz"}],
        [{"question_id": rating, "value": 3}, {"question_id": yn, "value": "maybe"}],
        [{"question_id": rating, "value": 3}, {"question_id": text, "value": 5}],
    ]
    for answers in cases:
        public_router.limiter.reset()
        assert submit(client, form, answers).status_code == 422, answers


def test_optional_blank_answers_skipped(client, form, db):
    r = submit(
        client,
        form,
        [
            {"question_id": qid(form, QuestionType.rating), "value": 2},
            {"question_id": qid(form, QuestionType.text), "value": "   "},
        ],
    )
    assert r.status_code == 201
    assert len(db.get(Response, r.json()["id"]).answers) == 1


def test_bad_email_rejected(client, form):
    assert submit(client, form, respondent_email="nope").status_code == 422


def test_submit_rate_limited(client, form):
    codes = [submit(client, form).status_code for _ in range(12)]
    assert codes[:10] == [201] * 10
    assert 429 in codes[10:]


def test_submission_schedules_sentiment_background(client, form, db, session_factory):
    from app.services import sentiment_service

    sentiment_service.set_client_factory(None)
    r = submit(client, form)  # rating only -> derived from rating by background task
    assert r.status_code == 201
    db.expire_all()
    resp = db.get(Response, r.json()["id"])
    assert resp.sentiment_label == SentimentLabel.positive


# ---- owner side ----


def _seed(db, form, n=3):
    now = datetime.now(UTC)
    rows = []
    for i in range(n):
        resp = Response(
            form_id=form.id,
            overall_rating=i + 1,
            respondent_name=f"R{i}",
            submitted_at=now - timedelta(days=i * 10),
            sentiment_label=[
                SentimentLabel.negative,
                SentimentLabel.neutral,
                SentimentLabel.positive,
            ][i % 3],
        )
        resp.answers = [Answer(question_id=qid(form, QuestionType.rating), value=i + 1)]
        db.add(resp)
        rows.append(resp)
    db.commit()
    return rows


def test_list_responses_filters_and_pagination(client, form, db, auth_headers):
    _seed(db, form, 3)
    url = f"/api/v1/forms/{form.id}/responses"
    r = client.get(url, headers=auth_headers)
    assert r.status_code == 200 and r.json()["total"] == 3
    assert client.get(url + "?rating=2", headers=auth_headers).json()["total"] == 1
    assert client.get(url + "?sentiment=positive", headers=auth_headers).json()["total"] == 1
    since = (datetime.now(UTC) - timedelta(days=15)).isoformat()
    assert client.get(url, params={"date_from": since}, headers=auth_headers).json()["total"] == 2
    until = (datetime.now(UTC) - timedelta(days=15)).isoformat()
    assert client.get(url, params={"date_to": until}, headers=auth_headers).json()["total"] == 1
    page = client.get(url + "?page=2&page_size=2", headers=auth_headers).json()
    assert len(page["items"]) == 1 and page["page"] == 2
    assert client.get(url + "?rating=9", headers=auth_headers).status_code == 422


def test_response_access_control(client, form, db, auth_headers, other_headers):
    rows = _seed(db, form, 1)
    rid = rows[0].id
    assert (
        client.get(f"/api/v1/forms/{form.id}/responses", headers=other_headers).status_code == 404
    )
    assert (
        client.get(f"/api/v1/forms/{form.id}/responses/export", headers=other_headers).status_code
        == 404
    )
    assert client.get(f"/api/v1/responses/{rid}", headers=other_headers).status_code == 404
    assert client.delete(f"/api/v1/responses/{rid}", headers=other_headers).status_code == 404
    assert client.get("/api/v1/forms/999/responses", headers=auth_headers).status_code == 404
    assert client.get("/api/v1/responses/999", headers=auth_headers).status_code == 404
    assert client.get(f"/api/v1/responses/{rid}").status_code == 401


def test_response_detail_and_delete(client, form, db, auth_headers):
    rid = _seed(db, form, 1)[0].id
    r = client.get(f"/api/v1/responses/{rid}", headers=auth_headers)
    assert r.status_code == 200
    ans = r.json()["answers"][0]
    assert ans["question_text"] == "Rate us" and ans["question_type"] == "rating"
    assert client.delete(f"/api/v1/responses/{rid}", headers=auth_headers).status_code == 204
    assert client.get(f"/api/v1/responses/{rid}", headers=auth_headers).status_code == 404


def test_export_csv_basic_and_formula_escaping(client, form, db, auth_headers):
    resp = Response(
        form_id=form.id,
        overall_rating=3,
        respondent_name="=cmd|' /C calc'!A0",
        respondent_email="+x@example.com",
    )
    resp.answers = [
        Answer(question_id=qid(form, QuestionType.text), value="@SUM(A1)"),
        Answer(question_id=qid(form, QuestionType.rating), value=-5),
    ]
    db.add(resp)
    db.commit()
    r = client.get(f"/api/v1/forms/{form.id}/responses/export", headers=auth_headers)
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/csv")
    assert "attachment" in r.headers["content-disposition"]
    rows = list(csv.reader(io.StringIO(r.text)))
    assert rows[0][0] == "id" and "Rate us" in rows[0]
    data = dict(zip(rows[0], rows[1], strict=True))
    assert data["respondent_name"].startswith("'=")
    assert data["respondent_email"].startswith("'+")
    assert data["Comments"] == "'@SUM(A1)"
    assert data["Rate us"] == "'-5"


def test_export_respects_filters(client, form, db, auth_headers):
    _seed(db, form, 3)
    r = client.get(f"/api/v1/forms/{form.id}/responses/export?rating=1", headers=auth_headers)
    assert len(list(csv.reader(io.StringIO(r.text)))) == 2


def test_csv_safe_unit():
    from app.services.response_service import csv_safe, sanitize_text

    assert csv_safe(None) == ""
    assert csv_safe("\tfoo") == "'\tfoo"
    assert csv_safe("fine") == "fine"
    assert csv_safe("=1+1") == "'=1+1"
    assert csv_safe("Tom & Jerry's <3") == "Tom & Jerry's <3"  # stored unescaped
    assert sanitize_text("a" * 6000).__len__() == 5000
    assert sanitize_text('<b>Tom</b> & "J"') == 'Tom & "J"'  # no HTML escaping


def test_answer_value_length_capped(client, form):
    text_q = qid(form, QuestionType.text)
    ok = submit(
        client,
        form,
        [
            {"question_id": qid(form, QuestionType.rating), "value": 5},
            {"question_id": text_q, "value": "a" * 5000},
        ],
    )
    assert ok.status_code == 201
    too_long = submit(
        client,
        form,
        [
            {"question_id": qid(form, QuestionType.rating), "value": 5},
            {"question_id": text_q, "value": "a" * 5001},
        ],
    )
    assert too_long.status_code == 422


def test_public_body_size_limit_returns_413(client, form):
    big = {"answers": [], "respondent_name": "x" * (70 * 1024)}
    r = client.post(f"{PUB}/{form.slug}/responses", json=big)
    assert r.status_code == 413

    # chunked / no content-length body is limited too
    def gen():
        yield b'{"answers": [], "respondent_name": "'
        yield b"x" * (70 * 1024)
        yield b'"}'

    r = client.post(
        f"{PUB}/{form.slug}/responses", content=gen(), headers={"content-type": "application/json"}
    )
    assert r.status_code == 413
    # other prefixes are not limited by this middleware
    assert client.get(f"{PUB}/{form.slug}").status_code == 200


def test_secret_key_validation():
    import pytest
    from pydantic import ValidationError

    from app.config import Settings

    base = {"DATABASE_URL": "sqlite://"}
    with pytest.raises(ValidationError):
        Settings(SECRET_KEY="short", **base)
    with pytest.raises(ValidationError):
        Settings(SECRET_KEY="your-secret-key-" + "x" * 30, **base)
    assert Settings(SECRET_KEY="k" * 40, **base).SECRET_KEY == "k" * 40
