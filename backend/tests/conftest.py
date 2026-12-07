import os

# autopep8: off ← 叫 VS Code 存檔時別動到 off～on 之間（不然它會把下面的 import 搬到最上面）
# ⚠️ 這幾行一定要在 import 我們的程式「之前」：
# core/database.py、core/redis.py 一被 import 就會讀這些設定
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg://travel:localdev@localhost:5433/travel_scheduler_test",
)
os.environ.setdefault("REDIS_URL", "redis://localhost:6379/15")
os.environ["GEMINI_API_KEY"] = "fake-key-for-tests"
os.environ["MAPS_API_KEY"] = "fake-key-for-tests"
os.environ["SQL_ECHO"] = "false"

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import text

from core.database import Base, SessionLocal, engine
from core.redis import redis_client
from main import app

# autopep8: on


# 保險：測試會把資料庫整個清空，名字裡沒有 _test 的一律不准跑（免得清掉開發用的資料）
if "_test" not in os.environ["DATABASE_URL"]:
    raise RuntimeError("測試只能用名字裡有 _test 的資料庫")
if not os.environ["REDIS_URL"].endswith("/15"):
    raise RuntimeError("測試只能用 Redis 的第 15 號資料庫")


@pytest.fixture(scope="session", autouse=True)
def database():
    """整輪測試只做一次：資料庫清成空的，再用 Alembic 建好所有資料表（順便測遷移檔）"""
    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    command.upgrade(Config("alembic.ini"), "head")


@pytest.fixture(autouse=True)
def clean_data():
    """每個測試開始前：資料表、Redis 都清空，測試之間不會互相影響"""
    tables = ", ".join(t.name for t in Base.metadata.sorted_tables)
    with engine.begin() as conn:
        conn.execute(text(f"TRUNCATE {tables} RESTART IDENTITY CASCADE"))
    redis_client.flushdb()


@pytest.fixture
def client():
    """假的瀏覽器：送請求給我們的 FastAPI，不用真的開 uvicorn。會記住 cookie（登入的手環）"""
    with TestClient(app) as c:
        yield c


@pytest.fixture
def db():
    """直接操作資料庫（準備測試資料用）"""
    with SessionLocal() as session:
        yield session
