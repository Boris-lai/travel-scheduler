from datetime import datetime

import pytest

from core.redis import redis_client
from helpers import signup
from models import Destination
from router.search import SITE_DAILY_LIMIT, TAIPEI, USER_DAILY_LIMIT
from worker import tasks


@pytest.fixture
def sent_to_worker(monkeypatch):
    """把「派 AI」換成假的：不真的丟給 worker，只記下派了哪些城市"""
    sent = []

    class FakeTask:
        id = "fake-task-id"

    def fake_delay(*args):
        sent.append(args)
        return FakeTask()

    monkeypatch.setattr(tasks.ingest_location_task, "delay", fake_delay)
    return sent


def quota_keys(user_id):
    today = datetime.now(TAIPEI).date().isoformat()
    return f"ai_quota:user:{user_id}:{today}", f"ai_quota:site:{today}"


def test_not_logged_in_needs_login(client, sent_to_worker):
    """資料庫裡不夠、又沒登入：請他登入，不派 AI"""
    resp = client.post("/api/search", json={"location": "京都"})
    assert resp.json()["status"] == "need_login"
    assert sent_to_worker == []


def test_enough_in_database_no_ai(client, db, sent_to_worker):
    """資料庫裡已經有 5 個：直接回資料庫的，不用登入、不派 AI"""
    for i in range(5):
        db.add(Destination(place_name=f"景點{i}",
               input_region="京都", city_name="京都市"))
    db.commit()

    resp = client.post("/api/search", json={"location": "京都"})
    assert resp.json()["status"] == "completed"
    assert len(resp.json()["destinations"]) == 5
    assert sent_to_worker == []


def test_user_daily_limit(client, sent_to_worker):
    """每人每天最多派 AI 3 次，第 4 次被擋"""
    signup(client)
    cities = ["城市A", "城市B", "城市C", "城市D"]
    statuses = [client.post(
        "/api/search", json={"location": c}).json()["status"] for c in cities]

    assert statuses == ["processing"] * USER_DAILY_LIMIT + ["limit_reached"]
    assert len(sent_to_worker) == USER_DAILY_LIMIT


def test_site_full_gives_back_user_quota(client, sent_to_worker):
    """全站今天用完了：沒派 AI，剛剛扣的自己的那一次要還回去"""
    user = signup(client)
    user_key, site_key = quota_keys(user["id"])
    redis_client.set(site_key, SITE_DAILY_LIMIT)  # 全站已經用完

    resp = client.post("/api/search", json={"location": "京都"})
    assert resp.json()["status"] == "limit_reached"
    assert redis_client.get(user_key) == "0"
    assert sent_to_worker == []


def test_failed_task_gives_back_quota(monkeypatch):
    """AI 失敗了：自己的、全站的次數都還回去"""
    redis_client.set("user-key", 1)
    redis_client.set("site-key", 3)

    def boom(db, location):
        raise RuntimeError("Gemini 的模型都暫時無法使用")

    monkeypatch.setattr(tasks, "ingest_location", boom)
    result = tasks.ingest_location_task.apply(
        args=("京都", ["user-key", "site-key"]))

    assert result.failed()
    assert redis_client.get("user-key") == "0"
    assert redis_client.get("site-key") == "2"
