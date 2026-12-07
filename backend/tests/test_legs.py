import requests

from services import legs

KYOTO_STATION = {"from_lat": 34.9858, "from_lng": 135.7588}
KIYOMIZU = {"to_lat": 34.9949, "to_lng": 135.7850}


def test_uses_google_when_ok(client, monkeypatch):
    """Google 有回答：用 Google 的時間"""
    monkeypatch.setattr(
        legs,
        "google_route",
        lambda *args: {"distance_meters": 3000,
                       "duration_minutes": 12, "estimated": False},
    )
    resp = client.get("/api/legs/estimate",
                      params={"mode": "DRIVE", **KYOTO_STATION, **KIYOMIZU})
    assert resp.status_code == 200
    assert resp.json()["duration_minutes"] == 12
    assert resp.json()["estimated"] is False


def test_falls_back_when_google_fails(client, monkeypatch):
    """Google 出錯（例如今天的額度用完）：不回錯誤，改用直線估算"""

    def google_down(*args):
        raise requests.HTTPError("429 Too Many Requests")

    monkeypatch.setattr(legs, "google_route", google_down)
    resp = client.get("/api/legs/estimate",
                      params={"mode": "WALK", **KYOTO_STATION, **KIYOMIZU})
    assert resp.status_code == 200
    assert resp.json()["estimated"] is True
