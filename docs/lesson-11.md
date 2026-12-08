# 第 11 課：CI/CD（GitHub Actions）

> **狀態**：第 1 段（在 Mac 上寫測試、ruff）✅ ／ 第 2 段（CI）✅ ／ 第 3、4 段：待決定
> **日期**：2026-12-07 ～

---

## 這一課在整個專案的位置

網站已經上線（第 10 課）。現在每次改程式，都是「自己記得檢查 → 手動部署」。第 10 課遇過：`ping()` 打成 `pint()`，部署上去才發現網站回 500。

這一課讓機器幫忙檢查：

> 2026-12-07 決定：先做第 1、2 段（測試＋CI），做完再決定要不要接第 3、4 段（在 GitHub 上建映像檔、自動部署）。第 10 課第 6 段（5）README 移到這一課之後再寫（可以放上 CI 的徽章）。

| 段 | 做什麼 |
|---|---|
| 1 | 在 Mac 上先寫測試：pytest（14 個測試）、ruff（檢查程式寫法） |
| **2** | CI：每次 push，GitHub 自動跑 ruff、pytest、前端的 eslint 和 build（含型別檢查）、兩個 Dockerfile；README 放徽章 |
| （3） | （之後再決定）在 GitHub 上建映像檔，推到 GHCR |
| （4） | （之後再決定）CD：push 到 `main` 就自動部署 |

---

## 第 1 段：在 Mac 上寫測試

### 開始前查到的、測過的（2026-12-07）

我複製一份後端到別的地方，照下面的步驟做一遍：

| 測試 | 結果 |
|---|---|
| `uv add --dev pytest httpx ruff` | 裝到 pytest 9.2.0、ruff 0.17.6。放在 `dev` 這一組：Docker 映像檔是 `uv sync --no-dev`，**不會**裝進正式環境 |
| ruff 第一次掃（沒有設定） | **58 個**。ruff 0.17 預設的規則比以前多，大部分不是真的錯：B008（48 個）是 `Depends(...)` 寫在參數預設值，**這是 FastAPI 官方的寫法**；UP007、UP035（44 個）全部在 Alembic **自動產生**的遷移檔；I001（21 個）是 import 沒排好 |
| 加上設定之後 | 剩 10 個（都是 import 順序），`ruff check --fix` 自動排好 → `All checks passed!`。改的是 10 個檔案的 import 順序，**程式的行為沒變**（`import main` 照樣正常） |
| ruff 搞混的兩件事 | backend 裡剛好有一個叫 `alembic` 的**資料夾**（放遷移檔），ruff 以為 `alembic` 套件是我們自己的；測試的小工具 `helpers` 被當成第三方套件。都要在設定裡告訴它 |
| 不設 `GEMINI_API_KEY` 就 import 程式 | **直接報錯**：`services/gemini.py` 一載入就建立 Gemini 的連線物件，沒有金鑰會出錯。測試要給一把**假的**金鑰（剛好也確保測試不會真的去問 Gemini） |
| `uv run pytest`（用臨時的 PostgreSQL 17、Redis） | 第一次：`No module named 'core'`（pytest 不知道要從 backend 這一層找）→ 加 `pythonpath = ["."]` → **14 passed（0.81 秒）** |
| 警告 `Using httpx with starlette.testclient is deprecated; install httpx2 instead` | 換成 `httpx2` → 警告沒了，14 passed |
| 故意改壞：`ping()` → `pint()` | `test_health_ok` **變紅**，錯誤跟第 10 課在主機上看到的一樣 ✅ |
| 故意改壞：拿掉「AI 失敗退還次數」 | `test_failed_task_gives_back_quota` **變紅** ✅ |
| 故意把資料庫設成開發用的（`travel_scheduler`） | 一開始就擋下來：「測試只能用名字裡有 _test 的資料庫」✅ |

資料來源：[pytest：fixture](https://docs.pytest.org/en/stable/how-to/fixtures.html)、[pytest：monkeypatch](https://docs.pytest.org/en/stable/how-to/monkeypatch.html)、[pytest：pythonpath 設定](https://docs.pytest.org/en/stable/reference/reference.html#confval-pythonpath)、[FastAPI：測試](https://fastapi.tiangolo.com/tutorial/testing/)、[Ruff：設定](https://docs.astral.sh/ruff/configuration/)、[Ruff：B008 和 FastAPI](https://docs.astral.sh/ruff/rules/function-call-in-default-argument/)、[uv：開發用的套件](https://docs.astral.sh/uv/concepts/projects/dependencies/#development-dependencies)

### 1. 學到的觀念

#### 為什麼要寫測試

| 沒有測試 | 有測試 |
|---|---|
| 改了 A，不知道 B 有沒有被弄壞，只能每頁點點看 | `uv run pytest`，1 秒內告訴你 14 件事都還對 |
| `pint` 這種錯，要部署上去、有人連才發現 | push 之前就變紅 |
| 「AI 失敗退還次數」只能靠記憶，以後有人改壞了沒人知道 | 有一個測試一直盯著它 |

測試就像出餐前的試吃：廚師改了食譜，每道招牌菜都先嚐一口，確定味道沒跑掉才端出去。

#### 一個測試長什麼樣：準備、動作、檢查

```python
def test_logout(client):
    signup(client)                                  # 準備：先註冊（登入）
    client.post("/api/logout")                      # 動作：登出
    assert client.get("/api/me").json() is None     # 檢查：/api/me 應該是 null
```

- 函式名字是 `test_` 開頭，pytest 就會自動找到、執行它。
- `assert`（斷言）：「這件事應該是真的」。不是的話，這個測試就**失敗（紅）**。

#### fixture：測試前的準備工作

`client`、`db` 這種參數叫 **fixture**：寫在 `conftest.py`，測試函式的參數寫它的名字，pytest 就會自動準備好傳進來。

| fixture | 做什麼 |
|---|---|
| `client` | **假的瀏覽器**（FastAPI 的 `TestClient`）：直接把請求送給我們的程式，不用開 uvicorn；會記住 cookie（登入的手環） |
| `db` | 直接操作資料庫，準備測試資料 |
| `database`（自動） | 整輪測試開始前做一次：資料庫清空，**用 Alembic 建好所有資料表**（遷移檔也一起測到） |
| `clean_data`（自動） | **每個**測試開始前：資料表、Redis 都清空，測試之間不會互相影響 |

`autouse=True`：不用寫在參數裡，每個測試都會自動用。

#### monkeypatch：把外面的服務換成假的

測試**不能**真的去問 Google、Gemini：會花額度、會變慢，而且結果每次不一樣（今天 Google 忙，測試就失敗）。所以用 `monkeypatch` 暫時換成假的：

```python
monkeypatch.setattr(legs, "google_route", google_down)   # 這個測試裡，google_route 換成「一定出錯」的假函式
```

這個測試跑完，`monkeypatch` 會自動換回來，不會影響別的測試。我們換掉的：Google 的路線、派 AI 的 `.delay()`、worker 裡真的去找景點的 `ingest_location`。

#### 測試專用的資料庫和 Redis

| | 開發用 | 測試用 |
|---|---|---|
| PostgreSQL | `travel_scheduler` | `travel_scheduler_test`（同一個容器，另一個資料庫） |
| Redis | 第 0 號 | **第 15 號**（Redis 一台有 16 個編號 0～15 的資料庫） |

測試會把資料**整個清空**，所以 `conftest.py` 有兩道保險：資料庫名字沒有 `_test`、Redis 不是第 15 號，就直接停下來，不准跑。

#### ruff：檢查程式寫法

**lint**（靜態檢查）：不用執行程式，讀程式碼就找得出問題，例如沒用到的 import、可能的錯誤寫法。ruff 是 Python 最常用的 lint 工具（很快，用 Rust 寫的）。

- `ruff check .`：檢查，列出問題。
- `ruff check --fix .`：能自動修的（例如 import 排序）直接修好。

設定寫在 `pyproject.toml`，Mac 和之後的 GitHub 用**同一份設定、同一個版本**（`uv.lock` 鎖住），結果才會一樣。

#### 開發用的套件（dev dependencies）

`uv add --dev`：只有開發、測試時用得到的套件（pytest、ruff），放在 `[dependency-groups] dev`。正式環境的 Docker 映像檔是 `uv sync --no-dev`，不會裝，映像檔不會變大。

### 2. 實作步驟

#### 步驟 1：開開發用的資料庫，建一個測試用的資料庫【Mac】

```bash
cd ~/Desktop/travel-scheduler
docker compose up -d
docker compose exec db createdb -U travel travel_scheduler_test
```

- 第一行：開發用的 PostgreSQL（5433 埠）、Redis（6379 埠）。平常開發本來就要開。
- 第二行：在同一個 PostgreSQL 裡，多建一個叫 `travel_scheduler_test` 的資料庫。只要做一次。

#### 步驟 2：裝測試工具【Mac】

```bash
cd ~/Desktop/travel-scheduler/backend
uv add --dev pytest httpx2 ruff
```

`pyproject.toml` 最下面會多出：

```toml
[dependency-groups]
dev = [
    "httpx2>=…",
    "pytest>=…",
    "ruff>=…",
]
```

（`httpx2`：`TestClient` 用它送請求。裝成舊的 `httpx` 也能跑，但每次都會跳「已經過時」的警告。）

#### 步驟 3：ruff 的設定，自動排好 import【Mac】

`backend/pyproject.toml` **最下面加**（原本的 `[project]`、`[dependency-groups]` 要留著，不是整個換掉）：

```toml
# ---------- ruff：檢查程式寫法（第 11 課） ----------
[tool.ruff]
# Alembic 自動產生的遷移檔不檢查：是工具寫的，不是我們寫的
extend-exclude = ["alembic/versions"]
# 我們自己的程式放在這兩個地方：排 import 順序時，ruff 才分得出哪些是自己的
src = [".", "tests"]

[tool.ruff.lint.isort]
# backend 裡剛好有一個叫 alembic 的資料夾（放遷移檔），ruff 會誤以為 alembic 套件是我們自己的
known-third-party = ["alembic"]

[tool.ruff.lint.flake8-bugbear]
# 參數的預設值寫 Depends(...)、Query(...) 是 FastAPI 官方的寫法，不是錯誤
extend-immutable-calls = [
    "fastapi.Depends",
    "fastapi.Query",
    "fastapi.Header",
    "fastapi.Cookie",
]

[tool.ruff.lint.per-file-ignores]
# conftest.py 要先設定環境變數，才能 import 我們的程式，所以 import 不在檔案最上面（E402）
"tests/conftest.py" = ["E402"]

# ---------- pytest：測試（第 11 課） ----------
[tool.pytest.ini_options]
# 測試放在 tests 資料夾
testpaths = ["tests"]
# 從 backend 這一層開始找 import（才找得到 core、router、main…）
pythonpath = ["."]
```

（`pytest` 的設定也一起加了，步驟 5 會用到。）

然後：

```bash
uv run ruff check .
uv run ruff check --fix .
uv run ruff check .
git diff --stat
```

| 指令 | 應該看到 |
|---|---|
| 第一次 `check` | 大約 10 個 `I001`（import 沒排好） |
| `--fix` | `Found … errors (… fixed, 0 remaining).` |
| 第二次 `check` | `All checks passed!` |
| `git diff --stat` | 10 個左右的 `.py` 檔被改（只改 import 的順序）＋ `pyproject.toml`、`uv.lock` |

ruff 排 import 的規則：標準函式庫 → 第三方套件 → 我們自己的程式，三組之間空一行，每組照字母排。

#### 步驟 4：寫測試【Mac】

`backend` 裡新增一個 `tests` 資料夾，放 7 個檔案。

**① `tests/conftest.py`**：共用的準備工作

```python
"""測試共用的準備工作：pytest 會先讀這個檔案。

- 用「測試專用」的資料庫和 Redis，不會動到開發用的資料
- 金鑰全部用假的：測試不會真的去問 Google、Gemini（不花額度）
- 每個測試開始前，把資料清空
"""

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
```

- **最重要的是最上面那幾行 `os.environ`**：一定要在 `from core.database import …` **之前**。`core/database.py` 一被 import 就會讀 `DATABASE_URL`，晚了就會連到開發用的資料庫。
- `setdefault`：「沒設定才用這個」。之後在 GitHub 上跑，可以換成 GitHub 給的資料庫網址。
- 金鑰用 `os.environ[…] =`（不是 `setdefault`）：**一定**蓋掉成假的，不管電腦上有沒有真的。
- `TRUNCATE … RESTART IDENTITY CASCADE`：清空資料表、編號從 1 重新算、有關聯的一起清。

**② `tests/helpers.py`**：測試裡常用的小工具

```python
"""測試裡常用的小工具"""


def signup(client, email="test@example.com", password="password123", name="測試"):
    """註冊（註冊完就是登入的狀態，client 會記住登入的 cookie）"""
    resp = client.post(
        "/api/signup", json={"email": email, "password": password, "name": name}
    )
    assert resp.status_code == 201
    return resp.json()
```

**③ `tests/test_health.py`**

```python
def test_health_ok(client):
    """資料庫、Redis 都正常：回 200 和 ok"""
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}
```

**④ `tests/test_auth.py`**：註冊、登入、登出

```python
from helpers import signup


def test_signup_then_logged_in(client):
    """註冊完就是登入的狀態：/api/me 拿得到自己"""
    signup(client, email="boris@example.com")
    resp = client.get("/api/me")
    assert resp.json()["email"] == "boris@example.com"


def test_signup_same_email_twice(client):
    """同一個 Email 不能註冊兩次（大小寫不同也算同一個）"""
    signup(client, email="boris@example.com")
    resp = client.post(
        "/api/signup",
        json={"email": "Boris@Example.com", "password": "password123", "name": "B"},
    )
    assert resp.status_code == 409


def test_login_wrong_password(client):
    """密碼錯、Email 不存在：都回 401，而且訊息一樣（不讓別人試出誰有註冊）"""
    signup(client, email="boris@example.com")
    client.post("/api/logout")

    wrong_password = client.post(
        "/api/login", json={"email": "boris@example.com", "password": "wrong-password"}
    )
    no_such_user = client.post(
        "/api/login", json={"email": "nobody@example.com", "password": "password123"}
    )
    assert wrong_password.status_code == 401
    assert no_such_user.status_code == 401
    assert wrong_password.json() == no_such_user.json()


def test_logout(client):
    """登出之後，/api/me 回 null"""
    signup(client)
    client.post("/api/logout")
    assert client.get("/api/me").json() is None
```

**⑤ `tests/test_trips.py`**：權限

```python
from fastapi.testclient import TestClient

from helpers import signup
from main import app


def test_other_user_cannot_open_my_trip(client):
    """別人的行程打不開（403）"""
    signup(client, email="a@example.com")
    trip_id = client.post("/api/trips", json={"title": "A 的行程", "days": 2}).json()["id"]

    with TestClient(app) as other:  # 另一個瀏覽器，登入另一個帳號
        signup(other, email="b@example.com")
        resp = other.get(f"/api/trips/{trip_id}")
    assert resp.status_code == 403


def test_anonymous_trip_needs_edit_token(client):
    """沒登入建的行程：要帶建立時拿到的鑰匙（X-Edit-Token）才打得開"""
    created = client.post("/api/trips", json={"title": "匿名行程", "days": 1}).json()
    trip_id = created["id"]

    without_token = client.get(f"/api/trips/{trip_id}")
    with_token = client.get(
        f"/api/trips/{trip_id}", headers={"X-Edit-Token": created["edit_token"]}
    )
    assert without_token.status_code == 403
    assert with_token.status_code == 200
```

**⑥ `tests/test_search.py`**：AI 的次數上限、退還（第 10 課第 6 段（3））

```python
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
        db.add(Destination(place_name=f"景點{i}", input_region="京都", city_name="京都市"))
    db.commit()

    resp = client.post("/api/search", json={"location": "京都"})
    assert resp.json()["status"] == "completed"
    assert len(resp.json()["destinations"]) == 5
    assert sent_to_worker == []


def test_user_daily_limit(client, sent_to_worker):
    """每人每天最多派 AI 3 次，第 4 次被擋"""
    signup(client)
    cities = ["城市A", "城市B", "城市C", "城市D"]
    statuses = [client.post("/api/search", json={"location": c}).json()["status"] for c in cities]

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
    result = tasks.ingest_location_task.apply(args=("京都", ["user-key", "site-key"]))

    assert result.failed()
    assert redis_client.get("user-key") == "0"
    assert redis_client.get("site-key") == "2"
```

- `sent_to_worker`：自己寫的 fixture。把 `.delay()` 換成假的，只記下「派了什麼」；測試就能檢查「有沒有派 AI、派了幾次」。
- `tasks.ingest_location_task.apply(...)`：不經過 Redis 排隊，**直接在這裡**把 worker 的工作跑一次。

**⑦ `tests/test_legs.py`**：交通時間的備案

```python
import requests

from services import legs

KYOTO_STATION = {"from_lat": 34.9858, "from_lng": 135.7588}
KIYOMIZU = {"to_lat": 34.9949, "to_lng": 135.7850}


def test_uses_google_when_ok(client, monkeypatch):
    """Google 有回答：用 Google 的時間"""
    monkeypatch.setattr(
        legs,
        "google_route",
        lambda *args: {"distance_meters": 3000, "duration_minutes": 12, "estimated": False},
    )
    resp = client.get("/api/legs/estimate", params={"mode": "DRIVE", **KYOTO_STATION, **KIYOMIZU})
    assert resp.status_code == 200
    assert resp.json()["duration_minutes"] == 12
    assert resp.json()["estimated"] is False


def test_falls_back_when_google_fails(client, monkeypatch):
    """Google 出錯（例如今天的額度用完）：不回錯誤，改用直線估算"""

    def google_down(*args):
        raise requests.HTTPError("429 Too Many Requests")

    monkeypatch.setattr(legs, "google_route", google_down)
    resp = client.get("/api/legs/estimate", params={"mode": "WALK", **KYOTO_STATION, **KIYOMIZU})
    assert resp.status_code == 200
    assert resp.json()["estimated"] is True
```

寫完之後，ruff 再排一次 import：

```bash
uv run ruff check --fix .
uv run ruff check .
```

#### 步驟 5：跑測試【Mac】

```bash
uv run pytest
```

最後一行是 `14 passed`。想看每個測試的名字：

```bash
uv run pytest -v
```

| 檔案 | 測試 | 確認的事 |
|---|---|---|
| `test_health.py` | `test_health_ok` | `/api/health` 回 200（資料庫、Redis 都連得上） |
| `test_auth.py` | `test_signup_then_logged_in` | 註冊完就是登入的狀態 |
| | `test_signup_same_email_twice` | 同一個 Email（大小寫不同也算）不能註冊兩次 |
| | `test_login_wrong_password` | 密碼錯、Email 不存在都回 401，訊息一樣 |
| | `test_logout` | 登出之後 `/api/me` 是 null |
| `test_trips.py` | `test_other_user_cannot_open_my_trip` | 別人的行程回 403 |
| | `test_anonymous_trip_needs_edit_token` | 匿名行程要有鑰匙才打得開 |
| `test_search.py` | `test_not_logged_in_needs_login` | 沒登入、資料庫不夠：請他登入，不派 AI |
| | `test_enough_in_database_no_ai` | 資料庫有 5 個：直接回，不派 AI |
| | `test_user_daily_limit` | 每人每天 3 次，第 4 次被擋 |
| | `test_site_full_gives_back_user_quota` | 全站用完：自己的那一次還回去 |
| | `test_failed_task_gives_back_quota` | AI 失敗：兩個次數都還回去 |
| `test_legs.py` | `test_uses_google_when_ok` | Google 有回答就用 Google 的 |
| | `test_falls_back_when_google_fails` | Google 出錯：改用直線估算 |

#### 步驟 6：故意改壞一次，看測試變紅（建議做）【Mac】

`backend/main.py` 的 `redis_client.ping()` 暫時改成 `redis_client.pint()`，然後：

```bash
uv run pytest
```

會看到 `FAILED tests/test_health.py::test_health_ok - AttributeError: 'Redis' object has no attribute 'pint'`、`1 failed, 13 passed`。**改回 `ping()`**，再跑一次，回到 `14 passed`。

這就是第 10 課那次的錯：有測試的話，push 之前就抓到了。

#### 步驟 7：不要進 git、不要進映像檔的東西，然後 commit【Mac】

專案最外層的 `.gitignore` 加兩行（pytest、ruff 的快取資料夾）：

```
.pytest_cache/
.ruff_cache/
```

`backend/.dockerignore` 加三行（測試不用放進正式環境的映像檔）：

```
tests/
.pytest_cache/
.ruff_cache/
```

```bash
cd ~/Desktop/travel-scheduler
git status
git add .gitignore backend
git commit -m "第 11 課第 1 段：pytest 測試、ruff 檢查"
git push
```

`git status` 裡**不應該**出現 `.pytest_cache`、`.ruff_cache`。

主機這次**可以不用更新**：改的是測試和 import 的順序，網站的行為沒變。下次有改功能時一起更新就好。

#### 步驟 8：回報給我

1. 步驟 3：第一次 `ruff check` 有幾個問題、`--fix` 之後是不是 `All checks passed!`。
2. 步驟 5：`uv run pytest` 的最後一行。
3. 步驟 6（有做的話）：有沒有看到紅色的 `FAILED`。
4. 步驟 7：commit 的結果。

### 3. 這一段結束後

```
travel-scheduler 專案
├── .gitignore                ← 改：多 .pytest_cache/、.ruff_cache/
└── backend/
    ├── pyproject.toml        ← 改：dev 套件（pytest、httpx2、ruff）、ruff 和 pytest 的設定
    ├── uv.lock               ← 改：鎖住版本
    ├── .dockerignore         ← 改：tests/ 不進映像檔
    ├── （10 個左右的 .py）    ← 改：只有 import 的順序
    └── tests/                ← 新增
        ├── conftest.py       ← 測試用的資料庫、Redis、假金鑰、每次清空
        ├── helpers.py        ← signup()
        ├── test_health.py    ← 1 個
        ├── test_auth.py      ← 4 個
        ├── test_trips.py     ← 2 個
        ├── test_search.py    ← 5 個
        └── test_legs.py      ← 2 個

Mac 的開發用 PostgreSQL
└── travel_scheduler_test     ← 新增：測試專用
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 測試 | 10 個（大約 315 行）：安全、資料格式、AI 爬蟲、分享 | 14 個：健康檢查、登入、權限、AI 次數上限和退還、交通時間的備案 |
| 資料庫 | 用**假的**（mock）代替 | **真的** PostgreSQL（測試專用的資料庫），用 Alembic 建表：SQL、遷移檔都一起測到 |
| lint | ruff | ruff（版本鎖在 `uv.lock`，設定寫在 `pyproject.toml`） |

用假的資料庫：不用開資料庫就能跑，比較快；但 SQL 寫錯、遷移檔有問題都抓不到。用真的：要先開資料庫（GitHub 上也做得到，第 2 段），但測到的東西跟正式環境比較像。

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `warning: No requires-python value found in the workspace`（2026-12-07 遇到） | 步驟 3 把 `pyproject.toml` **整個換成** ruff、pytest 的設定，上面的 `[project]`（套件清單、Python 版本）和 `[dependency-groups]` 都不見了。不修的話，`uv sync`、主機建映像檔都會出錯 | 把原本的 `[project]`、`[dependency-groups]` 補回最上面（`git show HEAD:backend/pyproject.toml` 看得到原本的）；`uv lock --check` 沒有錯誤就對了 |
| `git diff --stat` 的畫面停住、最下面是 `:` 或 `(END)`，一直重複出現 | git 用「分頁器」（less）顯示比較長的結果，在等你按鍵 | 按 `q` 離開；或改用 `git --no-pager diff --stat` |
| `connection … port 5433 failed: Connection refused` | 開發用的 PostgreSQL 沒開 | 專案最外層 `docker compose up -d` |
| `database "travel_scheduler_test" does not exist` | 沒建測試用的資料庫 | 步驟 1 第二行 |
| `ModuleNotFoundError: No module named 'core'` | `pyproject.toml` 少了 `pythonpath = ["."]`，或不在 `backend` 資料夾裡跑 | 對照步驟 3；`cd ~/Desktop/travel-scheduler/backend` |
| `RuntimeError: 測試只能用名字裡有 _test 的資料庫`（2026-12-07 遇到），打開 `conftest.py` 發現 `import pytest`、`from main import app` 那些跑到 `os.environ` 上面 | VS Code 裝了 autopep8、而且開了「存檔時自動排版」：它看到 import 不在最上面，就自動搬上去。結果我們的程式比 `os.environ` 先被讀到，拿到的是開發用的資料庫 → 被保險擋下來（保險有用！） | import 搬回 `os.environ` 那幾行下面，前後加 `# autopep8: off`、`# autopep8: on`（步驟 4 ① 的寫法），存檔後再看一次有沒有被搬 |
| 其他測試檔存檔後，長的那行被拆成兩行 | 同一個 autopep8：一行超過 79 個字就自動換行 | 不用管，程式意思一樣 |
| `ValueError: No API key was provided` | `conftest.py` 的 `os.environ` 那幾行，寫在 `from core…`／`from main…` 的**後面** | 搬到最上面（只在 `import os` 後面） |
| `RuntimeError: 測試只能用名字裡有 _test 的資料庫` | 終端機裡設了別的 `DATABASE_URL`（例如 `export` 過） | 開一個新的終端機分頁再跑 |
| `StarletteDeprecationWarning: … install httpx2 instead` | 裝成了 `httpx` | `uv remove --dev httpx`、`uv add --dev httpx2` |
| `ruff check` 說 `I001` | 新寫的檔案 import 沒排好 | `uv run ruff check --fix .` |
| 測試跑完，開發用的資料不見了 | 不會發生：測試用的是 `travel_scheduler_test` 和 Redis 第 15 號；`conftest.py` 的保險也會擋 | — |

### 📌 這一段的 3 個重點

1. **測試＝出餐前的試吃**：準備 → 動作 → `assert` 檢查；改壞了就變紅。
2. **外面的服務都換成假的**（monkeypatch）：不花額度、結果穩定；資料庫用真的，但是**測試專用**的。
3. **ruff 的版本和設定都要固定**（`uv.lock`、`pyproject.toml`）：Mac 和 GitHub 的結果才會一樣。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. `conftest.py` 的 `os.environ` 為什麼一定要寫在 `from core.database import …` 前面？
2. 金鑰為什麼要**蓋掉**成假的（`os.environ[...] =`），而不是用 `setdefault`？
3. 為什麼在每個測試**開始前**清空資料，而不是結束後？
4. `test_user_daily_limit` 為什麼要把 `.delay()` 換成假的？不換會怎樣？

<details>
<summary>點開看解答</summary>

1. `core/database.py` 一被 import，就讀 `DATABASE_URL`、建好連線。如果那時候還沒設定，它會讀到 `.env` 裡開發用的資料庫，測試就會把開發用的資料清掉（還好有 `_test` 的保險會擋）。
2. `setdefault` 是「沒設定才用」：你的 Mac 上 `.env` 有真的金鑰，萬一某個測試忘了換成假的，就會真的去問 Google、Gemini，花到額度。直接蓋掉成假的，就算漏換，也只會失敗，不會花錢。
3. 如果上一個測試跑到一半失敗，結束後的清理可能沒跑到，下一個測試就會拿到髒資料。每個測試開始前自己清，不管上一個怎樣，自己都是乾淨的開始。
4. 不換的話，`.delay()` 會真的把工作丟進 Redis 排隊，等 worker 來做：測試裡沒有 worker，工作會一直卡在那裡；就算有 worker，也會真的去搜尋、問 Gemini、問 Google。測試只想確認「有沒有派、派了幾次」，換成假的、記下來就好。

</details>

### 7. 你的實作紀錄（第 1 段）

| 日期 | 步驟 | 結果 |
|---|---|---|
| 2026-12-07 | 1～3 | 建好 `travel_scheduler_test`、裝好 pytest／httpx2／ruff。`pyproject.toml` 被整個換掉 → 補回 `[project]`、`[dependency-groups]`（踩雷第 1 列）；`ruff check --fix` 排好 10 個檔案的 import → `All checks passed!` |
| 2026-12-07～08 | 4～5 | 第一次 `uv run pytest`：`RuntimeError: 測試只能用名字裡有 _test 的資料庫`。原因是 VS Code 的 autopep8 把 import 搬到最上面（踩雷）；加上 `# autopep8: off／on` 之後 **14 passed** |
| 2026-12-07～08 | 6 | `pint` → `1 failed, 13 passed`；改回 `ping` → `14 passed` |
| 2026-12-08 | 7 | `.gitignore`、`.dockerignore` 加好；commit `6f53f8c`，已 push |

---

## 第 2 段：CI（GitHub Actions 自動檢查）

### 開始前查到的、測過的（2026-12-08）

我在 Mac 上模擬「GitHub 的機器」會遇到的情況：從 repo 重新抓一份**乾淨的**程式（沒有 `.env`、`.venv`、`node_modules`），開全新的 PostgreSQL、Redis，照工作流程檔的步驟做一遍。

| 測試 | 結果 |
|---|---|
| 要用的 action 現在最新的版本 | `actions/checkout` v7、`astral-sh/setup-uv` v10.4.2、`actions/setup-node` v7。setup-uv **只有完整版本號的標籤**（`v10.4.2`），沒有 `v10`（這點我沒測到，2026-12-08 在 GitHub 上才踩到，見踩雷）。三個都已經用 Node 24 跑，**不用**像原專案那樣加 `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24` |
| 後端：`uv sync --locked` | 照 `uv.lock` 裝好，沒有 `.env` 也沒問題 |
| 後端：`ruff check .` | `All checks passed!` |
| 後端：`pytest`（全新的資料庫，沒有任何金鑰） | **14 passed**。`conftest.py` 自己給假金鑰、用 Alembic 建表，不用另外準備什麼 |
| 前端：`npm ci` → `npm run lint` → `npm run build`（沒有 `.env.local`） | 都過。build 會**順便做型別檢查**（畫面上的 `Running TypeScript`），不用另外跑 `tsc`。沒有地圖金鑰也建得起來（只是地圖不會顯示，CI 用不到） |
| 兩個 Dockerfile | 都建得起來 |
| 工作流程檔給 actionlint（專門檢查 GitHub Actions 寫法的工具）看 | 沒有問題 |
| 要不要錢 | **公開的 repo 用 GitHub 的一般機器跑，免費、沒有分鐘數上限**（私人 repo 每個月有固定的免費分鐘數） |

資料來源：[GitHub Actions：工作流程的寫法](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)、[GitHub Actions：PostgreSQL 服務容器](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers)、[setup-uv](https://github.com/astral-sh/setup-uv)、[setup-node](https://github.com/actions/setup-node)、[GitHub Actions 的費用](https://docs.github.com/en/billing/concepts/product-billing/github-actions)、[徽章](https://docs.github.com/en/actions/how-tos/monitor-workflows/add-a-status-badge)、[gh pr checks](https://cli.github.com/manual/gh_pr_checks)

### 1. 學到的觀念

#### CI 是什麼

**CI**（Continuous Integration，持續整合）：每次把程式推上 GitHub，就**自動**把檢查跑一遍。

第 1 段的檢查要你自己記得跑。CI 補上兩個漏洞：

| 只在 Mac 上跑 | 加上 CI |
|---|---|
| 忘了跑 `pytest` 就 push，沒人知道 | 每次 push 都跑；失敗會寄信給你 |
| 「我電腦上可以」：其實靠的是 `.env`、只在 Mac 上裝過的套件、忘了 commit 的檔案 | GitHub 每次都用**全新的機器**，只有 repo 裡的東西，缺什麼馬上失敗 |
| 別人看你的專案，不知道程式到底能不能跑 | README 上的徽章：綠色＝最新的程式全部檢查通過 |

餐廳比喻：第 1 段是廚師自己試吃。CI 是**中央廚房的品管站**：每次有新食譜送來（push），品管站拿一套**全新的廚具**，照食譜從頭做一次、試吃；不合格就亮紅燈、通知廚師。

**CD**（Continuous Deployment，持續部署）是再下一步：品管通過就自動上菜（自動部署到主機）。這一段**只做 CI**，主機完全不會被動到。

#### GitHub Actions 的名詞

| 名詞 | 白話 | 我們的 |
|---|---|---|
| workflow（工作流程） | 一份「什麼時候、做哪些事」的說明書，放在 `.github/workflows/` | `ci.yml` |
| `on`（觸發條件） | 什麼時候開始跑 | push 到 main、開 PR、手動按按鈕 |
| runner | GitHub 借你的機器：每次都是全新的 Ubuntu，跑完就丟掉 | `ubuntu-latest` |
| job（工作） | 在**一台** runner 上照順序做的一串步驟；不同的 job **同時**跑，各用各的機器 | `backend`、`frontend`、`docker` |
| step（步驟） | job 裡的一步：`run:` 是打指令，`uses:` 是用別人寫好的步驟 | `uv run pytest -v` |
| action | `uses:` 後面那個「別人寫好的步驟」，`@v7` 是版本 | `actions/checkout@v7`（把程式碼抓下來） |
| service（服務容器） | job 旁邊順便開的容器，跑完一起丟掉 | 測試用的 PostgreSQL、Redis |

#### 三個 job 各抓什麼錯

| job | 做什麼 | 抓得到 |
|---|---|---|
| 後端 | `uv sync --locked` → `ruff check` → `pytest` | `pint` 這種錯、權限和次數的規則被改壞、`uv.lock` 忘了更新、遷移檔有問題 |
| 前端 | `npm ci` → `npm run lint` → `npm run build` | eslint 的問題、TypeScript 型別錯誤、`package-lock.json` 忘了更新、build 失敗 |
| 映像檔 | 兩個 `docker build` | Dockerfile 寫錯、`.dockerignore` 擋掉了需要的檔案、基底映像檔的版本不見了 |

映像檔「建得起來」**不代表程式是對的**：`pint` 一樣建得起來（步驟 13 會親眼看到）。所以三種都要。

#### 為什麼 CI 不需要任何金鑰

| 誰 | 要金鑰嗎 | 為什麼 |
|---|---|---|
| 後端測試 | 不用 | `conftest.py` 自己給假的；會連到 Google、Gemini 的地方都換成假的（第 1 段的 monkeypatch） |
| 前端 build | 不用 | 地圖金鑰是瀏覽器在用的；沒有的話地圖不顯示，但建得起來 |
| 建映像檔 | 不用 | 只建、不上傳、不部署 |

**真的金鑰不要給 CI 的測試用**：CI 一天可能跑很多次，萬一哪個測試漏換成假的，就會真的去問 Google、花到額度。之後如果做第 3、4 段（自動部署），才會用到 GitHub 的 Secrets（加密保存的設定）。

### 2. 實作步驟

#### 步驟 9：寫工作流程檔【Mac】

```bash
cd ~/Desktop/travel-scheduler
mkdir -p .github/workflows
```

在 VS Code 新增 `.github/workflows/ci.yml`（資料夾名字**前面有一個點**、`workflows` **有 s**）：

```yaml
# CI：每次 push 到 main、或開 PR，GitHub 就開幾台乾淨的機器，把檢查全部跑一遍
# 三個工作（job）同時跑：後端、前端、映像檔。全部打勾 ✅ 才算過

name: CI

on:
  push:
    branches: [main]
    # 只改講義（docs 資料夾）不用跑：網站的程式沒變
    paths-ignore:
      - "docs/**"
  pull_request:
    paths-ignore:
      - "docs/**"
  # Actions 頁面多一個「Run workflow」按鈕，可以手動跑
  workflow_dispatch:

# GitHub 給這次執行的通行證，只開「讀程式碼」的權限就夠了（CI 不用改任何東西）
permissions:
  contents: read

jobs:
  # ---------- 後端：ruff 檢查、pytest 測試 ----------
  backend:
    name: 後端（ruff、pytest）
    runs-on: ubuntu-latest
    # 卡住的話 10 分鐘就停（預設是 6 小時）
    timeout-minutes: 10

    # 測試要用的資料庫、Redis：GitHub 幫我們開成容器
    # 帳號、密碼、資料庫名字、port 都跟 Mac 上的一樣，所以 conftest.py 的預設值直接能用
    services:
      db:
        image: postgres:17-alpine
        env:
          POSTGRES_USER: travel
          POSTGRES_PASSWORD: localdev
          POSTGRES_DB: travel_scheduler_test
        ports:
          - 5433:5432
        # 等資料庫真的能連了，才開始跑下面的步驟
        options: >-
          --health-cmd "pg_isready -U travel"
          --health-interval 5s
          --health-timeout 5s
          --health-retries 10
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 5s
          --health-timeout 5s
          --health-retries 10

    # 下面的 run 都在 backend 資料夾裡執行
    defaults:
      run:
        working-directory: backend

    steps:
      # 把程式碼抓到這台機器上
      - uses: actions/checkout@v7

      # 裝 uv（跟 Mac、Dockerfile 同一版）和 Python 3.13；裝過的套件會存起來，下次比較快
      # setup-uv 沒有「@v10」這種只寫大版本的標籤，要寫完整的版本號
      - uses: astral-sh/setup-uv@v10.4.2
        with:
          version: "0.12.2"
          python-version: "3.13"
          working-directory: backend

      # 照 uv.lock 裝套件（包含 pytest、ruff 這些開發用的）。--locked：uv.lock 跟 pyproject.toml 對不上就直接失敗
      - run: uv sync --locked

      - run: uv run ruff check .

      - run: uv run pytest -v

  # ---------- 前端：eslint 檢查、build（build 會順便檢查 TypeScript） ----------
  frontend:
    name: 前端（eslint、build）
    runs-on: ubuntu-latest
    timeout-minutes: 10

    defaults:
      run:
        working-directory: frontend

    steps:
      - uses: actions/checkout@v7

      # 裝 Node 24（跟 Dockerfile 一樣）；npm 下載過的套件會存起來
      - uses: actions/setup-node@v7
        with:
          node-version: "24"
          cache: npm
          cache-dependency-path: frontend/package-lock.json

      # 照 package-lock.json 裝套件（跟 Dockerfile 一樣用 npm ci）
      - run: npm ci

      - run: npm run lint

      - run: npm run build
        env:
          NEXT_TELEMETRY_DISABLED: "1"

  # ---------- 映像檔：兩個 Dockerfile 都建得起來（只建，不上傳） ----------
  docker:
    name: 映像檔（docker build）
    runs-on: ubuntu-latest
    timeout-minutes: 15

    steps:
      - uses: actions/checkout@v7

      - run: docker build -t travel-backend ./backend

      - run: docker build -t travel-frontend ./frontend
```

YAML 的三個規則：

- 用**空格**縮排，不能用 Tab；同一層要對齊（照上面貼就對了）。
- `#` 後面是註解。
- `- ` 開頭是清單裡的一項。

#### 步驟 10：commit、push【Mac】

```bash
git add .github
git commit -m "第 11 課第 2 段：GitHub Actions CI"
git push
```

#### 步驟 11：到 GitHub 看結果【瀏覽器】

1. 打開 repo 的頁面 → 上面的 **Actions** 分頁。
2. 最上面一筆是剛剛的 commit（黃色圓圈＝正在跑）。點進去。
3. 看到三個 job 同時在跑：後端、前端、映像檔。點任何一個，可以看到每個步驟的輸出（跟在終端機看到的一樣），點步驟的名字展開。
4. 幾分鐘之後，三個都變成綠色的勾 ✅。

| 看哪裡 | 應該看到 |
|---|---|
| Actions 分頁 | 最新一筆是綠色的勾 |
| 後端 job 的 `uv run pytest -v` | `14 passed` |
| 前端 job 的 `npm run build` | `Compiled successfully`、`Running TypeScript` |
| repo 首頁、commit 旁邊 | 綠色的勾（滑鼠移過去：3 個都通過） |

紅了的話：點紅色的 job → 找到紅色的步驟 → 看最後幾行的錯誤，貼給我。

#### 步驟 12：README 放徽章【Mac】

專案最外層的 `README.md`，第一行 `# Travel Scheduler` 下面**空一行**，加這一行：

```markdown
[![CI](https://github.com/Boris-lai/travel-scheduler/actions/workflows/ci.yml/badge.svg)](https://github.com/Boris-lai/travel-scheduler/actions/workflows/ci.yml)
```

```bash
git add README.md
git commit -m "README：CI 徽章"
git push
```

repo 首頁的 README 會多一個小牌子 `CI | passing`（綠色），點它會跳到 Actions 頁面。這次 push 也會跑一次 CI（`README.md` 不在 `docs` 資料夾裡）。

#### 步驟 13：開一個 PR，故意讓 CI 變紅（建議做）【Mac】

公司裡改程式通常是這樣：**開一條分支 → 在分支上改 → 開 PR（Pull Request：請大家看過再合併）→ CI 通過、有人審過 → 才合併進 main**。這一步走一次這個流程，順便看 CI 怎麼擋住壞掉的程式。

**① 開一條分支，故意改壞**

```bash
git switch -c try-ci
```

`backend/main.py` 的 `redis_client.ping()` 改成 `redis_client.pint()`，存檔。

```bash
git add backend/main.py
git commit -m "試試看：故意打錯字，看 CI 會不會擋"
git push -u origin try-ci
gh pr create --fill
gh pr checks --watch
```

| 指令 | 白話 |
|---|---|
| `git switch -c try-ci` | 開一條叫 `try-ci` 的分支，切過去（main 不受影響） |
| `git add backend/main.py`、`git commit -m "…"` | 只 commit `main.py` 這一個檔案（不要用 `-am`：它會把**所有**改過的檔案一起帶走，例如還沒 commit 的講義） |
| `git push -u origin try-ci` | 把這條分支推上 GitHub |
| `gh pr create --fill` | 開 PR，標題直接用 commit 訊息 |
| `gh pr checks --watch` | 在終端機看 CI 跑，全部跑完才結束 |

如果出現 `no checks reported on the 'try-ci' branch`：GitHub 還沒開始跑，等 10 秒再打一次 `gh pr checks --watch`。

應該看到：**後端 ❌**，前端 ✅、映像檔 ✅（打錯字一樣建得起來）。

再打 `gh pr view --web`，瀏覽器會打開這個 PR：下面寫著 **Some checks were not successful**，有紅色的叉叉。點後端那一列的 **Details**，可以看到 `AttributeError: 'Redis' object has no attribute 'pint'`。GitHub 也會寄一封「失敗」的通知信給你。

**② 修好，再推一次**

`pint()` 改回 `ping()`，存檔。

```bash
git add backend/main.py
git commit -m "改回 ping"
git push
gh pr checks --watch
```

（一樣，出現 `no checks reported` 就等 10 秒再打。）三個都 ✅，PR 頁面變成 **All checks have passed**。

**不要按 Re-run**：Re-run 重跑的是**舊的** commit（還是 `pint`），一樣會紅。修好之後 push，GitHub 會拿新的 commit 自動再跑一次。也要**等綠了再關 PR**：關掉的 PR 不會再跑 CI。

**③ 收尾：這個 PR 只是練習，關掉、不要合併**（main 上本來就是對的）

```bash
git switch main
gh pr close try-ci --delete-branch
```

`--delete-branch`：GitHub 上和 Mac 上的 `try-ci` 分支都一起刪掉。

#### 步驟 14：回報給我

1. 步驟 11：三個 job 是不是都 ✅，大概跑了多久（Actions 頁面上有寫）。
2. 步驟 12：README 的徽章是不是綠色的 `passing`。
3. 步驟 13（有做的話）：第一次 `gh pr checks` 的結果、修好之後的結果。

### 3. 這一段結束後

```
travel-scheduler 專案
├── .github/
│   └── workflows/
│       └── ci.yml        ← 新增：CI 的說明書
└── README.md             ← 改：CI 徽章

每次 push 到 main（或開 PR）：
  GitHub ──► 3 台全新的 Ubuntu 同時跑
              ├── 後端：uv sync → ruff → pytest（旁邊開 PostgreSQL、Redis）
              ├── 前端：npm ci → lint → build（含型別檢查）
              └── 映像檔：docker build × 2
         ──► 全部 ✅：徽章綠色
         ──► 有 ❌：徽章紅色、寄信給你
```

主機：**沒有變**。CI 只檢查，不部署。

### 4. 跟原專案對照

| 項目 | 原專案（`ci.yml`） | 我們 |
|---|---|---|
| 什麼時候跑 | 任何分支的 push ＋ PR（PR 的分支會跑兩次） | push 到 main ＋ PR ＋ 手動；只改講義不跑 |
| 後端 | pip 裝套件 → ruff → 用 `schema.sql` 建表 → pytest | uv（照 `uv.lock`）→ ruff → pytest（用 **Alembic** 建表，遷移檔一起測到） |
| 資料庫 | MySQL 8.0 服務容器 | PostgreSQL 17 服務容器（跟正式環境同一版） |
| 前端 | 沒檢查 | eslint ＋ build（含型別檢查） |
| Dockerfile | CI 沒檢查（部署時才建） | 每次都建一次 |
| 權限 | 沒寫（用預設的） | 只給「讀程式碼」 |
| 卡住多久停 | 沒寫（預設 6 小時） | 10～15 分鐘 |
| Node 24 的警告 | 加 `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24` | 不用：新版的 action 本來就用 Node 24 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 三個 job 都是 2～3 秒就 ❌，寫著 `The job was not started because your account is locked due to a billing issue`（2026-12-08 遇到） | 不是程式或工作流程檔的問題，工作**根本沒開始**：GitHub 帳號的付款有狀況（扣款失敗、過期沒付、或是訂 Copilot／調高預算時的「預先授權」沒過），整個帳號的 Actions 都被鎖住，**公開的 repo 也一樣** | 右上角頭像 → **Settings** → **Billing & Licensing**：先看有沒有欠款或付款問題；再到 **Payment information** 把付款方式更新（**Edit**），GitHub 會重新授權，成功就自動解鎖（付款最多 24 小時）。看不到任何要處理的東西，就到 [GitHub Support](https://support.github.com) 請他們檢查。解鎖後：Actions 頁面點 **Re-run all jobs**，或 `gh workflow run ci.yml` |
| 後端的 job 2 秒就 ❌：`Unable to resolve action astral-sh/setup-uv@v10, unable to find version v10`（2026-12-08 遇到） | `@` 後面是版本的「標籤」。`actions/checkout`、`actions/setup-node` 有 `v7` 這種只寫大版本的標籤（會一直指向最新的 v7.x）；**setup-uv 沒有**，只有 `v10.4.2` 這種完整的版本號 | 改成 `astral-sh/setup-uv@v10.4.2`。更嚴格的寫法是寫 commit 的編號（SHA，setup-uv 的說明就是這樣寫），標籤可以被搬動，SHA 不行 |
| PR 上修好了，按 Re-run 還是紅的（2026-12-08 遇到） | Re-run 是「同一個 commit 再跑一次」，跑的還是**改壞的那個** commit | 修好後 push 新的 commit，GitHub 會自動跑；Re-run 只用在程式沒變、想再跑一次的時候（例如帳號剛解鎖） |
| 修好的 commit 沒有跑 CI（2026-12-08 遇到） | PR 已經關掉了：關閉的 PR 不會再觸發 CI | 先 push、等三個都綠，再關 PR |
| `git commit -am` 把不相干的檔案也 commit 進去（2026-12-08：講義跟著進了練習用的 PR，關掉 PR 後就不見了，已補回） | `-a`＝**所有**改過的檔案 | 先 `git status` 看有哪些；只想 commit 某個檔案就 `git add 檔名`，再 `git commit -m` |
| push 了，Actions 頁面什麼都沒有 | 檔案位置不對：要是 `.github/workflows/ci.yml`（前面有點、workflows 有 s） | `git ls-files .github` 看路徑對不對 |
| Actions 頁面寫 `Invalid workflow file` | YAML 縮排錯了（用了 Tab，或沒對齊） | 對照步驟 9，用空格對齊 |
| `uv sync --locked` 失敗：`The lockfile at uv.lock needs to be updated` | 改了 `pyproject.toml`，`uv.lock` 沒更新或沒 commit | Mac 上 `uv lock`，`uv.lock` 一起 commit |
| `npm ci` 失敗：`package.json and package-lock.json are not in sync` | 改了 `package.json`，`package-lock.json` 沒一起 commit | Mac 上 `npm install`，`package-lock.json` 一起 commit |
| 後端測試 `Connection refused`（port 5433） | `services` 的 `ports` 寫錯 | 要是 `5433:5432`（左邊：機器上的 port；右邊：容器裡的） |
| Mac 上測試會過，CI 卻失敗 | 通常是「只有 Mac 上有」的東西：沒 commit 的檔案、`.env` 裡的設定 | `git status` 看有沒有忘了 commit 的；看 CI 的錯誤訊息 |
| 只改 `docs` 的 commit，Actions 沒有跑 | `paths-ignore` 設的：只改講義不用檢查 | 正常 |
| 徽章是灰色的 `no status` | main 上還沒跑過 | 跑過一次就會有顏色 |
| `gh: command not found` | 沒裝 GitHub CLI | `brew install gh`，再 `gh auth login` |

### 📌 這一段的 3 個重點

1. **CI＝品管站**：每次 push，GitHub 用**全新的機器**把檢查全部跑一遍；只有 repo 裡的東西，「我電腦上可以」的問題躲不掉。
2. **三個 job 同時跑、各抓各的錯**：測試管「程式對不對」，build 管「建不建得起來」，兩種都要。
3. **CI 不需要真的金鑰**：外面的服務都換成假的。PR 上有紅色叉叉＝還不能合併。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. GitHub 每次都開一台**全新的**機器跑 CI，不沿用上一次的。這樣有什麼好處？
2. 打錯字（`pint`）的那次，映像檔的 job 是綠色的。為什麼？這說明了什麼？
3. 工作流程檔裡沒有任何金鑰，測試為什麼還能過？如果把真的 Gemini 金鑰給 CI 的測試用，有什麼風險？

<details>
<summary>點開看解答</summary>

1. 不會被上一次留下來的東西影響（舊的套件、檔案、資料）。機器上只有 repo 裡的東西：如果程式靠的是只有你電腦上才有的東西（沒 commit 的檔案、`.env`、手動裝的套件），CI 會馬上失敗，你就知道主機或別人拿到也會壞。
2. `docker build` 只是把程式和套件裝進映像檔，不會去呼叫 `/api/health`；錯字在函式裡面，要真的被執行才會出錯。所以「建得起來」不代表「是對的」，要靠測試。
3. `conftest.py` 自己設了假金鑰，會連到 Google、Gemini 的地方都用 monkeypatch 換成假的了。用真的金鑰：萬一哪個測試漏換，每次 push 都會真的去問、花到額度；金鑰放進 GitHub，也多一個可能外洩的地方。

</details>

### 7. 你的實作紀錄（第 2 段）

| 日期 | 步驟 | 結果 |
|---|---|---|
| 2026-12-08 | 9～10 | push 後三個 job 都 2～3 秒就 ❌：GitHub 帳號因為付款問題被鎖住（扣款失敗），跟程式無關。處理好付款、帳號解鎖後重跑 |
| 2026-12-08 | 11 | 前端 ✅、映像檔 ✅、後端 ❌：`setup-uv@v10` 找不到（我寫錯了版本標籤）→ 改成 `v10.4.2` → **三個都 ✅**（前端 31 秒、後端 45 秒、映像檔 1 分 35 秒；`14 passed`）。只改講義的 commit 沒有跑 CI（`paths-ignore` 有效） |
| 2026-12-08 | 12 | README 加徽章，CI ✅ |
| 2026-12-08 | 13 | PR #1：後端 ❌ `AttributeError: 'Redis' object has no attribute 'pint'`，前端、映像檔 ✅（打錯字一樣建得起來）。修好的 commit 沒有跑到 CI：按的是 Re-run（重跑舊的 commit），PR 又先關掉了（踩雷）。PR 已關閉、分支已刪；`git commit -am` 把講義一起帶進 PR，已補回 |
