"""Form CRUD, ownership and QR tests."""

from app.models.form import QuestionType

BASE = "/api/v1/forms"

PAYLOAD = {
    "title": "  Cafe feedback ",
    "description": "Tell us",
    "questions": [
        {"text": "How was it?", "type": "rating", "required": True, "position": 0},
        {"text": "Comments", "type": "text", "required": False, "position": 1},
        {"text": "Pick", "type": "multiple_choice", "options": ["x", "y"], "position": 2},
    ],
}


def test_requires_auth(client):
    assert client.get(BASE).status_code == 401
    assert client.post(BASE, json=PAYLOAD).status_code == 401


def test_create_form_tolerates_position_field(client, auth_headers):
    r = client.post(BASE, json=PAYLOAD, headers=auth_headers)
    assert r.status_code == 201
    body = r.json()
    assert body["title"] == "Cafe feedback"
    assert len(body["slug"]) >= 12
    assert [q["position"] for q in body["questions"]] == [0, 1, 2]
    assert body["questions"][0]["type"] == "rating"


def test_create_form_validation(client, auth_headers):
    bad = {"title": "t", "questions": [{"text": "q", "type": "multiple_choice", "options": ["a"]}]}
    assert client.post(BASE, json=bad, headers=auth_headers).status_code == 422
    dup = {
        "title": "t",
        "questions": [{"text": "q", "type": "multiple_choice", "options": ["a", "a"]}],
    }
    assert client.post(BASE, json=dup, headers=auth_headers).status_code == 422
    assert client.post(BASE, json={"title": "   "}, headers=auth_headers).status_code == 422
    blank_q = {"title": "t", "questions": [{"text": "  ", "type": "text"}]}
    assert client.post(BASE, json=blank_q, headers=auth_headers).status_code == 422


def test_non_choice_question_drops_options(client, auth_headers):
    payload = {"title": "t", "questions": [{"text": "q", "type": "text", "options": ["a", "b"]}]}
    r = client.post(BASE, json=payload, headers=auth_headers)
    assert r.json()["questions"][0]["options"] is None


def test_list_only_own_forms_with_counts(client, auth_headers, other_headers):
    client.post(BASE, json=PAYLOAD, headers=auth_headers)
    client.post(BASE, json={"title": "Other"}, headers=other_headers)
    r = client.get(BASE, headers=auth_headers)
    assert r.status_code == 200
    items = r.json()
    assert len(items) == 1
    assert items[0]["question_count"] == 3 and items[0]["response_count"] == 0


def test_get_update_delete_cycle(client, auth_headers):
    fid = client.post(BASE, json=PAYLOAD, headers=auth_headers).json()["id"]
    assert client.get(f"{BASE}/{fid}", headers=auth_headers).status_code == 200
    upd = {
        "title": "Renamed",
        "is_active": False,
        "questions": [{"text": "Only one", "type": "yes_no"}],
    }
    r = client.put(f"{BASE}/{fid}", json=upd, headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["title"] == "Renamed" and body["is_active"] is False
    assert [q["text"] for q in body["questions"]] == ["Only one"]
    assert client.delete(f"{BASE}/{fid}", headers=auth_headers).status_code == 204
    assert client.get(f"{BASE}/{fid}", headers=auth_headers).status_code == 404


def test_status_toggle(client, auth_headers):
    fid = client.post(BASE, json=PAYLOAD, headers=auth_headers).json()["id"]
    r = client.patch(f"{BASE}/{fid}/status", json={"is_active": False}, headers=auth_headers)
    assert r.status_code == 200 and r.json()["is_active"] is False


def test_not_found(client, auth_headers):
    assert client.get(f"{BASE}/9999", headers=auth_headers).status_code == 404


def test_other_user_gets_404(client, form, other_headers):
    fid = form.id
    assert client.get(f"{BASE}/{fid}", headers=other_headers).status_code == 404
    assert (
        client.put(f"{BASE}/{fid}", json={"title": "x"}, headers=other_headers).status_code == 404
    )
    assert client.delete(f"{BASE}/{fid}", headers=other_headers).status_code == 404
    assert (
        client.patch(
            f"{BASE}/{fid}/status", json={"is_active": False}, headers=other_headers
        ).status_code
        == 404
    )
    assert client.get(f"{BASE}/{fid}/qr", headers=other_headers).status_code == 404


def test_admin_can_access_any_form(client, form, admin_headers):
    assert client.get(f"{BASE}/{form.id}", headers=admin_headers).status_code == 200


def test_qr_png_and_svg(client, form, auth_headers):
    r = client.get(f"{BASE}/{form.id}/qr", headers=auth_headers)
    assert r.status_code == 200
    assert r.headers["content-type"] == "image/png"
    assert r.content.startswith(b"\x89PNG")
    r = client.get(f"{BASE}/{form.id}/qr?format=svg", headers=auth_headers)
    assert r.status_code == 200 and r.headers["content-type"] == "image/svg+xml"
    assert b"<svg" in r.content
    assert client.get(f"{BASE}/{form.id}/qr?format=gif", headers=auth_headers).status_code == 422


def test_qr_url_builder():
    from app.services import qr_service

    assert qr_service.build_form_url("abc").endswith("/f/abc")


def test_question_type_enum_values():
    assert {t.value for t in QuestionType} == {"rating", "text", "multiple_choice", "yes_no"}


def _answer(db, form, question_id, value):
    from app.models.response import Answer, Response

    resp = Response(form_id=form.id)
    resp.answers = [Answer(question_id=question_id, value=value)]
    db.add(resp)
    db.commit()
    return resp.id


def test_update_preserves_answers_of_kept_questions(client, db, form, auth_headers):
    from app.models.response import Answer

    body = client.get(f"{BASE}/{form.id}", headers=auth_headers).json()
    rating_q, text_q, mc_q, yn_q = body["questions"]
    _answer(db, form, rating_q["id"], 5)
    _answer(db, form, yn_q["id"], True)
    upd = {
        "title": "Edited",
        "questions": [
            {"id": text_q["id"], "text": "Comments (renamed)", "type": "text"},
            {"id": rating_q["id"], "text": "Rate us", "type": "rating"},
            {"text": "Brand new", "type": "yes_no"},
        ],
    }
    r = client.put(f"{BASE}/{form.id}", json=upd, headers=auth_headers)
    assert r.status_code == 200, r.text
    qs = r.json()["questions"]
    assert [q["text"] for q in qs] == ["Comments (renamed)", "Rate us", "Brand new"]
    assert qs[0]["id"] == text_q["id"] and qs[1]["id"] == rating_q["id"]
    assert qs[2]["id"] not in {q["id"] for q in body["questions"]}
    db.expire_all()
    remaining = {a.question_id for a in db.query(Answer).all()}
    # (removed questions' answers go via the DB-level ON DELETE CASCADE on Postgres)
    assert rating_q["id"] in remaining  # kept question keeps its answer


def test_update_rejects_foreign_duplicate_or_retyped_question(
    client, db, form, make_form, other_user, auth_headers
):
    foreign = make_form(other_user, title="Theirs")
    body = client.get(f"{BASE}/{form.id}", headers=auth_headers).json()
    rating_q = body["questions"][0]
    url = f"{BASE}/{form.id}"

    def put(questions):
        return client.put(url, json={"title": "t", "questions": questions}, headers=auth_headers)

    assert put([{"id": foreign.questions[0].id, "text": "x", "type": "rating"}]).status_code == 422
    dup = {"id": rating_q["id"], "text": "x", "type": "rating"}
    assert put([dup, dup]).status_code == 422
    _answer(db, form, rating_q["id"], 3)
    assert put([{"id": rating_q["id"], "text": "x", "type": "text"}]).status_code == 422


def test_update_without_is_active_keeps_deactivated_form_inactive(client, form, auth_headers):
    client.patch(f"{BASE}/{form.id}/status", json={"is_active": False}, headers=auth_headers)
    r = client.put(f"{BASE}/{form.id}", json={"title": "Edited"}, headers=auth_headers)
    assert r.status_code == 200 and r.json()["is_active"] is False
    r = client.put(
        f"{BASE}/{form.id}", json={"title": "Edited", "is_active": True}, headers=auth_headers
    )
    assert r.json()["is_active"] is True
