# 第 10 課：部署

> **狀態**：第 1 段（升級 Next.js）✅ ／ 第 2 段上（程式的保護）✅ ／ 第 2 段下（Google Cloud 的上限）程式 ✅、Google 設定留到第 4 段上線前確認 ／ 第 3 段（打包 Docker）⏳
> **日期**：2026-11-28 ～

---

## 這一課在整個專案的位置

功能和畫面到第 9 課都做完了。這一課把網站放到雲端主機上，讓別人用網址就打得開。

開始之前，先做一件準備：**升級 Next.js**。主機要用 Lightsail 還是 EC2、怎麼放上去，升級完再一起決定。

> 2026-11-29 決定：主機用 **Lightsail**（2GB 方案，固定月費、設定少），整個網站用 Docker Compose 放在同一台。部署後當作**求職作品集**，要能長期放著給別人看。（EC2 之後用另一個專案學。）

### 6 段

原則：**先保護好，再放上網路**。

| 段 | 做什麼 | 為什麼排這裡 |
|---|---|---|
| 1 | 升級 Next.js | 舊版有漏洞，正式版編譯不過 |
| 2 | 上線前的保護，拆成上下：上＝程式（AI 搜尋要登入、每天有上限；關掉測試用的後門）；下＝Google Cloud（預算警示、每天用量上限） | 一放上網路，誰都能用，要先防止 Google 帳單爆掉 |
| 3 | 打包成 Docker：後端、worker、前端各做成映像檔，加上 PostgreSQL、Redis，用 Docker Compose 一起開；開發用的設定換成正式版的（不印 SQL、不自動重開……）；先在 Mac 上跑起來，量記憶體 | 自己電腦上能跑，放到主機上才會順 |
| 4 | 開 Lightsail 主機、上線：建主機、固定 IP、防火牆、SSH、裝 Docker、把網站跑起來，先用 `http://IP` 打開。**開放之前先跑「上線前檢查清單」**（第 2 段下還沒確認的 Google 配額、預算提醒、金鑰限制） | 第一次「別人也看得到」 |
| 5 | 網域＋HTTPS：買網域、指到主機、自動申請 HTTPS 憑證；金鑰限制只能自己的網域用 | 到這段再買網域就好 |
| 6 | 作品集收尾：示範帳號、首頁放幾個公開行程、給面試官看的 GitHub README、備份 | 讓面試官打開就能試、看得懂 |

費用：Lightsail 2GB 每月約 12 美元（第 4 段開主機才開始算）；網域一年約 10～15 美元（第 5 段再買）；Google API 有第 2 段的限制，應該很少。

---

## 第 1 段：部署前準備——升級 Next.js

### 為什麼要先升級

第 9 課測試時發現：用 `next build` 做正式版（部署時就是用它），最後會報錯失敗：

```
Error [SecurityFatalError]: Your version of Next.js is affected by a known security vulnerability.
```

我們用的 16.4.3 有已知的安全漏洞，Next.js 直接不讓你做正式版。開發用的 `npm run dev` 還能跑，但部署一定要先升級。

### 開始前的測試結果（2026-11-28）

我先在另一份複製的前端測過：

| 測試 | 結果 |
|---|---|
| 你現在的版本跑 `npm audit` | 8 個中等風險：Next.js 7 個（16.4.4 以前都有）＋ eslint 底下的 `minimatch` 1 個 |
| 升到 16.4.6 再跑 `npm audit` | Next.js 的都沒了，剩 eslint 那一串（同一個問題，npm 把用到它的套件都列出來，算成 7 個） |
| 不加 `--save-exact` | `package.json` 被寫成 `"^16.4.6"`；加了就是 `"16.4.6"` |
| 型別檢查、lint | 都通過 |
| `npm run build`（正式版） | **成功**，最後是頁面清單，沒有 `SecurityFatalError` |
| `npm run start`（正式版伺服器） | 首頁、編輯頁、`/api` 轉送都是 200 |
| `npm run dev` | 正常 |
| 第 9 課第 7 段的畫面測試（探索、分享區開關、分享頁） | 27 項全部通過 |
| 第 9 課第 6 段的畫面測試（乘車指南） | 全部通過（除了已經知道的「換站後關掉，焦點不會回到按鈕」，升級前也一樣） |

### 1. 學到的觀念

#### `npm audit`：查有沒有已知的漏洞

npm 會拿你裝的每個套件和版本，去比對一份公開的漏洞清單。每一筆會寫：

- **嚴重程度**：low（低）、moderate（中）、high（高）、critical（嚴重）。
- **哪些版本有問題**：例如 Next.js 是 `>=16.0.0 <=16.4.4`，16.4.3 就在裡面。
- **能不能修**：npm 建議升到 16.4.6。

這次 Next.js 的 7 個，大多是「快取的資料被別的使用者看到」這一類，是給架網站的人用的程式出的問題。

#### 版本號：`16.4.3` 三個數字

| | 16 | 4 | 3 |
|---|---|---|---|
| 叫什麼 | 主版號 | 次版號 | 修正版號 |
| 改了代表 | 有不相容的大改，程式可能要跟著改 | 加了新功能，舊的寫法還能用 | 只修 bug、補漏洞 |

16.4.3 → 16.4.6 只動到**最後一個數字**，只是修正，用法完全不變，所以這次不用改任何程式。

#### 為什麼選 16.4.6，不是最新的

| 版本 | 發布日 | |
|---|---|---|
| 16.4.5 | 11/03 | 也修好了 |
| **16.4.6** | **11/09** | 16.4 最新的修正版，已經 19 天，這段時間沒有再出新的修正版 → **選它** |
| 16.5.0-preview.0 | 11/26 | 預覽版（preview），還在試，不用 |

跟第 9 課挑 `motion`、`driver.js` 一樣：剛出來的版本先等一下，看有沒有人回報問題。

#### `--save-exact`：版本寫死

```json
"next": "16.4.6"      ← 寫死：就是這一版
"next": "^16.4.6"     ← 有 ^：以後重裝時，16.x.x 裡比較新的都可以
```

建專案時，`next` 和 `eslint-config-next` 本來就是寫死的。`npm install` 預設會加 `^`（測過），要加 `--save-exact` 才會維持寫死。部署時最怕「我電腦上好好的，主機上裝到另一版」，寫死比較安心。

（`package-lock.json` 也會記下每個套件的確切版本，`npm ci` 會照它裝。寫死是多一層保險。）

#### `next` 和 `eslint-config-next` 一起升

`eslint-config-next` 是 Next.js 官方的 eslint 規則，跟 `next` 是同一組，版本號一起出。只升一個，兩邊的規則可能對不上。

#### eslint 那一個，這次先不修

剩下的 `minimatch` 問題，在 eslint 底下的 `typescript-eslint` 裡：

- 它只在**你自己電腦上檢查程式碼**時用到，不會跟著網站部署出去，別人碰不到。
- 修好的版本 `typescript-eslint` 8.73.0 是 11/16 才出的（還不到兩週），`npm audit fix` 會直接裝 11/23 的 8.74.0（5 天）。

所以等它穩一點，部署前再一起升。

### 2. 實作步驟

#### 步驟 1：停掉前端

在跑 `npm run dev` 的那個分頁按 `Ctrl+C`。後端、worker、Docker 不用停。

#### 步驟 2：升級

```bash
cd ~/Desktop/travel-scheduler/frontend
npm install --save-exact next@16.4.6 eslint-config-next@16.4.6
```

打開 `frontend/package.json`，確認這兩行，前面**沒有** `^`：

```json
    "next": "16.4.6",
```

```json
    "eslint-config-next": "16.4.6",
```

#### 步驟 3：再查一次漏洞

```bash
npm audit
```

最後一行是 `7 moderate severity vulnerabilities`，往上看，列的都是 `@typescript-eslint/...`、`minimatch`、`typescript-eslint`，**沒有 `next`**。

#### 步驟 4：做一次正式版

先把舊的 `.next` 刪掉（第 9 課第 6 段遇過快取沒更新，換版本更要清乾淨），再做正式版：

```bash
rm -rf .next
npm run build
```

大約 10 幾秒。最後是一張頁面清單：

```
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /login
├ ƒ /share/[token]
├ ○ /trips
└ ƒ /trips/[tripId]
```

**沒有** `SecurityFatalError` 就成功了。這就是之後部署時要做的那一步。

#### 步驟 5：開回開發模式，看一下畫面

```bash
npm run dev
```

打開 http://localhost:3000 ，快速看一圈：

1. 首頁：「想去哪裡？」、會畫出來的路線、最下面的「其他人的路線」。
2. 「我的行程」→ 點京都三日遊：景點池、每日行程、分享區的「公開到探索」、右上角「乘車指南」都在。
3. 主控台沒有紅字。

### 3. 這一段結束後的資料夾

```
frontend/
├── package.json        ← 改：next、eslint-config-next 都是 16.4.6
└── package-lock.json   ← 改：npm 自己更新的
```

### 4. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `package.json` 變成 `"^16.4.6"` | 少了 `--save-exact`（測過） | 再跑一次步驟 2 的指令（有 `--save-exact`），會改回寫死 |
| `npm install` 說找不到 `package.json` | 不在 `frontend` 資料夾 | 先 `cd ~/Desktop/travel-scheduler/frontend` |
| `npm run build` 還是 `SecurityFatalError` | `next` 沒升到（例如只升了 `eslint-config-next`） | 看 `package.json` 的 `next` 是不是 16.4.6 |
| 升級後畫面怪怪的、樣式少了 | 舊的 `.next` 快取 | 停掉 → `rm -rf .next` → `npm run dev` |

### 📌 這一段的 3 個重點

1. **`npm audit` 查已知漏洞**：看嚴重程度、哪些版本有問題、升到哪一版能修。
2. **版本號三個數字**：只動最後一個是修正版，用法不變；挑已經出來一陣子的版本。
3. **`--save-exact` 把版本寫死**：部署的主機才會裝到跟你一樣的版本。

#### 你的實作紀錄（2026-11-28）

- `package.json`：`next`、`eslint-config-next` 都是 `16.4.6`，沒有 `^`。`package-lock.json` 裡每個套件的版本，跟我測過的一模一樣。
- `npm audit`：只剩 eslint 底下 `minimatch` 那一串，沒有 `next`。
- `npm run build` 成功（`.next/BUILD_ID` 是 23:52 產生的）。
- 型別檢查、lint 都通過。
- 你的開發伺服器是 23:52 重開的，跑的是 `next-server (v16.4.6)`；首頁、我的行程、編輯頁、分享頁、登入頁都是 200。
- 用無頭瀏覽器打開**你的** 3000（`/api` 轉到測試用的後端，不動你的資料：前後都是 4 個行程、0 個公開、8 站）：
  - 第 9 課第 7 段（探索、分享區開關、分享頁）27 項全部通過。
  - 第 9 課第 6 段（乘車指南）33 項通過，只有已經知道的「換站後關掉，焦點不會回到按鈕」。

---

## 第 2 段：上線前的保護

放上網路之後，**任何人**都打得開你的網站，也都能直接打你的 API。有些 API 每用一次，Google 就跟你收一次錢。這一段先把門關好，再放上去。

| | 做什麼 |
|---|---|
| **上** | 程式：AI 搜尋要登入、每天有上限；關掉第 2 課留下來、測試用的「新增景點」API |
| 下 | Google Cloud：設預算警示、每個 API 每天的用量上限（萬一程式擋不住，Google 那邊還有最後一道） |

## 第 2 段上：程式的保護

### 開始前的測試結果（2026-11-29）

我先在另一份複製的前後端和資料庫（`pretest16`）測過。測試用的 Redis（第 1 號）沒有 worker 在跑，所以通過三道關的工作只是排在訂單夾裡，**沒有真的花錢**，測完都清掉了。

**API（curl）**

| 誰 | 做什麼 | 結果 |
|---|---|---|
| 沒登入 | 搜京都（資料庫有 26 個） | `completed`，跟以前一樣 |
| 沒登入 | 搜高雄（資料庫沒有） | `need_login`，附上原因；訂單夾**沒有**工作 |
| 小明 | 搜台南、花蓮、台東 | 都是 `processing`，派了 AI |
| 小明 | 第 4 次搜宜蘭、第 5 次搜屏東 | `limit_reached`「你今天的 AI 搜尋用完了（每人每天 3 次）」 |
| — | 看 Redis 的計數 | 小明 5（3 次通過＋2 次被擋）、全站 **3**（小明被擋的那 2 次沒有吃掉全站的）；訂單夾剛好 3 個工作；計數 2 天後自動清掉 |
| 測試二號 | 全站先改成 10，再搜澎湖 | `limit_reached`「今天整個網站的 AI 搜尋次數用完了」 |
| 沒登入 | 搜冷卻中的城市 | `completed`：冷卻中本來就不派 AI，不受影響 |
| 任何人 | `POST /api/destinations` 新增景點 | `405`：這支 API 不在了 |

**畫面（Chrome）**

| 測試 | 結果 |
|---|---|
| 沒登入搜高雄 | 搜尋框下面一個深藍左邊線的提醒：「資料庫裡『高雄』的景點還不夠。AI 上網找景點要花錢，登入之後才能用（每人每天 3 次）。**去登入**」 |
| 按「去登入」→ 登入 → 回首頁再搜高雄 | 「AI 正在背景幫你找」，派了 AI |
| 再搜兩個新城市，第 4 次 | 「你今天的 AI 搜尋用完了……」，沒有「去登入」 |
| 搜京都 | 照常顯示 26 個景點，沒有提醒 |
| 手機寬度 | 提醒會自己換行，不會左右捲 |
| 主控台 | 沒有錯誤 |

**對照實驗**：登入頁拿掉 `removeQueries` 那一行，登入後回首頁再搜高雄 → 畫面還是舊的「要先登入」，也沒有派 AI（首頁的搜尋結果快取 5 分鐘，第 5 課設的）。所以那一行要加。

### 1. 學到的觀念

#### 會花錢的事，要有門檻

AI 搜一個新城市，要讓 Gemini 讀好幾篇文章，**每個景點**還要再問一次 Google Places（一次就二、三十次）。整個網站最貴的就是它。

用手搖飲店來想：店裡有一台很貴的「現打果汁機」，每按一次都要錢。

| 關卡 | 像什麼 | 為什麼 |
|---|---|---|
| 要登入 | 會員才能按 | 路人不能一直按 |
| 每人每天 3 次 | 每個會員一天最多按 3 次 | 一個人不能一直按 |
| 全站每天 10 次（第 2 段下改成 5 次） | 這台機器一天最多按 10 次 | 註冊帳號不用錢，有人開 100 個帳號，「每人 3 次」就擋不住了。全站上限保證一天最多花多少 |

資料庫裡已經有的城市（例如京都），還是誰都能搜、不用登入：那只是查資料庫，不花錢。

#### 擋下來時，不報錯

沒過關時，後端還是回 `200`，只是 `status` 換成 `need_login` 或 `limit_reached`，再附上 `message`（原因）和資料庫裡**已經有的**景點。

搜尋本身沒有壞，只是「這次不派 AI」。所以畫面照常顯示有的景點，再用一個提醒說明為什麼。提醒用**深藍左邊線**（第 9 課的規則：紅色左邊線＝錯誤、深藍左邊線＝提醒）。

#### Redis 計數器：`INCR` ＋ 日期

```python
count = redis_client.incr(key)  # 加 1，回傳加完的數字
```

- **`INCR`**：把這把鑰匙的數字加 1，回傳加完的結果；鑰匙不存在就當成 0。兩個人同時按，Redis 也會一個一個加，不會兩個人都讀到 2、都寫成 3。
- **鑰匙裡有日期**：`ai_quota:user:1:2026-11-29`。明天就是另一把鑰匙，從 0 開始，**不用寫「每天半夜歸零」的程式**。
- **`expire` 2 天**：今天第一次用時，設定 2 天後自動刪掉，舊的鑰匙不會一直留在 Redis 裡。

「今天」用台灣時間算（`TAIPEI`）。之後放到主機上，主機的時間通常是 UTC（比台灣慢 8 小時），不指定的話，會變成每天早上 8 點才換日。

#### 先算自己的，再算全站的

```python
if not use_quota(f"ai_quota:user:{user.id}:{today}", USER_DAILY_LIMIT): ...
if not use_quota(f"ai_quota:site:{today}", SITE_DAILY_LIMIT): ...
```

被擋下來的那一次，也會加到計數裡（先加再比）。如果先算全站的，一個用完次數的人一直按，每按一次全站就少一次，最後別人都不能用了。先算自己的：自己用完了，就停在第一關，碰不到全站的（測過：小明被擋 2 次，全站還是 3）。

#### 登入後，丟掉舊的搜尋結果

首頁的搜尋結果會在瀏覽器裡留 5 分鐘（第 5 課的 `staleTime`，防止重複派 worker）。沒登入時搜高雄，拿到的是「要先登入」；登入後 5 分鐘內再搜高雄，瀏覽器會直接拿舊的出來，根本不問後端（測過）。

所以登入成功時，用 `removeQueries({ queryKey: ["search"] })` 把所有搜尋結果丟掉。登出時本來就有 `resetQueries()`，不用改。

#### 上線前，關掉測試用的後門

`POST /api/destinations` 是第 2 課為了練習建的，**不用登入**就能新增景點，前端從來沒用過。放上網路，任何人都能塞景點進你的資料庫，還會出現在別人的搜尋結果裡（例如亂七八糟的名字出現在你的作品集上）。用不到的 API 就刪掉。

### 2. 實作步驟

這一段前後端都要改，不用動資料庫。

#### 步驟 6：`backend/router/search.py` 改四個地方

**① 最上面的 import**：

`import time` 下面加一行：

```python
from datetime import datetime, timedelta, timezone
```

`from core.database import get_db` 下面加一行、`from core.redis import ...` 下面加一行，變成：

```python
from core.database import get_db
from core.dependencies import get_optional_user
from core.redis import REDIS_URL, redis_client
from models import User
```

**② `CACHE_SECONDS` 那一行的下面**（空一行）加：

```python

# AI 上網找景點要花錢（Gemini、Google Places），每天有上限
USER_DAILY_LIMIT = 3  # 每個會員每天最多派 AI 幾次
SITE_DAILY_LIMIT = 10  # 整個網站每天最多派 AI 幾次
TAIPEI = timezone(timedelta(hours=8))  # 「今天」用台灣時間算
```

**③ `write_cache` 函式的下面**（`@router.post("/api/search", ...)` 的上面）加：

```python
def use_quota(key: str, limit: int) -> bool:
    """用掉一次額度。還在上限內回 True，超過了回 False"""
    count = redis_client.incr(key)  # 加 1，回傳加完的數字（沒有這把鑰匙就從 0 開始）
    if count == 1:
        redis_client.expire(key, 2 * 86400)  # 今天第一次用：2 天後自動清掉
    return count <= limit
```

**④ `search` 函式整個換掉**（從 `@router.post("/api/search", ...)` 到 `return {..."processing"...}` 結束）：

```python
@router.post("/api/search", response_model=SearchOut)
def search(
    payload: SearchIn,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),  # 有登入才能派 AI
):
    location = payload.location.strip()
    cache_key = f"search:{location}"

    # 1. 先看小白板
    cached = read_cache(cache_key)
    if cached is not None:
        print(f"🚀 命中快取：{location}")
        return {"location": location, "status": "completed", "destinations": cached}

    # 2. 小白板沒有，查資料庫
    existing = find_existing(db, location)
    # 不夠的話，再看有沒有「冷卻中」的便利貼（or 前面成立就不會看後面）
    if len(existing) >= ENOUGH or redis_client.exists(f"exhausted:{location}"):
        # 資料庫的物件不能直接存進 Redis，先轉成 dict（日期轉成字串）
        destinations = [
            DestinationOut.model_validate(d).model_dump(mode="json") for d in existing
        ]
        write_cache(cache_key, destinations)
        return {"location": location, "status": "completed", "destinations": destinations}

    # 3. 不夠又沒在冷卻，要派 AI 去找。會花錢，先過三道關（過不了，就只回資料庫裡有的）
    if user is None:
        return {
            "location": location,
            "status": "need_login",
            "message": f"資料庫裡「{location}」的景點還不夠。AI 上網找景點要花錢，登入之後才能用（每人每天 {USER_DAILY_LIMIT} 次）。",
            "destinations": existing,
        }
    today = datetime.now(TAIPEI).date().isoformat()  # 例如 2026-11-29
    # 先算自己的、再算全站的：自己的用完了，就不會再吃掉全站的額度
    if not use_quota(f"ai_quota:user:{user.id}:{today}", USER_DAILY_LIMIT):
        return {
            "location": location,
            "status": "limit_reached",
            "message": f"你今天的 AI 搜尋用完了（每人每天 {USER_DAILY_LIMIT} 次），明天再來。",
            "destinations": existing,
        }
    if not use_quota(f"ai_quota:site:{today}", SITE_DAILY_LIMIT):
        return {
            "location": location,
            "status": "limit_reached",
            "message": "今天整個網站的 AI 搜尋次數用完了，明天再來。",
            "destinations": existing,
        }

    # 都過了：把工作丟進訂單夾，馬上回一個號碼牌
    task = ingest_location_task.delay(location)
    return {
        "location": location,
        "status": "processing",
        "task_id": task.id,
        "destinations": existing,
    }
```

1、2 跟原本一樣，只有第 3 步變了：

- **`Depends(get_optional_user)`**：第 8 課的「有登入就給會員、沒登入給 `None`」，不擋人。資料庫有的城市還是誰都能搜。
- 擋下來時回 `existing`（資料庫裡有的），跟 `processing` 一樣，`response_model` 會自己整理。第 2 步要先轉成 dict，是因為要存進 Redis。
- `datetime.now(TAIPEI).date().isoformat()`：台灣現在的日期，寫成 `2026-11-29` 這樣的字串，放進鑰匙裡。

#### 步驟 7：`backend/schemas/search.py` 的 `SearchOut`

整個換成：

```python
class SearchOut(BaseModel):
    location: str
    # need_login：沒登入，不能派 AI；limit_reached：今天的 AI 次數用完了
    status: Literal["completed", "processing", "need_login", "limit_reached"]
    task_id: str | None = None  # 交給背景處理時才會有
    message: str | None = None  # 沒派 AI 的原因（need_login、limit_reached 才有）
    destinations: list[DestinationOut]
```

#### 步驟 8：刪掉「新增景點」API

**① `backend/router/destinations.py`**：

- 刪掉整個 `create_destination`（從 `@router.post("/api/destinations", ...)` 到 `return destination`，含下面的空行）。
- import 刪兩個地方：整行 `from sqlalchemy.exc import IntegrityError`；`from schemas.destination import ...` 拿掉 `DestinationCreate`，變成：

```python
from schemas.destination import DestinationOut, PhotoOut
```

**② `backend/schemas/destination.py`**：

- 刪掉整個 `DestinationCreate`（含上面那行註解「點餐單：客人新增景點時要送來的資料」）。
- 最上面的 import 拿掉 `Field`（只有 `DestinationCreate` 用到），變成：

```python
from pydantic import BaseModel, ConfigDict
```

存檔之後，uvicorn 會自己重開。

#### 步驟 9：前端 `app/lib/types.ts` 的 `SearchResponse`

整個換成：

```ts
export type SearchResponse = {
  location: string;
  // need_login：沒登入，不能派 AI；limit_reached：今天的 AI 次數用完了
  status: "completed" | "processing" | "need_login" | "limit_reached";
  task_id: string | null;
  message: string | null; // 沒派 AI 的原因（need_login、limit_reached 才有）
  destinations: Destination[];
};
```

#### 步驟 10：首頁 `app/page.tsx` 加提醒

`{/* AI 在背景找的時候：像車站的電子看板，深藍底白字 */}` 的**上面**加：

```tsx
      {/* 沒派 AI：沒登入、或今天的次數用完了。深藍左邊線＝提醒（不是錯誤） */}
      {(data?.status === "need_login" || data?.status === "limit_reached") && (
        <p className="mb-4 rounded-md border-l-4 border-ink bg-board p-3">
          {data.message}
          {data.status === "need_login" && (
            <Link href="/login" className="ml-2 font-bold underline">
              去登入
            </Link>
          )}
        </p>
      )}

```

`Link` 首頁最上面已經 import 過了（「先去建立一個行程」用的）。

#### 步驟 11：登入頁 `app/login/page.tsx` 加一行

`queryClient.invalidateQueries({ queryKey: ["anonTrips"] });` 的**下面**、`router.push("/trips");` 的上面加：

```tsx
      // 沒登入時搜過的結果（例如「要先登入」）丟掉，登入後再搜，才會重新問後端
      queryClient.removeQueries({ queryKey: ["search"] });
```

#### 步驟 12：測試

確認 Docker、uvicorn、**worker**、前端都在跑。

這次要真的派一次 AI（第 ② 點），跟以前搜新城市一樣會花一點點錢、等 1～2 分鐘。用完次數、全站上限（第 ③④ 點）不用真的搜 10 次，直接改 Redis 裡的數字來模擬。

**① 沒登入**

開一個無痕視窗，打開 http://localhost:3000 ，搜「高雄」：

- 搜尋框下面一個提醒：「資料庫裡『高雄』的景點還不夠。AI 上網找景點要花錢，登入之後才能用（每人每天 3 次）。**去登入**」
- **沒有**「AI 正在背景幫你找」；worker 的終端機沒有動靜。

**② 登入後就會派 AI**

在同一個無痕視窗按「去登入」→ 登入小明 → 按導覽列「搜尋景點」回首頁 → 再搜「高雄」：

- 「AI 正在背景幫你找」，worker 開始做事，1～2 分鐘後景點自動出現。

**③ 今天用完了**

在 `travel-scheduler` 資料夾開一個終端機分頁，把小明今天的次數直接改成 3：

```bash
cd ~/Desktop/travel-scheduler
docker compose exec redis redis-cli set "ai_quota:user:1:$(TZ=Asia/Taipei date +%F)" 3
```

回到網頁搜「台南」→ 「你今天的 AI 搜尋用完了（每人每天 3 次），明天再來。」，**沒有**「去登入」。

`$(TZ=Asia/Taipei date +%F)` 會變成今天的台灣日期，例如 `2026-11-29`，跟後端用的一樣。小明在你的資料庫裡是 1 號。

**④ 全站用完了**

小明的次數清掉，改成全站已經用了 10 次：

```bash
docker compose exec redis redis-cli del "ai_quota:user:1:$(TZ=Asia/Taipei date +%F)"
docker compose exec redis redis-cli set "ai_quota:site:$(TZ=Asia/Taipei date +%F)" 10
```

回網頁搜「花蓮」（不要再搜台南：台南剛剛的結果在瀏覽器裡還會留 5 分鐘）→ 「今天整個網站的 AI 搜尋次數用完了，明天再來。」

**⑤ 清掉測試用的數字**

```bash
docker compose exec redis redis-cli del "ai_quota:user:1:$(TZ=Asia/Taipei date +%F)" "ai_quota:site:$(TZ=Asia/Taipei date +%F)"
```

最後印出 `(integer) 2`，就是兩把鑰匙都刪掉了。

**⑥ 資料庫有的城市照常**

搜「京都」→ 照常顯示景點，沒有提醒。

**⑦ 新增景點的 API 不見了**

打開 http://localhost:8000/docs → `destinations` 那一組只剩 `GET /api/destinations` 和照片那一支，**沒有** `POST /api/destinations`。

### 3. 這一段結束後的資料夾

```
backend/
├── router/
│   ├── search.py          ← 改：要派 AI 之前，先過三道關
│   └── destinations.py    ← 改：刪掉新增景點的 API
└── schemas/
    ├── search.py          ← 改：多了 need_login、limit_reached、message
    └── destination.py     ← 改：刪掉 DestinationCreate
frontend/app/
├── lib/types.ts           ← 改：SearchResponse 多了兩種 status、message
├── page.tsx               ← 改：沒派 AI 時的提醒
└── login/page.tsx         ← 改：登入後丟掉舊的搜尋結果
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 誰能讓 AI 上網找 | 任何人，不用登入 | 要登入 |
| 次數限制 | 沒有；還有一支 `/api/search-more` 可以一直叫 AI 找更多 | 每人每天 3 次、全站每天 10 次 |
| 額度用完 | 等 Google 回「用完了」（429）才處理 | 自己先算，還沒打 Google 就擋下來 |
| 測試用的新增景點 API | 沒有 | 第 2 課建的，這一段刪掉 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| uvicorn 印 `NameError: name 'datetime' is not defined`（或 `User`、`get_optional_user`） | 步驟 6 ① 的 import 少了 | 對照步驟 6 ① |
| 搜新城市回 `500`，uvicorn 印 `ResponseValidationError`，提到 `status` | 步驟 7 的 `Literal` 少了 `need_login`、`limit_reached` | 對照步驟 7 |
| 沒登入搜新城市，還是派了 AI | `search` 沒換到，或 `user` 參數沒加 | 對照步驟 6 ④ |
| 沒有提醒，畫面只有「高雄 0 個景點」 | 步驟 10 沒加，或加在 `{data && (...)}` 裡面 | 加在「AI 在背景找的時候」那段的上面 |
| 登入後再搜同一個城市，還是「要先登入」 | 步驟 11 那一行沒加（測過） | 對照步驟 11；或過 5 分鐘、重新整理 |
| 第 ③ 點改了次數，網頁還是派了 AI | 日期不對（例如寫死成別天），或小明不是 1 號 | 用講義的指令（`$(TZ=Asia/Taipei date +%F)`）；`docker compose exec redis redis-cli keys "ai_quota:*"` 看鑰匙的名字 |
| uvicorn 印 `ImportError: cannot import name 'DestinationCreate'` | `schemas/destination.py` 刪了，`router/destinations.py` 的 import 還在 | 對照步驟 8 ① |

### 📌 這一段的 3 個重點

1. **會花錢的事要有門檻**：要登入、每人每天、全站每天。全站上限保證「一天最多花多少」，開再多帳號也沒用。
2. **Redis `INCR`＋鑰匙裡放日期**：每天自動是新的計數，`expire` 讓舊的自己消失；先算自己的、再算全站的。
3. **上線前關掉用不到的 API**：不用登入就能寫資料的 API，放上網路就是給別人亂塞東西的後門。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 已經有「每人每天 3 次」了，為什麼還要「全站每天 10 次」？
2. 為什麼要先算自己的次數，再算全站的？反過來會怎樣？
3. 鑰匙裡為什麼要放日期？如果鑰匙只叫 `ai_quota:user:1`，要怎麼做到「每天重新算」？
4. 登入頁為什麼要多一行 `removeQueries({ queryKey: ["search"] })`？

<details>
<summary>點開看解答</summary>

1. 註冊帳號不用錢。有人寫程式開 100 個帳號，每個搜 3 次，就是 300 次。全站上限保證不管有幾個帳號，一天最多就是 10 次，花多少錢心裡有數。
2. 被擋的那一次也會加到計數裡。先算全站的話，一個已經用完的人一直按，每按一次全站就少一次，很快別人都不能用了。先算自己的，用完的人停在第一關，碰不到全站的（測過）。
3. 鑰匙有日期，明天就是另一把新的鑰匙，從 0 開始，什麼都不用做。只叫 `ai_quota:user:1` 的話，要另外寫一個每天半夜把它歸零的排程，多一個會出錯的地方。
4. 首頁的搜尋結果在瀏覽器裡留 5 分鐘。沒登入時搜高雄拿到「要先登入」；登入後 5 分鐘內再搜高雄，瀏覽器直接拿舊的，不問後端，畫面還是叫你登入（測過）。登入成功時把搜尋結果丟掉，再搜才會重新問。

</details>

#### 你的實作紀錄（2026-11-30）

- 7 個檔案都正確：`schemas/search.py`、`schemas/destination.py`、`types.ts`、首頁跟教材一字不差；`router/search.py`、`router/destinations.py`、登入頁只有幾個空行的位置不一樣（例如 `from datetime ...` 跟 `import redis` 中間少一個空行），意思完全一樣。
- 型別檢查、lint 都通過。
- 你正在跑的後端：沒登入搜台東 → `need_login`；`POST /api/destinations` → `405`；`/docs` 裡 `/api/destinations` 只剩 `GET`。
- 第 ② 點做到了：今天 08:02 真的派 AI 搜高雄，資料庫多了 10 個高雄市的景點；Redis 裡小明今天 1 次、全站 1 次，是真的用掉的，2 天後自己消失，不用清。
- 用瀏覽器打開你的 3000，沒登入搜台東：出現深藍左邊線的提醒和「去登入」，沒有派 AI，主控台沒有錯誤。

---

## 第 2 段下：Google Cloud 的上限

### 開始前查到的（2026-11-30）

這一段大部分在 Google 的網頁上設定，我看不到你的帳號，所以**沒辦法先替你測**。下面是我讀 Google 官方文件查到的，要你設定時對照：

| 問題 | 官方的說法 |
|---|---|
| 預算提醒會不會擋住花費？ | **不會**。「設定預算不會自動限制用量或花費」，只會寄信 |
| 怎樣才能真的封頂？ | 「要硬性限制某個 API 的用量，就把它**每天的配額**調低」。超過之後，那個 API 當天就不再回應 |
| 在哪裡設？ | 主控台 →「Google Maps Platform」→「配額」→ 選 API → 編輯 |
| 每天什麼時候重算？ | 美國太平洋時間半夜（台灣時間下午 4 點，夏令時間是 3 點） |
| 每天要設多少？ | 官方建議：**每月免費額度 ÷ 31**，這樣怎麼用都不會超過免費額度 |
| 免費額度 | 2025 年 3 月起，每個計費項目每月各自有：基本級（Essentials）1 萬次、進階級（Pro）5 千次、企業級（Enterprise）1 千次 |
| Gemini | AI Studio 沒綁帳單就是免費方案：有每分鐘、每天的次數上限，用完就不能用，**不會收錢** |

官方文件**沒寫**的：Places API (New) 每個功能「每天」那一行在主控台叫什麼名字。這要你打開配額頁自己看，步驟 15 有說怎麼找。

資料來源：[Places API 用量與計費](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing)、[Routes API 用量與計費](https://developers.google.com/maps/documentation/routes/usage-and-billing)、[計費類別](https://developers.google.com/maps/billing-and-pricing/pricing-categories)、[管理費用](https://developers.google.com/maps/billing-and-pricing/manage-costs)、[價格表](https://developers.google.com/maps/billing-and-pricing/pricing)

### 1. 學到的觀念

#### 三道防線

還是手搖飲店的現打果汁機：

| | 防線 | 像什麼 | 擋得住嗎 |
|---|---|---|---|
| 1 | 程式（第 2 段上）：要登入、每人每天 3 次、全站每天 5 次 | 店員看會員卡、記次數 | 擋得住大部分，但程式可能有漏洞 |
| 2 | **Google 每天的配額**（這一段） | 果汁機本身設定「一天最多打 161 杯」，到了就斷電 | **一定擋得住**，跟我們的程式無關 |
| 3 | 預算提醒（第 3 課設的 US$5） | 帳單快到 5 美元時，傳訊息給老闆 | 擋不住，只是通知 |

第 2 道才是真正的「保險絲」。萬一程式哪天寫錯、有人找到漏洞，Google 那邊到了上限就停，帳單不會爆。

#### 我們會用到哪些、每天上限多少

用官方的「每月免費額度 ÷ 31」算：

| 我們的功能 | Google 的 API ／ 方法 | 計費項目（等級） | 每月免費 | **每天上限** | 超過免費之後 |
|---|---|---|---|---|---|
| AI 找景點：每個景點查一次 | Places API (New)：Text Search | Text Search Pro（進階） | 5,000 | **161** | 每 1,000 次 $32（最貴） |
| 編輯頁打字找景點 | Places API (New)：Autocomplete | Autocomplete Requests（基本） | 10,000 | **322** | 每 1,000 次 $2.83 |
| 從 Google 加進景點池；拿照片前先查照片編號 | Places API (New)：Place Details | Place Details Pro（進階） | 5,000 | **161** | 每 1,000 次 $17 |
| 景點照片 | Places API (New)：Place Photo | Place Details Photos（企業） | 1,000 | **32** | 每 1,000 次 $7 |
| 交通時間 | Routes API：Compute Routes | Compute Routes Essentials（基本） | 10,000 | **322** | 每 1,000 次 $5 |
| 編輯頁、分享頁的地圖 | Maps JavaScript API | Dynamic Maps（基本） | 10,000 | **322** | 每 1,000 次 $7 |

幾個要注意的地方：

- **Text Search 最貴，也最容易用完**：AI 找一個城市，Gemini 列出幾個景點就查幾次。你資料庫裡每個城市 9～30 個，一個城市大約 20～30 次。第 2 段上的「全站每天 10 次」最多會用到 300 次，超過 161。所以這一段把全站上限改成 **5 次**（5 × 30 ≈ 150），跟 Google 的上限對齊。
- **照片的免費額度最少**：每天 32 張。面試官看一次搜尋結果、一個編輯頁，大概就用掉 10～20 張。超過之後照片拿不到，但網站不會壞：後端回 502，搜尋結果的卡片寫「照片載入失敗」，編輯頁景點池的小圖空著。先設 32、一塊錢都不花，之後真的不夠再調高（例如每天 64 張，最多一個月多花大約 7 美元）。
- **Place Details 一個方法有兩種用途**：「從 Google 加景點」是進階級；拿照片前查照片編號（只要 `photos` 欄位）是免費、不限次數的。但 Google 的配額是「每個**方法**」算一次，兩種都算在 Place Details 那一行，所以設 161 就同時管住兩個。

#### 上限設太低的代價

配額是硬的：到了就停，當天剩下的時間那個功能就不能用（照片不顯示、AI 找不到景點、地圖出不來）。設多少，就是在「一定不花錢」跟「功能一定能用」之間選。作品集流量很小，我們選**一定不花錢**；之後如果真的很多人來看，再看 Google 的用量報表調整。

### 2. 實作步驟

#### 步驟 13：全站上限改成 5 次

`backend/router/search.py`：

```python
SITE_DAILY_LIMIT = 10  # 整個網站每天最多派 AI 幾次
```

改成：

```python
SITE_DAILY_LIMIT = 5  # 整個網站每天最多派 AI 幾次（一個城市約 30 次 Text Search，5 × 30 < Google 每天上限 161）
```

#### 步驟 14：確認 Gemini 是免費方案

1. 打開 https://aistudio.google.com ，左邊找 **Billing**（帳單）或 **Projects**（專案）。
2. 看你那把金鑰所在的專案，方案寫的是 **Free**（免費）。

是 Free 就好，不用做別的：用完當天的次數，Gemini 就回錯誤，不會收錢。如果寫的是 **Tier 1** 之類（代表綁了帳單），先停下來跟我說。

#### 步驟 15：設每天的配額

1. 打開 https://console.cloud.google.com ，上方確認是 **`travel-scheduler`** 專案。
2. 左上選單 →「**Google Maps Platform**」→「**配額**」（Quotas）。
3. 上方有一個選 API 的下拉選單，一次選一個：**Places API (New)**、**Routes API**、**Maps JavaScript API**。
4. 每個 API 下面會列出很多行配額。找名稱裡有「**per day**」或「**每天**」的那幾行，對照下表，勾起來 →「**編輯**」→ 填數字 →「**提交要求**」：

| API | 找這個功能的「每天」那一行 | 填 |
|---|---|---|
| Places API (New) | Text Search（可能寫成 `SearchText`） | 161 |
| Places API (New) | Autocomplete | 322 |
| Places API (New) | Place Details（可能寫成 `GetPlace`） | 161 |
| Places API (New) | Place Photo（可能寫成 `GetPhotoMedia`） | 32 |
| Routes API | Compute Routes | 322 |
| Maps JavaScript API | 地圖載入（Map loads） | 322 |

- **把你看到的名字記下來（或截圖）**，回報給我，我寫進講義。
- 如果某個 API **只有「per minute（每分鐘）」，沒有每天的**：那一個先不要改，跟我說。每分鐘的上限擋不住一整天的總量，要另外想辦法。
- 改小通常馬上生效；改大有時候要等 Google 審核。

#### 步驟 16：檢查預算提醒

左上選單 →「**帳單**」→「**預算與快訊**」：

- 應該有第 3 課建的那一個：US$5，50%、90%、100% 寄信。
- 沒有的話，照第 3 課的步驟再建一次。

#### 步驟 17：整理金鑰

左上選單 →「**API 和服務**」→「**憑證**」。應該看得到這幾把：

| 金鑰 | 應用程式限制 | API 限制 |
|---|---|---|
| 後端用的（`backend/.env` 的 `MAPS_API_KEY`） | 無（第 4 段有了主機的固定 IP 再加） | **只有** Places API (New)、Routes API |
| 瀏覽器地圖用的（`frontend/.env.local`） | 網站：`http://localhost:3000/*`（第 5 段有了網域再加） | **只有** Maps JavaScript API |

- 比對方法：在清單上按「顯示金鑰」，看最後 4 個字，跟你在編輯器裡打開 `.env` 看到的最後 4 個字一樣不一樣。**不要**把金鑰貼給任何人，也不要貼到終端機。
- 如果多一把**對不上、也沒在用**的（第 7 課換金鑰時留下的舊的），刪掉它。用不到的金鑰留著，只是多一個外洩的機會。
- 如果某一把的 API 限制寫「無」（不限制），改成上表那樣。

#### 步驟 18：回報給我

做完之後，告訴我：

1. Gemini 是不是 Free。
2. 步驟 15 每個 API「每天」那一行的名字，和你填的數字（沒有每天那一行的也說一聲）。
3. 預算提醒還在不在。
4. 金鑰有幾把、有沒有刪掉舊的。

我會檢查程式（步驟 13），把你看到的名字寫進講義。

### 3. 這一段結束後

```
backend/router/search.py   ← 改：SITE_DAILY_LIMIT 改成 5
（其他都在 Google 的網頁上設定）
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| Google 每天的配額 | 沒有提到 | 每個會花錢的方法都設在免費額度內（每月免費 ÷ 31） |
| 額度用完 | 等 Google 回「用完了」（429）才在程式裡處理 | 程式先擋（第 2 段上），Google 再擋一次（這一段） |

### 📌 這一段的 3 個重點

1. **預算提醒只會寄信，每天的配額才會真的停**：要封頂，就把每天的配額調低。
2. **每天上限 ＝ 每月免費額度 ÷ 31**：怎麼用都不會超過免費額度。
3. **程式的上限要跟 Google 的上限對齊**：全站 5 次 × 每次約 30 次 Text Search，才不會超過 161。

#### 你的實作紀錄（2026-12-01）

- 步驟 13（程式）：`SITE_DAILY_LIMIT = 5`，跟教材一字不差；後端重開後正常。
- 步驟 14 Gemini：**Free**（免費方案），不會收錢。✅
- 步驟 15 每天的配額：不確定有沒有設好（主控台的名字沒有記下來）。
- 步驟 16 預算提醒：不確定還在不在。
- 步驟 17 金鑰：憑證頁有**兩把**。

網站還沒放上網路，現在只有自己用得到，所以 15～17 先不卡住。**第 4 段開放別人連進來之前，一定先跑一次「上線前檢查清單」**：

- [ ] Google Maps Platform → 配額：Places API (New) 的 Text Search 161、Autocomplete 322、Place Details 161、Place Photo 32；Routes API 322；Maps JavaScript API 322（都是「每天」那一行）
- [ ] 帳單 → 預算與快訊：有 US$5、50%／90%／100% 寄信的預算
- [ ] 憑證：兩把金鑰各是哪一把（後端、瀏覽器地圖），API 限制都對；後端那把加上主機固定 IP 的限制
