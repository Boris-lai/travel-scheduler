# 第 11 課：CI/CD（GitHub Actions）

> **狀態**：✅ 完成（2026-12-10）：第 1 段（在 Mac 上寫測試、ruff）✅ ／ 第 2 段（CI）✅ ／ 第 3 段（GHCR）✅ ／ 第 4 段（CD）✅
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
| **3** | 在 GitHub 上建映像檔，推到 GHCR；主機改成只下載（2026-12-08 決定做） |
| 4 | CD：push 到 `main` 就自動部署（2026-12-08 決定做） |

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
| 2026-12-08 | 7 | `.gitignore`、`.dockerignore` 加好；commit `e4bbc91`，已 push |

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

---

## 第 3 段：在 GitHub 上建映像檔，推到 GHCR

### 開始前查到的、測過的（2026-12-08）

| 項目 | 結果 |
|---|---|
| 主機的 CPU | `x86_64`，跟 GitHub 的機器（`ubuntu-latest`，x64）同一種：在 GitHub 建的映像檔，主機直接能用，不用另外指定平台 |
| GitHub 的機器 | 公開 repo 用的 `ubuntu-latest`：**4 核心、16 GB 記憶體**，免費、不限次數。主機只有 2 GB |
| 主機的硬碟 | 58 GB 用了 7.9 GB；以前在主機上建映像檔留下的快取有 1.8 GB，改成下載之後可以清掉 |
| 要用的 action | `docker/setup-buildx-action` v4、`docker/login-action` v4、`docker/build-push-action` v7。這次**先確認過都有 `v4`、`v7` 這種大版本的標籤**（第 2 段 setup-uv 的教訓），也都用 Node 24 |
| GHCR 的規則 | 第一次推上去預設是**私人**的；改成公開之後**改不回私人**；公開的映像檔不用登入就能下載。用 GitHub 自動給的通行證（`GITHUB_TOKEN`）推的，會自動連到這個 repo |
| 映像檔裡有沒有秘密 | **沒有**：GitHub 抓下來的程式本來就沒有 `.env`（被 `.gitignore` 擋著），兩個 `.dockerignore` 也都擋了 `.env*`。前端映像檔裡有**瀏覽器用的地圖金鑰**，但它本來就寫在網站的 JavaScript 裡、誰都看得到，靠「只准 travel-scheduler.dev 用」和每日配額保護（第 10 課） |
| Mac 和主機的瀏覽器金鑰 | 一樣（只比對了雜湊值，沒有印出金鑰） |
| 新的 `ci.yml` | actionlint 檢查沒有問題 |
| 新的 `docker-compose.prod.yml` | `docker compose config` 檢查沒有問題；`IMAGE_TAG` 沒設的時候用 `latest`，設了就換成那一版 |
| **沒辦法先測的** | 真的推到你的 GHCR、主機真的下載：一定要在你的帳號上做。所以每一步都寫了「看到什麼才算對」，主機那一步也寫了萬一不對怎麼退回 |

資料來源：[GitHub：Container registry（GHCR）](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)、[GitHub：套件的公開／私人](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility)、[GitHub：機器的規格](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)、[GitHub：Secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)、[build-push-action](https://github.com/docker/build-push-action)、[Docker：GitHub Actions 的快取](https://docs.docker.com/build/cache/backends/gha/)

### 1. 學到的觀念

#### 為什麼要在 GitHub 上建映像檔

| | 現在（主機自己建） | 改了之後（GitHub 建、主機下載） |
|---|---|---|
| 誰建 | 主機（2 GB）：建前端最吃記憶體，要靠 swap 撐 | GitHub 的機器（16 GB） |
| 主機更新要多久 | 建前端 1～2 分鐘 | 只下載，幾十秒 |
| 建的是哪一版 | 主機上 `git pull` 下來的程式，**沒人檢查過** | **CI 全部通過**的那一版 |
| 舊版留著嗎 | 新的蓋掉舊的 | 每一版都用 commit 編號留在 GHCR，可以退回 |

餐廳比喻：以前每家分店（主機）都在自己的小廚房從頭做每一道菜。現在改成**中央廚房**（GitHub）做好、品管過（CI），裝箱冷凍（映像檔）送到倉庫（GHCR）；分店只要去倉庫領貨（`pull`）、加熱上菜（`up -d`）。

#### 名詞

| 名詞 | 白話 |
|---|---|
| registry（映像檔倉庫） | 放映像檔的地方。Docker Hub 是最有名的；**GHCR**（GitHub Container Registry）是 GitHub 的 |
| `ghcr.io/boris-lai/travel-backend:latest` | 拆開看：倉庫 `ghcr.io` ／ 帳號 `boris-lai`（**一定要小寫**）／ 映像檔名字 `travel-backend` ： 版本名字（tag）`latest` |
| tag | 映像檔的版本名字。我們每次推兩個：`latest`（最新版，主機平常拉這個）、commit 編號（每一版都留著） |
| push／pull | 把映像檔推上倉庫／從倉庫拉下來 |
| `needs` | 「等這些 job 都過了才開始」 |
| `permissions: packages: write` | 只給「建映像檔」這個 job 推映像檔的權限，其他 job 還是只能讀 |
| `GITHUB_TOKEN` | GitHub 每次執行自動給的通行證，跑完就失效，不用自己建密碼 |
| GitHub Secrets | 加密保存的設定。存了之後**看不到內容**，log 裡出現也會變成 `***` |
| 快取（`type=gha`） | 上次建過、沒改的步驟（例如裝套件）直接拿來用，下次快很多 |

#### 為什麼 PR 只建、不推

PR 的程式還沒被認可、還沒合併。推上去會蓋掉 `latest`，主機下次 `pull` 就會拿到還沒合併的程式。所以 PR 只確認「建得起來」，**只有 main 上的程式才推**。

#### 公開還是私人

| | 公開 | 私人 |
|---|---|---|
| 主機怎麼下載 | 直接 `pull`，不用登入 | 主機要先用一把 GitHub 權杖登入，權杖要存在主機上、會過期 |
| 誰看得到 | 任何人都能下載 | 只有你 |

我們選**公開**：repo 本來就是公開的，映像檔裡只有公開的程式，加上本來就公開的瀏覽器金鑰。**改成公開之後改不回來**，所以上面先確認過裡面沒有秘密。

### 2. 實作步驟

#### 步驟 15：把地圖金鑰放進 GitHub Secrets【瀏覽器】

前端的地圖金鑰是 **build 的時候**寫進程式裡的（第 10 課）。以前在主機上 build，金鑰從主機的 `.env` 來；現在改成在 GitHub 上 build，金鑰就要放在 GitHub。

1. repo 頁面 → 上面的 **Settings** → 左邊 **Secrets and variables** → **Actions**。
2. **New repository secret**。
3. **Name**：`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`（一個字都不能錯）。
4. **Secret**：金鑰的值。用 VS Code 打開 Mac 上**專案最外層**的 `.env`，複製 `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=` **等號後面**的那一串（不要連 `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=` 一起複製，前後不要有空白）。**不要貼給我。**
5. **Add secret**。

存好之後，清單裡只看得到名字、看不到值，這是正常的。

#### 步驟 16：`ci.yml` 改成「建好映像檔、推到 GHCR」【Mac】

打開 `.github/workflows/ci.yml`。

**① 第 2 行**（最上面的說明）換成：

```yaml
# 後端、前端兩個檢查同時跑；都過了才建映像檔，push 到 main 時再推到 GHCR（第 2、3 段）
```

**② 最下面的 `docker:` 整段**：從 `# ---------- 映像檔：兩個 Dockerfile 都建得起來` 那一行開始，一直到檔案結尾，**整段刪掉**，換成：

```yaml
  # ---------- 映像檔：建好兩個映像檔；push 到 main 時推到 GHCR（第 11 課第 3 段） ----------
  images:
    name: 映像檔（建好、推到 GHCR）
    runs-on: ubuntu-latest
    timeout-minutes: 15
    # 後端、前端的檢查都過了才建：沒過的程式不能變成映像檔、更不能推上去
    needs: [backend, frontend]
    # 這個 job 要推映像檔，多給「寫入 packages（GHCR）」的權限
    permissions:
      contents: read
      packages: write
    # 只有 main 上的程式才推（PR 只建、不推）
    env:
      PUSH: ${{ github.event_name != 'pull_request' && github.ref == 'refs/heads/main' }}

    steps:
      - uses: actions/checkout@v7

      # 前端 build 要地圖金鑰；GitHub Secrets 沒設的話，地圖會壞掉但 build 照樣成功，所以先擋下來
      - name: 確認地圖金鑰有設定
        if: env.PUSH == 'true'
        env:
          KEY: ${{ secrets.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY }}
        run: test -n "$KEY" || { echo "::error::GitHub Secrets 裡沒有 NEXT_PUBLIC_GOOGLE_MAPS_API_KEY"; exit 1; }

      # buildx：Docker 進階的建置工具，才能把建過的步驟存進 GitHub 的快取，下次比較快
      - uses: docker/setup-buildx-action@v4

      # 登入 GHCR：用 GitHub 每次自動給的通行證（GITHUB_TOKEN），不用自己建密碼
      - if: env.PUSH == 'true'
        uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      # 兩個名字（tag）：latest＝最新版（主機平常拉這個）；commit 編號＝每一版都留著，要退回上一版時用
      # GHCR 的名字要全部小寫，所以寫 boris-lai（不是 Boris-lai）
      - name: 後端映像檔
        uses: docker/build-push-action@v7
        with:
          context: ./backend
          push: ${{ env.PUSH == 'true' }}
          tags: |
            ghcr.io/boris-lai/travel-backend:latest
            ghcr.io/boris-lai/travel-backend:${{ github.sha }}
          cache-from: type=gha,scope=backend
          cache-to: type=gha,mode=max,scope=backend

      - name: 前端映像檔
        uses: docker/build-push-action@v7
        with:
          context: ./frontend
          push: ${{ env.PUSH == 'true' }}
          # 對應 Dockerfile 的 ARG（以前是主機的 .env 給的）
          build-args: |
            NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=${{ secrets.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY }}
            BACKEND_URL=http://backend:8000
          tags: |
            ghcr.io/boris-lai/travel-frontend:latest
            ghcr.io/boris-lai/travel-frontend:${{ github.sha }}
          cache-from: type=gha,scope=frontend
          cache-to: type=gha,mode=max,scope=frontend
```

（最前面是 2 個空格，跟上面的 `frontend:` 對齊。）

**③ 檢查寫法**（第 2 段我用的檢查工具，你也可以用；沒有任何輸出就是對的）：

```bash
cd ~/Desktop/travel-scheduler
uvx --from actionlint-py actionlint .github/workflows/ci.yml
```

**④ commit、push**：

```bash
git add .github
git commit -m "第 11 課第 3 段：映像檔推到 GHCR"
git push
```

#### 步驟 17：看 Actions，找到推上去的映像檔【瀏覽器】

1. **Actions** 分頁 → 最上面那一筆。
2. 這次的順序：後端、前端**先跑**；兩個都 ✅ 之後，**映像檔（建好、推到 GHCR）**才開始。
3. 點映像檔那個 job，看步驟：

| 步驟 | 應該看到 |
|---|---|
| 確認地圖金鑰有設定 | ✅（❌ 的話是步驟 15 的名字打錯或沒存） |
| Run docker/login-action | `Login Succeeded!` |
| 後端映像檔、前端映像檔 | ✅。第一次沒有快取，大概 2～3 分鐘 |

4. 回到 repo 首頁，右邊欄多一個 **Packages**，裡面有 `travel-backend`、`travel-frontend`。點進去，看得到 `latest` 和一串很長的 commit 編號（兩個 tag）。

#### 步驟 18：兩個映像檔都改成公開【瀏覽器】

`travel-backend`、`travel-frontend` **各做一次**：

1. 點進映像檔的頁面 → 右邊的 **Package settings**。
2. 拉到最下面 **Danger Zone** → **Change visibility**。
3. 選 **Public** → 輸入映像檔的名字（例如 `travel-backend`）→ 按確認的按鈕。

做完，映像檔頁面上不會再出現 **Private** 的標籤。

> 公開之後**改不回私人**。裡面沒有秘密（上面「查到的、測過的」確認過）。

#### 步驟 19：主機改成下載映像檔：改 `docker-compose.prod.yml`【Mac】

打開 `docker-compose.prod.yml`，改 4 個地方：

**① 最上面的第 2 行**

```yaml
# 開：docker compose -f docker-compose.prod.yml up -d --build
```

換成兩行：

```yaml
# 後端、前端的映像檔由 GitHub Actions 建好、放在 GHCR，主機只下載、不自己建（第 11 課第 3 段）
# 開／更新：docker compose -f docker-compose.prod.yml pull，再 docker compose -f docker-compose.prod.yml up -d
```

**② `migrate:` 底下**

```yaml
    build: ./backend
    image: travel-backend
```

換成：

```yaml
    # IMAGE_TAG 沒設定就用 latest（最新版）；要退回某一版時，設成那一版的 commit 編號
    image: ghcr.io/boris-lai/travel-backend:${IMAGE_TAG:-latest}
```

**③ `backend:`、`worker:` 底下**：一樣的兩行（`build: ./backend`、`image: travel-backend`），各換成一行：

```yaml
    image: ghcr.io/boris-lai/travel-backend:${IMAGE_TAG:-latest}
```

**④ `frontend:` 底下**：從 `build:` 開始的 6 行（`build:`、`context:`、註解、`args:`、兩行參數），加上 `image: travel-frontend`，**一共 7 行**，換成：

```yaml
    # 地圖金鑰在 GitHub 上建的時候就寫進去了（GitHub Secrets），主機的 .env 不用再給
    image: ghcr.io/boris-lai/travel-frontend:${IMAGE_TAG:-latest}
```

改完檢查（Mac 上有 `.env`、`backend/.env.prod`，這行跑得起來）：

```bash
cd ~/Desktop/travel-scheduler
docker compose -f docker-compose.prod.yml config --images
grep -c "build" docker-compose.prod.yml
```

| 指令 | 應該看到 |
|---|---|
| `config --images` | 7 行：`postgres:17-alpine`、`redis:7-alpine`、`ghcr.io/boris-lai/travel-backend:latest` × 3、`ghcr.io/boris-lai/travel-frontend:latest`、`nginx:1.30.6-alpine` |
| `grep -c "build"` | `0`（檔案裡已經沒有 `build`，主機不會再自己建） |

```bash
git add docker-compose.prod.yml
git commit -m "正式環境改用 GHCR 的映像檔"
git push
```

這次 push 也會跑 CI，再推一次映像檔。**等 Actions 三個都 ✅ 再做下一步。**

#### 步驟 20：主機換成下載的映像檔【主機】

```bash
ssh travel
cd ~/travel-scheduler
git fetch
git reset --hard origin/main
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps --format "table {{.Service}}\t{{.Image}}\t{{.Status}}"
curl -s https://travel-scheduler.dev/api/health
```

> **這一次用 `git fetch` ＋ `git reset --hard origin/main`，不用 `git pull`**：2026-12-08 改寫過一次 GitHub 上的歷史（把第 9 課兩個舊 commit 裡的 `Co-Authored-By` 那一行拿掉），commit 編號全部換了，主機上的歷史對不上，`git pull` 會失敗。`reset --hard` 是「直接變成跟 GitHub 一模一樣」：只動 git 管的檔案，`.env`、`backend/.env.prod` 這些不在 git 裡的不受影響（主機上沒有改過的檔案，事先查過）。以後照常 `git pull`。

| 指令 | 應該看到 |
|---|---|
| `git reset --hard origin/main` | `HEAD is now at …`，後面是最新的 commit 訊息 |
| `pull` | `backend`、`frontend` 那幾個在下載（`Pulled`）。**沒有要你登入**，代表步驟 18 的公開成功了 |
| `up -d` | `migrate`、`backend`、`worker`、`frontend` 被換掉（`Recreated`、`Started`） |
| （可能也會看到）`db` 被換掉 | `pull` 也會檢查 `postgres:17-alpine`、`redis:7-alpine` 有沒有新版。這兩個名字只寫到大版本，官方出了小版本（例如 17.11 → 17.12）就會下載、重開。小版本更新資料不會動（2026-12-09 實際遇到：17.12，資料都在）。第 4 段會把版本寫死 |
| `ps` | `backend`、`worker`、`frontend` 的映像檔是 `ghcr.io/boris-lai/…:latest`，狀態 `Up` |
| `curl` | `{"status":"ok"}` |

再用瀏覽器打開網站：搜尋、打開一個行程，**地圖有出來**（代表 GitHub Secrets 的金鑰有寫進去）。

**萬一網站壞了**，先退回主機自己建的舊映像檔（它們還在主機上），再把狀況貼給我：

```bash
git checkout ORIG_HEAD -- docker-compose.prod.yml
docker compose -f docker-compose.prod.yml up -d
```

`ORIG_HEAD` 是 `git reset`（或 `git pull`）之前的那一版。修好之後，用 `git checkout HEAD -- docker-compose.prod.yml` 換回新的。

#### 步驟 21：清掉用不到的東西【主機】

**確定網站正常之後**再做（做完就沒辦法用步驟 20 的方法退回了）：

```bash
docker image rm travel-backend travel-frontend
docker builder prune -f
docker image prune -f
docker system df
```

| 指令 | 做什麼 |
|---|---|
| `docker image rm travel-backend travel-frontend` | 刪掉以前主機自己建的映像檔（已經沒有容器在用） |
| `docker builder prune -f` | 刪掉以前建映像檔留下的快取（大約 1.8 GB） |
| `docker image prune -f` | 刪掉沒有名字的舊映像檔 |
| `docker system df` | 看看現在用了多少 |

#### 步驟 22：以後怎麼更新網站（取代第 10 課步驟 48）

【Mac】改程式 → commit → push → **等 Actions 全部 ✅**。然後【主機】：

```bash
cd ~/travel-scheduler
git pull
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
docker image prune -f
```

| 指令 | 做什麼 |
|---|---|
| `git pull` | 拿最新的 `docker-compose.prod.yml`、`nginx` 設定、備份腳本（程式本身已經在映像檔裡了） |
| `pull` | 下載最新的映像檔（`latest`） |
| `up -d` | 有換映像檔的容器換成新的；`migrate` 也會再跑，有新的資料庫遷移就會套用 |
| `docker image prune -f` | 刪掉換下來的舊映像檔 |

- 一定要**等 Actions 跑完**：還沒推上去就 `pull`，拿到的還是舊版。
- 主機 `.env` 裡的 `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` 已經用不到了（金鑰在 GitHub Secrets），留著也沒關係。要換地圖金鑰：改 GitHub Secrets，再到 Actions 重跑一次，主機 `pull`、`up -d`。
- 第 4 段會把這幾行自動化。

#### 步驟 23：回報給我

1. 步驟 17：映像檔那個 job 是不是 ✅、Packages 裡有沒有兩個映像檔。
2. 步驟 18：兩個都改成公開了嗎。
3. 步驟 20：`ps` 和 `curl` 的結果；地圖有沒有出來。
4. 步驟 21：`docker system df` 的結果。

### 3. 這一段結束後

```
Mac：改程式 → push
   │
   ▼
GitHub Actions
   ├── 後端（ruff、pytest）  ┐ 同時跑
   ├── 前端（eslint、build） ┘
   │        │ 兩個都 ✅
   │        ▼
   └── 映像檔：建好兩個映像檔
            │ 只有 main 才推（PR 只建）
            ▼
GHCR（ghcr.io/boris-lai/…，公開）
   ├── travel-backend:latest、:<commit 編號>
   └── travel-frontend:latest、:<commit 編號>
            │
            ▼  主機：git pull → pull → up -d（目前手動，第 4 段自動）
Lightsail 主機：不再自己建映像檔
```

### 4. 跟原專案對照

| 項目 | 原專案（`deploy.yml`） | 我們 |
|---|---|---|
| 什麼時候建、推 | 跟 CI **分開**的另一份檔案：push 到 main 就建、推、部署，**不等測試** | 同一份 `ci.yml`，用 `needs` 等測試都過了才建；PR 只建、不推 |
| action 的版本 | checkout v4、setup-buildx v3、login v3、build-push v5，加 `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24` | 新版（v7、v4、v4、v7），本來就用 Node 24 |
| 帳號名字轉小寫 | 多一個步驟，把 `github.repository_owner` 轉小寫 | 直接寫 `boris-lai` |
| `platforms: linux/amd64` | 有寫 | 不用寫：GitHub 的機器和主機都是 amd64 |
| tag | `latest` ＋ commit 編號 | 一樣 |
| 快取 | `type=gha` | 一樣 |
| 地圖金鑰 | GitHub Secrets → `build-args` | 一樣，另外多一步「沒設定就直接失敗」 |
| 主機上有什麼 | 只有 compose 檔和 `.env`（用 scp 傳過去） | 整個 repo（`git pull` 拿 compose、nginx 設定、備份腳本） |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 「確認地圖金鑰有設定」❌：`GitHub Secrets 裡沒有 NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | 步驟 15 沒存，或名字打錯 | 照步驟 15 再設一次，Actions 頁面按 **Re-run all jobs**（程式沒變，這時候 Re-run 是對的） |
| 推映像檔時 `denied: permission_denied: write_package` 或 `installation not allowed` | job 少了 `permissions: packages: write` | 對照步驟 16 ② |
| `repository name must be lowercase` | 名字寫成 `Boris-lai` | GHCR 的名字全部小寫：`boris-lai` |
| 主機 `git pull` 說 `divergent branches` 或 `fatal: Need to specify how to reconcile` | GitHub 上的歷史被改寫過（2026-12-08 那一次），主機的歷史對不上 | 主機上沒改過檔案的話：`git fetch`、`git reset --hard origin/main` |
| 主機 `pull` 說 `unauthorized` 或 `denied` | 映像檔還是私人的 | 步驟 18 |
| 主機 `up -d` 說 `pull access denied for travel-backend` | 主機上的 compose 還是舊的（沒 `git pull`） | 先 `git pull` |
| 主機 `pull` 完，網站還是舊的 | Actions 還沒跑完、映像檔還沒推上去；或推的是 PR（PR 不推） | 等 Actions 全部 ✅，再 `pull`、`up -d` |
| 網站的地圖不見了 | GitHub Secrets 裡的金鑰值錯了（多複製了空白、或複製到別的金鑰） | 改 GitHub Secrets → Actions 重跑 → 主機 `pull`、`up -d` |
| 改了主機 `.env` 的地圖金鑰，沒有效 | 金鑰現在是在 GitHub 上 build 時寫進去的 | 改 GitHub Secrets（上一列） |

### 📌 這一段的 3 個重點

1. **中央廚房做好，分店只加熱**：GitHub（16 GB）建映像檔、推到 GHCR；主機（2 GB）只 `pull`、`up -d`。
2. **測試過了才建，main 才推**：`needs` 等測試；PR 只建不推；每次推 `latest` 和 commit 編號兩個 tag。
3. **前端金鑰在 build 時寫進去**，所以放 GitHub Secrets；映像檔公開之前，先確認裡面沒有秘密（公開改不回來）。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 映像檔的 job 為什麼要 `needs: [backend, frontend]`？不加會怎樣？
2. 為什麼 PR 只建、不推？
3. 為什麼除了 `latest`，還要多推一個 commit 編號的 tag？
4. 主機 `.env` 裡還有 `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`，改它有用嗎？為什麼？

<details>
<summary>點開看解答</summary>

1. 不加的話，映像檔的 job 會跟測試同時跑：測試還沒跑完（甚至失敗了），映像檔就已經推上去、蓋掉 `latest`，主機下次 `pull` 就會拿到壞掉的程式。加了 `needs`，測試沒過就不建、不推。
2. PR 的程式還沒合併、還沒被認可。推上去會蓋掉 `latest`，主機下次 `pull` 就會拿到這個還沒合併的版本。
3. `latest` 每次都會被新的蓋掉，只留得住最新的一版。用 commit 編號當 tag，每一版都留在 GHCR：新版有問題時，主機可以指定某一個 commit 編號（`IMAGE_TAG`）退回上一版。
4. 沒有用。這把金鑰是前端 `npm run build` 的時候寫進程式裡的，現在 build 是在 GitHub 上做，用的是 GitHub Secrets 裡的值。主機只下載建好的映像檔，不會再讀 `.env` 裡的這一行。

</details>

### 7. 你的實作紀錄（第 3 段）

| 日期 | 步驟 | 結果 |
|---|---|---|
| 2026-12-08 | 15～18 | GitHub Secrets 設好；CI 三個都 ✅（映像檔 2 分 24 秒，等後端、前端過了才開始）；兩個映像檔改成公開，**沒登入**也讀得到（回 200） |
| 2026-12-08 | — | 改寫歷史：第 9 課兩個 commit 裡的 `Co-Authored-By` 拿掉，程式、作者、日期完全沒變，強制 push。之後那次 CI 的映像檔只花 37 秒（有快取） |
| 2026-12-09 | 19 | `docker-compose.prod.yml` 改用 GHCR 的映像檔，CI ✅ |
| 2026-12-09 | 20 | 第一次的指令沒有在主機上執行到（主機的 git 紀錄裡沒有 `reset`），一行一行重做 → 主機到 `e4b2e79`，`backend`、`worker`、`frontend`、`migrate` 都換成 `ghcr.io/boris-lai/…`，`/api/health` ok。新的前端映像檔裡的地圖金鑰跟以前是同一把（只比對雜湊值）。`db` 也被重開：`pull` 順便抓到 `postgres:17-alpine` 的新小版本 17.12，資料都在（景點 121 個、帳號 1 個） |
| 2026-12-09 | 21 | 舊映像檔、建置快取清掉：Build Cache 1.8 GB → 0，硬碟用量 7.9 GB → 6.7 GB |

---

## 第 4 段：CD（push 到 main 就自動部署）

> 2026-12-09 決定：GitHub 用 **SSH** 進主機（22 開給所有 IP，只能用金鑰），另外做一把**只能執行部署腳本**的金鑰（選項 A）。另外考慮過 Tailscale（私人網路，22 繼續鎖著）、主機自己定時檢查。

### 開始前查到的、測過的（2026-12-09）

| 項目 | 結果 |
|---|---|
| 主機的 SSH | 只能用金鑰：密碼登入、鍵盤輸入密碼的登入都關著；自動安全更新開著；OpenSSH 9.6p1 |
| 模擬主機 | 開一台跟主機**一樣**的 Ubuntu 24.04＋OpenSSH 9.6p1，`docker`、`curl` 換成假的（只記下被叫了什麼），用一把測試金鑰跑 14 種情況 |
| 部署專用的金鑰能做什麼 | **只能**叫 `deploy.sh` 部署 main 上的某個 commit。`ls /`、`rm -rf ~`、`<編號>; touch …`（想偷塞指令）、直接登入、開通道（port forwarding）**全部被擋** |
| 不是 main 上的 commit | 拒絕部署 |
| 部署時 git 把腳本自己換掉 | 沒事（腳本最下面的寫法） |
| 兩個部署同時來 | 第二個排隊，等第一個做完 |
| 新版的健康檢查沒過 | 自動退回上一次成功的版本，GitHub Actions 仍然顯示失敗（會寄信） |
| **資料庫遷移失敗** | 一開始的寫法（直接 `up -d`）：用真的 Docker 測，compose **已經先把舊的後端停掉**才發現遷移失敗，網站會斷到退回為止。改成「**先單獨跑遷移，成功了才換容器**」：遷移失敗時舊容器完全沒被動到 |
| 只改映像檔的名字（`17-alpine` → `17.12-alpine`，內容一樣） | 容器還是會重開一次（實測）。所以這一段第一次部署時，`db`、`redis` 會重開一次，幾秒鐘 |
| 寫死的版本 | `postgres:17.12-alpine`、`redis:7.4.12-alpine`：跟主機現在跑的映像檔內容編號一模一樣 |
| GitHub 的部署步驟 | 從一台乾淨的 Ubuntu（跟 GitHub 的機器一樣）照 `ci.yml` **一字不改**跑：成功；主機指紋給錯（模擬冒牌主機）→ 拒絕連線 |
| 寫法檢查 | `deploy.sh`：shellcheck；`ci.yml`：actionlint；`docker-compose.prod.yml`：`docker compose config`。都沒有問題 |
| **沒辦法先測的** | 真的主機、你的 GitHub 部署環境和 Secrets、Lightsail 防火牆：所以步驟 25、26 先在主機上**手動**跑通，最後才交給 GitHub |

資料來源：[OpenSSH：authorized_keys 的寫法（`restrict`、`command=`）](https://man.openbsd.org/sshd.8#AUTHORIZED_KEYS_FILE_FORMAT)、[GitHub：部署環境](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)、[GitHub：concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)、[GitHub：手動執行 workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)、[Docker：compose run](https://docs.docker.com/reference/cli/docker/compose/run/)

### 1. 學到的觀念

#### CD 是什麼

**CD**（Continuous Deployment，持續部署）：品管通過，就**自動上菜**。

| | 第 3 段做完 | 第 4 段做完 |
|---|---|---|
| 你要做的 | push → 等 Actions → `ssh` 進主機 → 打 4 行指令（步驟 22：`git pull`、`docker compose -f docker-compose.prod.yml pull`、`docker compose -f docker-compose.prod.yml up -d`、`docker image prune -f`） | **push**，然後去喝杯水 |
| 部署的是哪一版 | `latest`（不一定是剛剛測過的那一版） | **剛剛測過的那個 commit**（用 commit 編號指定） |
| 部署完有沒有檢查 | 你自己 `curl` | 腳本自動檢查 `/api/health` |
| 壞了怎麼辦 | 你自己想辦法 | 自動退回上一次成功的版本，寄信通知你 |

#### 只准做一件事的鑰匙

GitHub 要進主機，就要給它一把 SSH 金鑰。如果給的是你自己那把，金鑰外洩的話，別人就能登入主機做任何事。

所以另外做一把**部署專用的金鑰**，在主機的 `~/.ssh/authorized_keys` 裡這樣寫：

```
restrict,command="/home/ubuntu/travel-scheduler/scripts/deploy.sh" ssh-ed25519 AAAA…（公鑰） github-actions-deploy
```

| 這一行的部分 | 白話 |
|---|---|
| `command="…/deploy.sh"` | 用這把金鑰連進來，**不管對方想做什麼，一律只執行 `deploy.sh`**。對方傳的字會放在 `SSH_ORIGINAL_COMMAND` 這個變數裡，交給腳本自己判斷 |
| `restrict` | 關掉其他額外功能：開通道（port forwarding）、轉送、終端機…… |
| 後面 | 一般的公鑰 |

`deploy.sh` 只接受「40 個字的 commit 編號」，而且一定要是 main 上的 commit。所以就算這把金鑰外洩，別人最多只能叫主機「部署 main 上已經有的某一版」，不能登入、不能看檔案、不能跑別的指令（測過）。

比喻：給外送員一把鑰匙，但這把鑰匙**只能打開門口的收貨箱**，進不了屋子。

| | 你自己的金鑰（`travel-lightsail`） | 部署專用的金鑰（`travel-deploy`） |
|---|---|---|
| 誰在用 | 你 | GitHub Actions |
| 能做什麼 | 登入、做任何事 | 只能執行 `deploy.sh` |
| 放在哪 | 你的 Mac | GitHub 的部署環境（production）的 Secrets |

#### 主機指紋（known_hosts）：確認連到的不是冒牌主機

第一次 `ssh` 進主機時，Mac 問過「這是主機的指紋，要相信它嗎？」，你回答 yes，Mac 就把指紋記在 `~/.ssh/known_hosts`。之後每次連線都會比對，不一樣就拒絕連線。

GitHub 的機器每次都是全新的，沒有這份記錄，所以我們把 Mac 記住的那幾行也放進 Secrets（`DEPLOY_KNOWN_HOSTS`）。萬一有人冒充我們的主機，指紋對不上，GitHub 就不會把部署指令送過去（測過）。

#### 部署環境 production

GitHub 的「部署環境」（environment）可以想成一個保險箱：

- 部署用的 3 個 Secrets 放在這裡，**只有 main 分支的工作**拿得到（PR、其他分支拿不到）。
- 每次部署都會留下紀錄，repo 首頁右邊會多一個 **Deployments**，點進去看得到每一次部署了哪個 commit。

#### `deploy.sh` 做了什麼

```
收到 commit 編號
  │ 不是 40 個字 → 拒絕（用法錯誤）
  │ 不在 main 上 → 拒絕
  ▼
排隊（同一時間只准一個部署）
  ▼
設定檔切到那一版（git reset）→ 下載那一版的映像檔
  ▼
先單獨跑資料庫遷移 ──失敗──┐
  ▼ 成功                    │
換上新容器、nginx 重新讀設定 │
  ▼                         │
檢查 /api/health（最多等 60 秒）
  ├─ 活著 → 記下「這一版成功了」→ 清掉 7 天前的舊映像檔 → ✅
  └─ 沒活著 ────────────────┴→ 退回「上一次成功的版本」→ ❌（Actions 變紅、寄信）
```

- **為什麼先跑遷移**：直接 `up -d` 的話，compose 會先把舊的後端停掉，才發現遷移失敗，網站就斷了（實測）。先單獨跑，失敗時舊的容器都還在跑。
- **為什麼退回「上一次成功的版本」，不是「上一個 commit」**：上一個 commit 可能只改了講義，那一次 CI 沒跑，GHCR 上就沒有那一版的映像檔。只有「部署成功過」的版本，一定有映像檔。
- **退回的限制**：如果新版已經改了資料庫的結構（遷移成功、之後才壞），退回的舊程式要面對新的資料表。我們的遷移都是「加東西」，舊程式通常還能跑；真的不行就要手動處理。

#### 版本寫死

第 3 段看到：`postgres:17-alpine` 只寫到大版本，官方出了小版本，`pull` 就會換掉、重開資料庫。部署應該只換**我們想換的東西**，所以寫死到小版本（跟 `nginx:1.30.6-alpine` 一樣），要升級時自己改、自己部署。

#### 22 對外開，安全嗎

| 風險 | 我們的保護 |
|---|---|
| 有人一直猜密碼 | 密碼登入關著，沒有密碼可以猜。機器人會一直來試，但進不來 |
| 你的金鑰外洩 | 一直都是這個風險（跟 22 開不開無關）：保管好 Mac 上的金鑰 |
| 部署金鑰外洩 | 只能部署 main 上的版本（`command=` ＋ 腳本檢查） |
| OpenSSH 出新漏洞 | 主機的自動安全更新開著 |

比第 10 課的「只准你家的 IP」少一層保護，換來 GitHub 能自動部署。順便解決一個問題：你家的 IP 換了（家用網路常常會換），以前會連不進主機。

### 2. 實作步驟

#### 步驟 24：部署腳本、寫死版本【Mac】

**① 新增 `scripts/deploy.sh`**（專案最外層的 `scripts` 資料夾，跟 `backup-db.sh` 放一起）：

```bash
#!/usr/bin/env bash
# 自動部署（第 11 課第 4 段）
#
# 誰會執行它：
#   - GitHub Actions：用「部署專用的金鑰」SSH 進來。主機只准這把金鑰執行這個腳本
#     （~/.ssh/authorized_keys 那一行開頭的 command=），傳過來的只有「要部署哪個 commit」
#   - 手動：./scripts/deploy.sh <40 個字的 commit 編號>
#
# 做的事：
#   1. 檢查要部署的版本：一定要是 main 上的 commit
#   2. 設定檔（compose、nginx）切到那一版；映像檔也用那一版（GHCR 上用 commit 編號當 tag）
#   3. 先跑資料庫遷移，成功了才換上新容器，nginx 重新讀設定
#   4. 檢查網站有沒有活著；沒活著 → 自動退回上一次成功的版本
set -euo pipefail

REPO="$HOME/travel-scheduler"
LAST_GOOD="$HOME/.deployed-sha"   # 上一次部署成功的版本
LOG="$HOME/logs/deploy.log"
HEALTH_URL="https://travel-scheduler.dev/api/health"
COMPOSE=(docker compose -f docker-compose.prod.yml)

log() { echo "[$(date '+%F %T')] $*"; }

# 換成某一版：設定檔、映像檔都用那一版
# （用 && 串起來：任何一步失敗，後面就不做，整個算失敗）
switch_to() {
  local sha=$1
  git reset --quiet --hard "$sha" &&
    IMAGE_TAG=$sha "${COMPOSE[@]}" pull --quiet migrate backend worker frontend &&
    # 先單獨跑資料庫遷移：失敗的話，舊的容器還沒被換掉，網站不會斷
    IMAGE_TAG=$sha "${COMPOSE[@]}" run --rm -T migrate &&
    IMAGE_TAG=$sha "${COMPOSE[@]}" up -d &&
    "${COMPOSE[@]}" exec -T nginx nginx -t -q &&
    "${COMPOSE[@]}" exec -T nginx nginx -s reload
}

# 網站有沒有活著：直接問這台主機的 nginx（不經過 DNS），最多等 60 秒
healthy() {
  for _ in $(seq 1 30); do
    if curl -fsS --max-time 5 --resolve travel-scheduler.dev:443:127.0.0.1 "$HEALTH_URL" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

main() {
  # SSH 進來時，GitHub 傳的字放在 SSH_ORIGINAL_COMMAND；手動跑時是第一個參數
  local sha="${SSH_ORIGINAL_COMMAND:-${1:-}}"

  # 只接受 40 個字的 commit 編號，其他任何東西（例如想執行別的指令）一律拒絕
  if [[ ! "$sha" =~ ^[0-9a-f]{40}$ ]]; then
    echo "用法：deploy.sh <40 個字的 commit 編號>" >&2
    exit 2
  fi

  # 輸出同時寫進 log 檔（GitHub Actions 上也看得到）
  mkdir -p "$(dirname "$LOG")"
  exec > >(tee -a "$LOG") 2>&1

  # 同一時間只准一個部署：別的部署在跑，就最多等 10 分鐘
  exec 9>"$HOME/.deploy.lock"
  flock -w 600 9

  cd "$REPO"
  git fetch --quiet origin main
  if ! git merge-base --is-ancestor "$sha" origin/main; then
    log "❌ $sha 不是 main 上的 commit，不部署"
    exit 4
  fi

  local prev=""
  if [[ -f "$LAST_GOOD" ]]; then
    prev=$(<"$LAST_GOOD")
  fi

  log "🚀 部署 $sha（上一次成功：${prev:-沒有紀錄}）"
  if switch_to "$sha" && healthy; then
    echo "$sha" >"$LAST_GOOD"
    # 刪掉 7 天前建的、沒在用的映像檔（要退回更舊的版本時，會再從 GHCR 下載）
    docker image prune -af --filter "until=168h" >/dev/null
    log "✅ 部署成功"
    return 0
  fi

  log "❌ 新版本沒有通過檢查，最後幾行 log："
  "${COMPOSE[@]}" logs --tail 20 backend frontend || true

  if [[ -n "$prev" && "$prev" != "$sha" ]]; then
    log "↩️ 退回上一次成功的版本 $prev"
    if switch_to "$prev" && healthy; then
      log "↩️ 已退回，網站正常"
    else
      log "‼️ 退回也失敗了，要手動處理"
    fi
  fi
  exit 1
}

# 整個檔案讀完才開始跑：部署時 git 會換掉這個檔案本身，這樣寫才不會跑到一半讀到新的內容
main "$@"
exit
```

**② 給它執行權限**（git 會記住）：

```bash
cd ~/Desktop/travel-scheduler
chmod +x scripts/deploy.sh
```

**`deploy.sh` 白話逐段解說**（看不懂的話先看這裡）

每一段標了要懂到什麼程度：🎯 要能講出來（面試會問）／👀 看得懂大概就好／📖 不用記，查得到就好。

比喻：主機是一家分店，`deploy.sh` 是分店的「換菜單 SOP」。GitHub 是送新菜單來的人，他只能把「要換成哪一版」的單子投進門口的收貨箱，其他事都由分店照 SOP 自己做。

**① 開頭**　📖

```bash
#!/usr/bin/env bash
set -euo pipefail
```

| 寫法 | 白話 |
|---|---|
| `#!/usr/bin/env bash` | 「這個檔案用 bash 執行」，所以可以直接打 `./scripts/deploy.sh` |
| `set -e` | 任何一行出錯就**馬上停**，不要硬做下去 |
| `set -u` | 用到沒設定過的變數就停（通常是打錯字） |
| `set -o pipefail` | `A \| B` 這種串起來的指令，A 出錯也算出錯 |

`backup-db.sh` 開頭也是這一行，大部分 bash 腳本都會這樣開頭。

**② 設定值**　👀

```bash
REPO="$HOME/travel-scheduler"
LAST_GOOD="$HOME/.deployed-sha"   # 上一次部署成功的版本
LOG="$HOME/logs/deploy.log"
HEALTH_URL="https://travel-scheduler.dev/api/health"
COMPOSE=(docker compose -f docker-compose.prod.yml)
```

會用到好幾次的東西先取個名字：專案在哪、「上一次成功的版本」記在哪個檔案、紀錄寫到哪、健康檢查的網址。`COMPOSE` 是一串指令，後面寫 `"${COMPOSE[@]}" up -d`，就等於 `docker compose -f docker-compose.prod.yml up -d`，不用每次打那麼長。

**③ `log`**　👀

```bash
log() { echo "[$(date '+%F %T')] $*"; }
```

印一行字，前面加上時間，例如 `[2026-12-10 14:03:21] ✅ 部署成功`。

**④ `switch_to`：換成某一版**　🎯（順序和「為什麼先遷移」要能講）

```bash
switch_to() {
  local sha=$1
  git reset --quiet --hard "$sha" &&
    IMAGE_TAG=$sha "${COMPOSE[@]}" pull --quiet migrate backend worker frontend &&
    IMAGE_TAG=$sha "${COMPOSE[@]}" run --rm -T migrate &&
    IMAGE_TAG=$sha "${COMPOSE[@]}" up -d &&
    "${COMPOSE[@]}" exec -T nginx nginx -t -q &&
    "${COMPOSE[@]}" exec -T nginx nginx -s reload
}
```

| 這一行 | 白話（換菜單 SOP） |
|---|---|
| `git reset --hard "$sha"` | 設定檔（compose、nginx）換成那一版：把**菜單**換成新的 |
| `IMAGE_TAG=$sha … pull …` | 下載那一版的映像檔：把那一版的**便當**領回來。`IMAGE_TAG` 填進 compose 的 `${IMAGE_TAG:-latest}` |
| `run --rm -T migrate` | **先單獨跑資料庫遷移**：先試做新的醬汁。失敗了，舊的菜還在賣，客人不受影響 |
| `up -d` | 換上新容器：新菜正式上桌 |
| `nginx -t`、`nginx -s reload` | 前門（nginx）先檢查新的設定有沒有寫錯，再重新讀（不用重開，客人不會斷線） |
| 每行最後的 `&&` | 「上一步成功才做下一步」：任何一步失敗，後面都不做，整個 `switch_to` 算失敗 |

**⑤ `healthy`：檢查網站有沒有活著**　🎯（「部署完會檢查」要能講）

```bash
healthy() {
  for _ in $(seq 1 30); do
    if curl -fsS --max-time 5 --resolve travel-scheduler.dev:443:127.0.0.1 "$HEALTH_URL" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}
```

最多試 30 次，每次隔 2 秒（共 60 秒）：打 `/api/health`，有回應就算活著（`return 0`）；60 秒都沒回應就算死了（`return 1`）。新容器剛開起來需要幾秒，所以不是只試一次。

`--resolve travel-scheduler.dev:443:127.0.0.1` 的意思是「網址照寫，但直接連**這台主機自己**」。這樣檢查的是這台主機上的 nginx → 前端 → 後端 → 資料庫整條路，不會跑去外面繞一圈。📖

**⑥ 收到的單子對不對**　🎯（安全的關鍵）

```bash
  local sha="${SSH_ORIGINAL_COMMAND:-${1:-}}"
  if [[ ! "$sha" =~ ^[0-9a-f]{40}$ ]]; then
    echo "用法：deploy.sh <40 個字的 commit 編號>" >&2
    exit 2
  fi
```

- 第一行：GitHub 透過 SSH 傳來的字，放在 `SSH_ORIGINAL_COMMAND`；手動執行時，是你打在後面的那個參數。哪個有就用哪個。📖
- `if` 那段：**只接受「剛好 40 個 0～9、a～f 的字」**（commit 編號的樣子）。`ls /`、`rm -rf ~`、或在編號後面偷塞 `; 其他指令`，全部不合格，直接結束（測過）。比喻：收貨箱只收「菜單編號」，塞別的東西進去一律退回。

**⑦ 紀錄、排隊**　📖

```bash
  mkdir -p "$(dirname "$LOG")"
  exec > >(tee -a "$LOG") 2>&1

  exec 9>"$HOME/.deploy.lock"
  flock -w 600 9
```

- 前兩行：之後印出來的每一行，**同時**寫進 `~/logs/deploy.log`（所以 GitHub Actions 和主機上都看得到）。
- 後兩行：拿一張「號碼牌」（鎖）。同一時間只准一個部署在做；別人拿著的話，最多等 10 分鐘。比喻：廚房只有一個爐子，排隊用。

**⑧ 只部署 main 上的版本**　🎯

```bash
  cd "$REPO"
  git fetch --quiet origin main
  if ! git merge-base --is-ancestor "$sha" origin/main; then
    log "❌ $sha 不是 main 上的 commit，不部署"
    exit 4
  fi
```

先跟 GitHub 確認 main 現在有哪些 commit，再檢查這個編號**是不是 main 上的**。別的分支、PR 裡還沒合併的版本，一律不部署。比喻：只做**總部核准過**的菜單。

**⑨ 部署，成功的話**　🎯

```bash
  local prev=""
  if [[ -f "$LAST_GOOD" ]]; then
    prev=$(<"$LAST_GOOD")
  fi

  log "🚀 部署 $sha（上一次成功：${prev:-沒有紀錄}）"
  if switch_to "$sha" && healthy; then
    echo "$sha" >"$LAST_GOOD"
    docker image prune -af --filter "until=168h" >/dev/null
    log "✅ 部署成功"
    return 0
  fi
```

1. 先讀出「上一次成功的版本」（`~/.deployed-sha`），等一下萬一要退回會用到。
2. `switch_to` 換版本，**而且** `healthy` 檢查通過，才算成功。
3. 成功：把這一版記成「上一次成功的版本」，清掉 7 天前建的、沒在用的舊映像檔（硬碟才不會越用越滿），印 ✅。

**⑩ 失敗的話：自動退回**　🎯

```bash
  log "❌ 新版本沒有通過檢查，最後幾行 log："
  "${COMPOSE[@]}" logs --tail 20 backend frontend || true

  if [[ -n "$prev" && "$prev" != "$sha" ]]; then
    log "↩️ 退回上一次成功的版本 $prev"
    if switch_to "$prev" && healthy; then
      log "↩️ 已退回，網站正常"
    else
      log "‼️ 退回也失敗了，要手動處理"
    fi
  fi
  exit 1
```

1. 印出後端、前端最後 20 行紀錄，方便找原因（`|| true`：就算印不出來也不要停）。
2. 有「上一次成功的版本」、而且不是同一版，就換回那一版，再檢查一次。比喻：新菜不行，馬上換回上一道確定沒問題的菜。
3. 最後 `exit 1`：**不管有沒有退回成功，這次部署都算失敗**，GitHub Actions 變紅、寄信給你，你才會知道要去看。

**⑪ 最後兩行**　📖

```bash
main "$@"
exit
```

上面那些都只是「定義」，到這裡才真的開始做。這樣寫是因為部署時 `git reset` 會把 `deploy.sh` 這個檔案**換成新版**；bash 是一邊讀一邊執行的，萬一做到一半讀到新的內容就亂了。把所有事包在 `main` 裡、最後才呼叫，bash 會先把整個檔案讀完再開始。比喻：先把整份 SOP 看完再動手，因為做到一半，牆上的 SOP 會被換成新的。

**③ `docker-compose.prod.yml` 改 3 個地方**

最上面 `# 開／更新：…` 那一行，換成兩行：

```yaml
# 更新：push 到 main，GitHub Actions 會自動執行 scripts/deploy.sh（第 11 課第 4 段）
# 手動部署某一版：./scripts/deploy.sh <commit 編號>
```

`db:` 底下：

```yaml
    image: postgres:17-alpine
```

換成：

```yaml
    # 版本寫死到小版本：部署時不會因為官方出了新版就被換掉、重開；要升級時改這裡
    image: postgres:17.12-alpine
```

`redis:` 底下的 `image: redis:7-alpine` 換成：

```yaml
    image: redis:7.4.12-alpine
```

**④ 檢查、commit、push**

```bash
docker compose -f docker-compose.prod.yml config --images
ls -l scripts/deploy.sh
git add scripts/deploy.sh docker-compose.prod.yml
git commit -m "第 11 課第 4 段：部署腳本、資料庫和 Redis 版本寫死"
git push
```

| 指令 | 應該看到 |
|---|---|
| `config --images` | `postgres:17.12-alpine`、`redis:7.4.12-alpine` |
| `ls -l` | 最前面有 `x`（例如 `-rwxr-xr-x`），代表可以執行 |

**等 Actions 三個都 ✅ 再做下一步**：步驟 25 要用到這次 push 建出來、用這個 commit 編號當 tag 的映像檔。

#### 步驟 25：在主機上手動部署第一次【主機】

先在主機上手動跑一次，確定腳本在真的主機上沒問題，順便留下第一筆「部署成功」的紀錄（以後退回要用）。

```bash
ssh travel
cd ~/travel-scheduler
git pull
git log --oneline -1
./scripts/deploy.sh "$(git rev-parse HEAD)"
```

| 指令 | 應該看到 |
|---|---|
| `git log --oneline -1` | `第 11 課第 4 段：部署腳本、資料庫和 Redis 版本寫死` |
| `deploy.sh` | `🚀 部署 …（上一次成功：沒有紀錄）`，中間會有一些下載、建立容器的訊息，最後 `✅ 部署成功` |

`git rev-parse HEAD` 會印出現在這個 commit 的完整編號（40 個字），直接交給腳本。

再確認：

```bash
docker compose -f docker-compose.prod.yml ps --format "table {{.Service}}\t{{.Image}}\t{{.Status}}"
cat ~/.deployed-sha
tail -3 ~/logs/deploy.log
```

| 指令 | 應該看到 |
|---|---|
| `ps` | `backend`、`worker`、`frontend` 的映像檔是 `ghcr.io/boris-lai/…:` 後面接一長串 commit 編號（不再是 `latest`）；`db` 是 `postgres:17.12-alpine`、`redis` 是 `redis:7.4.12-alpine`，這兩個剛重開（名字改了，實測會重開一次） |
| `cat ~/.deployed-sha` | 剛剛那個 commit 編號 |
| `tail` | 剛剛那幾行紀錄 |

網站打開看看，正常就好。

#### 步驟 26：部署專用的金鑰【Mac】

**① 做一把新金鑰**（`-N ""`：不設密碼，GitHub 才能自己用）：

```bash
ssh-keygen -t ed25519 -f ~/.ssh/travel-deploy -N "" -C "github-actions-deploy"
```

會產生兩個檔案：`~/.ssh/travel-deploy`（私鑰，等一下放進 GitHub）、`~/.ssh/travel-deploy.pub`（公鑰，放到主機）。

**② 把公鑰加到主機，前面加上限制**

```bash
printf 'restrict,command="/home/ubuntu/travel-scheduler/scripts/deploy.sh" %s\n' "$(cat ~/.ssh/travel-deploy.pub)" | ssh travel 'cat >> ~/.ssh/authorized_keys'
ssh travel 'tail -1 ~/.ssh/authorized_keys | cut -c1-90'
```

第一行：在 Mac 上組好那一行（限制＋公鑰），透過 SSH 加到主機 `authorized_keys` 的**最後面**（原本的那一行不會動，我事先確認過檔案最後有換行，不會黏在一起）。第二行：看一下最後一行的開頭，應該是 `restrict,command="/home/ubuntu/travel-scheduler/scripts/deploy.sh" ssh-ed25519 …`。

**③ 測試：這把金鑰只能部署**

```bash
ssh -i ~/.ssh/travel-deploy -o IdentitiesOnly=yes ubuntu@52.196.225.127 ls
```

應該看到 `用法：deploy.sh <40 個字的 commit 編號>`：想執行 `ls`，被擋下來了。

```bash
ssh -i ~/.ssh/travel-deploy -o IdentitiesOnly=yes ubuntu@52.196.225.127 "$(git rev-parse HEAD)"
```

應該看到 `🚀 部署 …（上一次成功：…）` → `✅ 部署成功`（同一版再部署一次，很快）。這就是等一下 GitHub 要做的事。

```bash
ssh travel 'echo 我自己的金鑰還是可以正常登入'
```

確認你自己的金鑰沒受影響。

> 現在還是在你家連的，所以第 27 步開防火牆之前也測得到。

#### 步驟 27：防火牆的 22 開給所有 IPv4【網頁】

Lightsail → 主機 `travel-scheduler` →「**Networking**」分頁 → **SSH**（TCP 22）那一行 → 編輯（**Edit rule**）：

- 「Source IP addresses」第一列：你家的 IP 那一列，左邊 **Preset** 改回 **Anywhere IPv4**（右邊會變成 `0.0.0.0/0`）。
- **不要**加回 IPv6 那一列。
- 「Lightsail browser SSH client」那兩格會變灰色（來源是 Anywhere，網頁版 SSH 本來就連得到）。
- 按 **Update rule**。

做完回 Networking 分頁核對：SSH 那一行的來源是 **Any IPv4 address**；HTTP、HTTPS 不動。

#### 步驟 28：GitHub 的部署環境和 3 個 Secrets【瀏覽器＋Mac】

**① 建部署環境**

1. repo → **Settings** → 左邊 **Environments** → **New environment**。
2. Name：`production` → **Configure environment**。
3. **Deployment branches**：選 **Selected branches and tags** → **Add deployment branch or tag rule** → Ref type 選 **Branch**、Name pattern 填 `main` → 加入。

**② 加 3 個 Environment secrets**（在同一頁下面的 **Environment secrets** → **Add secret**；**不是**第 3 段那種 repository secret）

| Name | Value 從哪裡來 |
|---|---|
| `DEPLOY_HOST` | `52.196.225.127` |
| `DEPLOY_SSH_KEY` | Mac 執行 `pbcopy < ~/.ssh/travel-deploy`（私鑰複製到剪貼簿，畫面上不會顯示），直接貼上。內容從 `-----BEGIN OPENSSH PRIVATE KEY-----` 到 `-----END OPENSSH PRIVATE KEY-----`，整段都要 |
| `DEPLOY_KNOWN_HOSTS` | Mac 執行 `ssh-keygen -F 52.196.225.127 \| grep -v '^#' \| pbcopy`（Mac 記住的主機指紋，3 行），直接貼上 |

（表格裡的 `\|` 是 `|`，表格語法的關係才多一個 `\`。）

都貼完，清掉剪貼簿裡的私鑰：

```bash
pbcopy < /dev/null
```

#### 步驟 29：`ci.yml` 加上部署【Mac】

打開 `.github/workflows/ci.yml`：

**① 第 2 行**換成：

```yaml
# 後端、前端兩個檢查同時跑；都過了才建映像檔，push 到 main 時再推到 GHCR、部署到主機（第 2～4 段）
```

**② 檔案最下面**（映像檔那個 job 的最後一行後面）加上：

```yaml
  # ---------- 部署：SSH 進主機，執行部署腳本（第 11 課第 4 段） ----------
  deploy:
    name: 部署到主機
    runs-on: ubuntu-latest
    timeout-minutes: 15
    # 映像檔推上去了才部署
    needs: [images]
    # 只部署 main 上的程式（PR 不部署）
    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'
    # 部署環境 production：部署用的 Secrets 存在這裡，只有 main 拿得到；repo 首頁會多一個部署紀錄
    environment:
      name: production
      url: https://travel-scheduler.dev
    # 同一時間只跑一個部署；跑到一半的不會被取消
    concurrency:
      group: production
      cancel-in-progress: false

    steps:
      # 部署專用的金鑰，和主機的指紋（確認連到的真的是我們的主機，不是冒牌的）
      - name: 準備 SSH
        env:
          DEPLOY_SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          DEPLOY_KNOWN_HOSTS: ${{ secrets.DEPLOY_KNOWN_HOSTS }}
        run: |
          mkdir -p -m 700 ~/.ssh
          printf '%s\n' "$DEPLOY_SSH_KEY" > ~/.ssh/deploy_key
          chmod 600 ~/.ssh/deploy_key
          printf '%s\n' "$DEPLOY_KNOWN_HOSTS" > ~/.ssh/known_hosts

      # 主機只准這把金鑰執行 scripts/deploy.sh；傳過去的只有「要部署哪個 commit」
      - name: 部署
        env:
          DEPLOY_HOST: ${{ secrets.DEPLOY_HOST }}
        run: ssh -i ~/.ssh/deploy_key -o IdentitiesOnly=yes -o BatchMode=yes "ubuntu@$DEPLOY_HOST" "$GITHUB_SHA"
```

（`deploy:` 前面 2 個空格，跟 `images:` 對齊。）

**部署 job 白話逐段解說**

| 這一段 | 白話 | 程度 |
|---|---|---|
| `needs: [images]` | 映像檔推上去了才部署（映像檔又要等測試過了，所以測試沒過就不會部署） | 🎯 |
| `if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'` | 只有 main 上的程式才部署；PR 只測試、不部署 | 🎯 |
| `environment: name: production` | 用 production 這個部署環境：3 個 Secrets 放在這裡，只有 main 拿得到；每次部署留下紀錄。`url` 是部署紀錄上顯示的網址 | 🎯 |
| `concurrency: group: production` | 同一時間只准一個部署；新的要等舊的做完。`cancel-in-progress: false`：跑到一半的不准取消（部署做一半就停，網站可能卡在奇怪的狀態） | 👀 |
| 「準備 SSH」：`mkdir`、`printf … > ~/.ssh/deploy_key`、`chmod 600` | 把 Secrets 裡的私鑰寫成檔案，權限設成只有自己能讀（SSH 規定私鑰不能讓別人讀，不然拒絕使用） | 👀 |
| 「準備 SSH」：`printf … > ~/.ssh/known_hosts` | 把主機的指紋寫進去，連線時用來確認不是冒牌主機 | 🎯 |
| 「部署」：`ssh -i ~/.ssh/deploy_key … "ubuntu@$DEPLOY_HOST" "$GITHUB_SHA"` | 用部署專用的金鑰 SSH 進主機，只傳一樣東西：這次的 commit 編號（`GITHUB_SHA`，GitHub 自動給的）。主機收到後一律執行 `deploy.sh` | 🎯 |
| `-o IdentitiesOnly=yes` | 只用指定的那把金鑰，不要亂試別的 | 📖 |
| `-o BatchMode=yes` | 不准跳出任何問題等人回答（沒人在旁邊回答）；遇到要問的情況（例如指紋對不上）就直接失敗 | 📖 |


```bash
uvx --from actionlint-py actionlint .github/workflows/ci.yml
git add .github
git commit -m "第 11 課第 4 段：自動部署"
git push
```

**看 Actions**：這次有 4 個 job，順序是 後端、前端 → 映像檔 → **部署到主機**。

| 看哪裡 | 應該看到 |
|---|---|
| 部署到主機 → 「部署」那一步 | `🚀 部署 <這次的 commit 編號>（上一次成功：…）` → `✅ 部署成功` |
| 那一次執行的頁面 | 多一個 `production` 的部署，附網址 `https://travel-scheduler.dev` |
| repo 首頁右邊 | 多一個 **Deployments** |

這次你**沒有 ssh 進主機**，網站就換成新版了。

#### 步驟 30：演練退回上一版（建議做）【主機＋瀏覽器】

**① 在主機上手動退回步驟 24 那一版**

```bash
ssh travel
cd ~/travel-scheduler
git log --format="%H %s" -3
```

找到 `第 11 課第 4 段：部署腳本、資料庫和 Redis 版本寫死` 那一行，複製前面那 40 個字的編號：

```bash
./scripts/deploy.sh 貼上剛剛複製的編號
```

應該 `✅ 部署成功`：網站現在是舊一版。（這次只差一個 `ci.yml`，畫面看不出差別，重點是流程。）

**② 從 GitHub 部署回最新版**

Actions 分頁 → 左邊點 **CI** → 右邊 **Run workflow** → Branch 選 `main` → **Run workflow**。整套跑一遍（測試 → 映像檔 → 部署），部署回最新版。

這就是 `ci.yml` 裡 `workflow_dispatch` 的用處：不用 push，也能叫 GitHub 部署一次。

**③ 確認**

```bash
cat ~/.deployed-sha
git log --oneline -1
```

兩個都是最新的那個 commit。

#### 步驟 31：以後怎麼更新網站（取代步驟 22）

| 情況 | 怎麼做 |
|---|---|
| 平常改程式 | Mac 上 commit → **push**。剩下的 GitHub 會做；失敗會寄信給你 |
| 只改講義（`docs`） | 不會跑 CI，也不會部署（網站沒變，不用部署） |
| 想退回某一版 | 主機：`./scripts/deploy.sh <那一版的 commit 編號>`（那一版要曾經跑過 CI，GHCR 上才有映像檔） |
| 想重新部署最新版 | Actions → CI → **Run workflow** |
| 改了主機上的 `.env` 或 `backend/.env.prod` | 主機：`./scripts/deploy.sh "$(cat ~/.deployed-sha)"`，同一版重新部署，新的設定就會生效 |

- **主機上不要改 git 管的檔案**：每次部署都會 `git reset --hard`，改了會被蓋掉。要改就在 Mac 上改、push。
- 部署紀錄：主機的 `~/logs/deploy.log`，或 GitHub 的 Actions、Deployments。

#### 步驟 32：回報給我

1. 步驟 25：`deploy.sh` 最後一行、`ps` 的結果。
2. 步驟 26：三個測試各看到什麼。
3. 步驟 29：部署那個 job 是不是 ✅。
4. 步驟 30（有做的話）：退回和部署回最新版的結果。

### 3. 這一段結束後

```
你：commit → push
          │
          ▼
GitHub Actions
   ├── 後端（ruff、pytest）  ┐ 同時
   ├── 前端（eslint、build） ┘
   ├── 映像檔：建好 → 推到 GHCR（tag：commit 編號）
   └── 部署到主機（production 環境）
          │ SSH，用部署專用的金鑰（只能執行 deploy.sh）
          ▼
主機：deploy.sh <commit 編號>
   ├── git reset 到那一版 → 下載那一版的映像檔
   ├── 資料庫遷移 → 換容器 → nginx 重讀設定
   └── 檢查 /api/health
         ├── ✅ 記下這一版
         └── ❌ 退回上一次成功的版本，Actions 變紅、寄信
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| GitHub 怎麼進主機 | SSH（`appleboy/ssh-action`），22 對外開 | 一樣用 SSH（GitHub 機器上本來就有的 `ssh`，不用別人寫的 action），22 對外開 |
| 用哪把金鑰 | 一般的登入金鑰：拿到就能登入主機做任何事 | 部署專用的金鑰：只能執行 `deploy.sh` |
| 主機指紋 | 沒有檢查 | `DEPLOY_KNOWN_HOSTS`，對不上就不連 |
| Secrets 放哪 | repository secrets | production 部署環境，只有 main 拿得到 |
| 要不要等測試 | 不等 | 測試、映像檔都過了才部署 |
| 部署哪一版 | `latest` | 指定 commit 編號 |
| 資料庫遷移 | 跟著 `up -d` 一起（失敗時網站會斷） | 先單獨跑，成功了才換容器 |
| 部署完檢查 | 沒有 | `/api/health`，最多等 60 秒 |
| 壞了怎麼辦 | 沒辦法退回（部署前 `prune -a` 清掉了所有舊映像檔） | 自動退回上一次成功的版本；也可以手動部署任何一版 |
| 同時兩個部署 | 沒處理 | GitHub 的 `concurrency` ＋ 主機的 `flock`，排隊 |
| 部署紀錄 | Actions | Actions、Deployments、主機的 `~/logs/deploy.log` |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 步驟 25：`manifest unknown` 或 `not found` | 這一版的映像檔還沒推上去（Actions 還沒跑完） | 等 Actions 三個都 ✅ 再跑一次 |
| 步驟 25：`Permission denied`（執行 `./scripts/deploy.sh` 時） | 腳本沒有執行權限 | Mac：`chmod +x scripts/deploy.sh` → commit → push → 主機 `git pull` |
| 部署 job：`Host key verification failed` | `DEPLOY_KNOWN_HOSTS` 是空的或貼錯 | 照步驟 28 重新貼 |
| 部署 job：`Permission denied (publickey)` | `DEPLOY_SSH_KEY` 沒貼完整（少了 BEGIN／END 那兩行），或主機的 `authorized_keys` 沒加上 | 照步驟 28、26 ② 檢查 |
| 部署 job：`Connection timed out` | 防火牆的 22 還沒開給所有 IP | 步驟 27 |
| 部署 job 拿不到 Secrets（變數是空的） | Secrets 放在 repository，不是 production 環境；或環境名字不是 `production` | 照步驟 28 ①② |
| 部署 job：`用法：deploy.sh <40 個字的 commit 編號>` | 傳過去的不是 commit 編號 | 對照步驟 29 的最後一行 |
| `❌ … 不是 main 上的 commit` | 在別的分支按了 Run workflow | Branch 選 `main` |
| 主機上手動改的檔案不見了 | 部署會 `git reset --hard` | 在 Mac 上改、push |
| 第一次部署時 `db`、`redis` 重開了 | 映像檔的名字改了（寫死版本），實測會重開一次 | 正常，幾秒鐘就好 |
| 自己的 `ssh travel` 也連不進去了 | 不應該發生（加的是新的一行）。萬一 `authorized_keys` 弄壞了 | 用 Lightsail 網頁版的 SSH 進去修 |

### 📌 這一段的 3 個重點

1. **CD＝品管通過就自動上菜**：push → 測試 → 映像檔 → 部署 → 健康檢查，全部自動；部署的是**剛剛測過的那個 commit**。
2. **只准做一件事的鑰匙**：`restrict,command=` 讓部署金鑰只能執行 `deploy.sh`；主機指紋防冒牌；Secrets 放 production 環境。
3. **部署要能退**：先跑遷移再換容器；健康檢查沒過就退回上一次成功的版本；每一版都在 GHCR，指定編號就能部署。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 部署專用的金鑰為什麼要加 `restrict,command="…"`？不加的話，金鑰外洩會怎樣？
2. 為什麼要先單獨跑資料庫遷移，再換容器？
3. 自動退回時，為什麼退到「上一次部署成功的版本」，而不是「上一個 commit」？
4. GitHub 的機器為什麼需要 `DEPLOY_KNOWN_HOSTS`？

<details>
<summary>點開看解答</summary>

1. 不加的話，它就是一把普通的登入金鑰：拿到的人可以登入主機做任何事（看 `.env` 裡的密碼、刪資料庫）。加了以後，用這把金鑰連進來一律只會執行 `deploy.sh`，而腳本只接受 main 上的 commit 編號，最多只能「部署 main 上已經有的某一版」。
2. 直接 `up -d` 的話，compose 會先把舊的後端換下來，才發現遷移失敗，網站就斷了（實測）。先單獨跑遷移，失敗時舊的容器都還在跑，網站不受影響。
3. 上一個 commit 可能只改了講義，那一次沒有跑 CI，GHCR 上就沒有那一版的映像檔，退回會失敗。「部署成功過」的版本一定有映像檔，而且確定能跑。
4. GitHub 的機器每次都是全新的，不知道我們主機的指紋長怎樣。不給的話，要嘛連不上（`BatchMode` 不能回答 yes），要嘛只能「第一次看到就相信」：萬一有人冒充我們的主機，GitHub 就會把部署指令送給冒牌貨。給了指紋，對不上就拒絕連線。

</details>

### 7. 你的實作紀錄（第 4 段）

| 日期 | 步驟 | 結果 |
|---|---|---|
| 2026-12-10 | 24 | `scripts/deploy.sh`（跟測過的版本一字不差，有執行權限）、`postgres:17.12-alpine`、`redis:7.4.12-alpine`；CI ✅ |
| 2026-12-10 | 25 | 主機第一次手動部署 `88a0e46`：`✅ 部署成功`（約 40 秒）。`backend`、`worker`、`frontend` 換成 `:88a0e46…`；`db`、`redis` 因為名字改了重開一次；`~/.deployed-sha` 有了第一筆 |
| 2026-12-10 | 26 | 部署專用的金鑰：`ls`、直接登入都只回 `用法：deploy.sh …`（被擋）；從 Mac 用它部署 `88a0e46` ✅；自己的金鑰照常能登入 |
| 2026-12-10 | 27～29 | 防火牆 22 開給所有 IPv4；`production` 環境（只准 `main`）＋ 3 個環境 Secrets；push `bdbe4bd` → 4 個 job 全 ✅，**GitHub 自動部署成功**（部署 job 27 秒），repo 多了 Deployments 紀錄 |
| 2026-12-10 | 30 | 主機手動退回 `88a0e46` ✅ → Actions 的 **Run workflow** 部署回 `bdbe4bd` ✅ |
