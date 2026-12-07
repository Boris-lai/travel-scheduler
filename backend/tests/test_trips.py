from fastapi.testclient import TestClient

from helpers import signup
from main import app


def test_other_user_cannot_open_my_trip(client):
    """別人的行程打不開（403）"""
    signup(client, email="a@example.com")
    trip_id = client.post(
        "/api/trips", json={"title": "A 的行程", "days": 2}).json()["id"]

    with TestClient(app) as other:  # 另一個瀏覽器，登入另一個帳號
        signup(other, email="b@example.com")
        resp = other.get(f"/api/trips/{trip_id}")
    assert resp.status_code == 403


def test_anonymous_trip_needs_edit_token(client):
    """沒登入建的行程：要帶建立時拿到的鑰匙（X-Edit-Token）才打得開"""
    created = client.post(
        "/api/trips", json={"title": "匿名行程", "days": 1}).json()
    trip_id = created["id"]

    without_token = client.get(f"/api/trips/{trip_id}")
    with_token = client.get(
        f"/api/trips/{trip_id}", headers={"X-Edit-Token": created["edit_token"]}
    )
    assert without_token.status_code == 403
    assert with_token.status_code == 200
