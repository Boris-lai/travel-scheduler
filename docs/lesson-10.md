# 第 10 課：部署

> **狀態**：第 1 段（升級 Next.js）✅ ／ 第 2 段上（程式的保護）✅ ／ 第 2 段下（Google Cloud 的上限）程式 ✅、Google 設定留到第 4 段上線前確認 ／ 第 3 段上（後端這一邊）✅ ／ 第 3 段下（前端、前門、記憶體）✅ ／ 第 4 段（開 Lightsail 主機、上線）⏳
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
| 5 | 網域＋HTTPS：買網域、指到主機、用 certbot 跟 Let's Encrypt 申請 HTTPS 憑證、設定自動更新；金鑰限制只能自己的網域用 | 到這段再買網域就好 |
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

---

## 第 3 段：打包成 Docker

到目前為止，網站是靠你電腦上開的 4 個終端機分頁在跑。主機上不會有人幫你開分頁，所以要把每個部分都包成 Docker 的**映像檔**，用一個指令全部一起開起來，還要能自己重開。

| | 做什麼 |
|---|---|
| **上** | 後端這一邊：後端、worker、資料庫遷移共用一個映像檔，加上 PostgreSQL、Redis，用 `docker-compose.prod.yml` 一起開；正式環境不印 SQL |
| 下 | 前端的映像檔、前門（Nginx），整個網站一起跑；量記憶體，決定 Lightsail 方案 |

## 第 3 段上：後端這一邊

### 開始前的測試結果（2026-12-01）

我先在另一份複製的專案測過（金鑰換成**假的**，所以觸發 AI 也不會花錢；專案名字另外取，不碰你的容器）：

| 測試 | 結果 |
|---|---|
| `docker compose -f docker-compose.prod.yml up -d --build` | 31 秒；映像檔 312 MB |
| `migrate` | 從空的資料庫跑完 11 個遷移檔（到 `eb686bfa04ce`），然後正常結束（`Exited (0)`） |
| `backend` | uvicorn 起來了，沒有 `--reload` |
| `worker` | `ready`；不是用最高權限跑，Celery 沒有出現「superuser」的警告 |
| 健康檢查、註冊、登入、建行程、我的行程、探索 | 都正常 |
| 沒登入搜京都（空的資料庫） | `need_login`：第 2 段上的保護也在 |
| 後端的記錄 | 0 句 SQL（`SQL_ECHO=false`） |
| 登入後搜高雄 | worker 收到工作 → 從容器裡搜尋 DuckDuckGo、抓文章都成功 → Gemini 因為假金鑰拒絕 → 工作標成失敗。整條路是通的 |
| Redis **重建**（刪掉容器、開新的）之後 | 還是登入狀態（資料在 volume 裡） |
| 對照：沒掛 volume 的 Redis 重建 | 資料不見了 |
| 記憶體 | backend 116 MB、worker 117 MB、PostgreSQL 54 MB、Redis 11 MB，合計約 300 MB |
| 你開發用的兩個容器 | 沒被動到 |

**對照實驗**（用另外一組丟掉也沒關係的 Redis）：正式環境的 Compose 檔如果**沒寫 `name`**，開起來時會把開發用的同名容器**重建**成正式環境的設定（`Recreate`）。加了 `name` 之後，兩邊各有自己的容器、網路、資料，互不影響。

### 1. 學到的觀念

#### 映像檔、容器：中央廚房和分店

| | 像什麼 | 是什麼 |
|---|---|---|
| `Dockerfile` | 食譜 | 怎麼做出映像檔：從哪個底開始、裝什麼、複製什麼、最後用什麼指令開 |
| 映像檔（image） | 中央廚房做好的**冷凍調理包** | 程式＋套件＋Python，全部包在一起，拿到哪裡都一樣 |
| 容器（container） | 分店把調理包**加熱、端上桌**的那一份 | 用映像檔開起來、正在跑的程式 |

同一個調理包，可以加熱好幾份。我們的後端映像檔就開了三種容器：

| 容器 | 指令 | 做什麼 |
|---|---|---|
| `migrate` | `alembic upgrade head` | 把資料表升到最新，**做完就結束** |
| `backend` | `uvicorn main:app ...` | 回應 API |
| `worker` | `celery ... worker` | 做 AI 找景點這種慢的工作 |

#### 先複製套件清單，再複製程式

```dockerfile
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY . .
```

Docker 一行一行做，每一行的結果會記下來（叫「層」）。下次重做時，前面沒變的層直接拿上次的結果。

- 你比較常改程式，很少改套件。先只複製 `pyproject.toml`、`uv.lock` 裝套件，之後只改程式時，「裝套件」那一層就直接拿上次的，幾秒就好。
- 如果一開始就 `COPY . .`，改一行程式，套件就要全部重裝一次。
- `--locked`：照 `uv.lock` 裝，版本跟你電腦上一模一樣；`uv.lock` 跟 `pyproject.toml` 對不上就直接失敗，不會偷偷裝別的版本。

#### Dockerfile 最後的 `ENV`：兩個環境變數

```dockerfile
ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1
```

`ENV` 設定環境變數，從這個映像檔開的容器都會有。行尾的 `\` 是「這一行還沒完，接下一行」。

**`PATH`：找指令的順序**。打 `uvicorn` 時，系統照 PATH 這張清單一個資料夾一個資料夾找，像照順序翻抽屜。uv 把 `uvicorn`、`celery`、`alembic` 裝在 `/app/.venv/bin`，原本的清單裡沒有這個抽屜。`"/app/.venv/bin:$PATH"` 是把它加到最前面（`$PATH` 是原本的清單，`:` 是分隔）。開發時打 `uv run uvicorn`、`.venv/bin/celery` 是同一件事。

**`PYTHONUNBUFFERED=1`：`print` 馬上送出**。在終端機裡，Python 每印一行就送一行；在 Docker 裡，輸出是送進記錄，Python 會先存進一個箱子，滿了（大約 8KB）或程式結束才一次送出。沒設的話，`docker compose logs` 看不到最新的訊息。

測過（用後端的映像檔）：

| 實驗 | 結果 |
|---|---|
| PATH 改回沒加 `.venv/bin` 的樣子，打 `uvicorn` | `uvicorn: not found` |
| `print` 一行字再等 20 秒，3 秒後看記錄 | 有設 `PYTHONUNBUFFERED=1`：看得到；沒設：**空的**，要等程式結束才出現 |

#### 在 Compose 裡，用「服務的名字」找彼此

```yaml
DATABASE_URL: postgresql+psycopg://travel:${POSTGRES_PASSWORD}@db:5432/travel_scheduler
REDIS_URL: redis://redis:6379/0
```

開發時，後端連 `localhost:5433`；在 Compose 裡，每個服務的名字（`db`、`redis`）就是它的網址，埠也是容器裡面的 `5432`、`6379`。資料庫、Redis 都**不用**開放埠到外面，只有同一組 Compose 裡的容器連得到，比較安全。

#### 誰先開、誰後開：`depends_on`

```
db（healthy） → migrate（跑完、成功結束） → backend、worker
redis（healthy） ─────────────────────────↗
```

- `healthcheck`：`pg_isready`、`redis-cli ping`，回答「真的可以連了嗎」。只看「容器開了」不夠：PostgreSQL 剛開的幾秒還不能連。
- `service_completed_successfully`：`migrate` 成功做完，`backend`、`worker` 才開。資料表還沒建好就開後端，第一個請求就會出錯。

#### 資料放在 volume

容器是可以丟掉的：更新程式時，會刪掉舊的容器、開新的。資料如果放在容器裡面，就跟著一起不見了（對照實驗測過）。`pgdata`、`redisdata` 是放在容器外面的 **volume**，容器重建也還在。

Redis 存的是登入的手環（session）、AI 次數、快取，所以也要掛 volume，不然每次更新，大家都被登出。

#### 密碼和金鑰：不進映像檔、不進 git

| 檔案 | 放什麼 | 誰會讀 |
|---|---|---|
| 專案最外層的 `.env` | `POSTGRES_PASSWORD`（資料庫密碼） | Compose：把 `${POSTGRES_PASSWORD}` 換成真的值 |
| `backend/.env.prod` | Gemini、Maps 金鑰；`SQL_ECHO=false`；`COOKIE_SECURE=false` | 後端、worker、migrate 容器 |

- `.dockerignore`：建映像檔時**不要**複製進去的檔案。`.env`、`.env.*` 都列在裡面，映像檔裡沒有任何密碼。
- `.gitignore`：多加一行 `.env.prod`。原本的 `.env` 只擋叫 `.env` 的檔案，`.env.prod` 是另一個名字，擋不到。
- `${POSTGRES_PASSWORD:?在專案最外層的 .env 設定 POSTGRES_PASSWORD}`：`:?` **不是註解**，是 Compose 的語法：「沒有這個值就停下來，顯示後面這段話」。格式是 `${變數名稱:?沒有的時候要顯示的錯誤訊息}`。有設定的時候，跟 `${POSTGRES_PASSWORD}` 讀到的值一模一樣；沒設定的時候，`${POSTGRES_PASSWORD}` 只會跳一行警告、用空白代替照樣開（資料庫開不起來，要自己翻記錄找原因），`:?` 則是一開始就停下，直接告訴你怎麼修（測過）。另一個很像的是 `${變數:-預設值}`（減號）：沒有就用預設值。密碼不能有預設值，所以用問號。
- `COOKIE_SECURE=false`：第 4 段先用 `http://IP` 上線。設成 `true` 的話，瀏覽器在 `http` 不會送回登入的手環，會一直登入不了。第 5 段有了 HTTPS 再改成 `true`。

#### `name: travel-prod`：跟開發用的分開

Compose 用「專案名字」分組，沒寫的話就用資料夾名字。`docker-compose.prod.yml` 跟開發用的 `docker-compose.yml` 在同一個資料夾，又都有 `db`、`redis`：不取名字，開正式環境時會把開發用的容器**換掉**（測過），開發用的後端就連不上資料庫了。

#### 正式環境的設定

| | 開發 | 正式 |
|---|---|---|
| uvicorn | `--reload`：存檔就重開 | 沒有：正式環境不會改程式 |
| SQL | 印出來（學習用） | `SQL_ECHO=false`：不印，記錄才看得到重要的東西 |
| worker | `--pool=solo`（Mac 的問題） | 一樣 `--pool=solo`：一次做一件，最省記憶體，作品集夠用 |
| 跑的身分 | 你自己 | `appuser`：不是最高權限，萬一程式被利用，能動的東西比較少 |
| 掛掉了 | 自己重開分頁 | `restart: unless-stopped`：Docker 自動重開；主機重開機也會自己開起來 |

### 2. 實作步驟

這一段只動後端和專案最外層，前端不用改。

#### 步驟 19：`backend/core/database.py` 讓「印 SQL」可以關掉

```python
# echo=True：學習用，把 SQLAlchemy 翻譯出來的 SQL 印在終端機
engine = create_engine(DATABASE_URL, echo=True)
```

換成：

```python
# echo：把 SQLAlchemy 翻譯出來的 SQL 印在終端機（學習用）。
# 沒設定就印；正式環境在 .env.prod 寫 SQL_ECHO=false 關掉，記錄才不會被 SQL 塞滿
SQL_ECHO = os.getenv("SQL_ECHO", "true") == "true"
engine = create_engine(DATABASE_URL, echo=SQL_ECHO)
```

沒設定 `SQL_ECHO` 就跟以前一樣印，所以你開發用的 `.env` 不用改。

#### 步驟 20：新增 `backend/Dockerfile`

檔名就叫 `Dockerfile`，沒有副檔名，放在 `backend` 資料夾：

```dockerfile
# 後端的映像檔：FastAPI（uvicorn）、worker（celery）、資料庫遷移（alembic）都用這一個
FROM python:3.13.18-slim-trixie

# uv：跟你電腦上同一版。從 uv 官方的映像檔，把執行檔複製過來就好
COPY --from=ghcr.io/astral-sh/uv:0.12.2 /uv /usr/local/bin/uv

WORKDIR /app

# 先只複製套件清單、裝套件。之後只改程式、沒改套件時，這一層直接用上次的結果，快很多
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

# 再複製程式（.dockerignore 列的東西不會被複製進來）
COPY . .

# 不用最高權限（root）跑：萬一程式有漏洞被利用，能動的東西比較少
RUN useradd --create-home appuser
USER appuser

# 指令先從 .venv 裡找（uvicorn、celery、alembic 都裝在那裡）；
# PYTHONUNBUFFERED：print 馬上送出，docker compose logs 才看得到
ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### 步驟 21：新增 `backend/.dockerignore`

```
.venv/
__pycache__/
.env
.env.*
.DS_Store
```

#### 步驟 22：新增 `docker-compose.prod.yml`

放在**專案最外層**（跟 `docker-compose.yml` 同一層）：

```yaml
# 正式環境：整個網站一起開（第 10 課）
# 開：docker compose -f docker-compose.prod.yml up -d --build
# name：專案名字。跟開發用的 docker-compose.yml 分開，容器、資料庫的資料都不會混在一起
name: travel-prod

services:
  db:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: travel
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?在專案最外層的 .env 設定 POSTGRES_PASSWORD}
      POSTGRES_DB: travel_scheduler
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U travel -d travel_scheduler"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    # 登入的手環（session）存在 Redis。資料放在 volume（redisdata），容器重建也不會不見；
    # appendonly：每個改動馬上記進硬碟，主機突然當機也只會掉一點點
    command: redis-server --appendonly yes
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

  # 資料庫遷移：開站前跑一次 alembic upgrade head，跑完就結束
  migrate:
    build: ./backend
    image: travel-backend
    env_file: ./backend/.env.prod
    environment:
      DATABASE_URL: postgresql+psycopg://travel:${POSTGRES_PASSWORD}@db:5432/travel_scheduler
      REDIS_URL: redis://redis:6379/0
    command: alembic upgrade head
    depends_on:
      db:
        condition: service_healthy

  backend:
    build: ./backend
    image: travel-backend
    restart: unless-stopped
    env_file: ./backend/.env.prod
    environment:
      DATABASE_URL: postgresql+psycopg://travel:${POSTGRES_PASSWORD}@db:5432/travel_scheduler
      REDIS_URL: redis://redis:6379/0
    # 不加 --reload：正式環境不會改程式，不用盯著檔案
    command: uvicorn main:app --host 0.0.0.0 --port 8000
    depends_on:
      migrate:
        condition: service_completed_successfully
      redis:
        condition: service_healthy
    ports:
      # 第 3 段上測試用：只有這台電腦連得到。第 3 段下有了前門（Nginx）就拿掉
      - "127.0.0.1:8001:8000"

  worker:
    build: ./backend
    image: travel-backend
    restart: unless-stopped
    env_file: ./backend/.env.prod
    environment:
      DATABASE_URL: postgresql+psycopg://travel:${POSTGRES_PASSWORD}@db:5432/travel_scheduler
      REDIS_URL: redis://redis:6379/0
    command: celery -A worker.tasks worker --loglevel=info --pool=solo
    depends_on:
      migrate:
        condition: service_completed_successfully
      redis:
        condition: service_healthy

volumes:
  pgdata:
  redisdata:
```

- `migrate`、`backend`、`worker` 都寫了 `build: ./backend` 和 `image: travel-backend`：三個用同一個映像檔。建的時候會出現三次「Built」，後兩次都是直接拿第一次的結果。
- `backend` 的 `ports` 只開給 `127.0.0.1`（你自己這台電腦），而且用 **8001**，不會跟開發用的 8000 打架。第 3 段下有了前門就拿掉。

#### 步驟 23：密碼、金鑰的檔案

**① `.gitignore`**：用編輯器打開專案最外層的 `.gitignore`，在 `.env` 那一行下面加一行：

```
.env.prod
```

**② 專案最外層的 `.env`**（資料庫密碼）：

先產生一個亂碼密碼：

```bash
cd ~/Desktop/travel-scheduler
openssl rand -hex 24
```

用編輯器在**專案最外層**（不是 `backend` 裡面）新增一個檔案，叫 `.env`，內容一行：

```
POSTGRES_PASSWORD=貼上剛剛那串亂碼
```

**③ `backend/.env.prod`**（後端用的）：在 `backend` 資料夾新增 `.env.prod`：

```
GEMINI_API_KEY=跟 backend/.env 裡的一樣
MAPS_API_KEY=跟 backend/.env 裡的一樣
SQL_ECHO=false
COOKIE_SECURE=false
```

金鑰用編輯器從 `backend/.env` 複製過來。`DATABASE_URL`、`REDIS_URL` **不用寫**：`docker-compose.prod.yml` 裡的 `environment` 會給。

**④ 確認 git 不會收進去**：

```bash
git check-ignore -v .env backend/.env.prod
git status
```

第一行要印出兩行，分別對到 `.gitignore` 的 `.env` 和 `.env.prod`。`git status` 裡應該看得到 `Dockerfile`、`.dockerignore`、`docker-compose.prod.yml`，**看不到** `.env`、`.env.prod`。

#### 步驟 24：在你的 Mac 上開正式環境，測試

確認 **Docker Desktop 有開**。這是「彩排」：在你電腦上開一套跟主機一樣的正式環境，用的是**另一個、全新的空資料庫**，不會動到開發用的資料。

**① 建映像檔、開起來**（第一次要下載 Python、PostgreSQL 這些，大約 1～3 分鐘）：

```bash
cd ~/Desktop/travel-scheduler
docker compose -f docker-compose.prod.yml up -d --build
```

**② 看每個容器的狀態**：

```bash
docker compose -f docker-compose.prod.yml ps -a
```

`migrate` 是 `Exited (0)`（做完、成功結束）；`db`、`redis` 是 `Up ... (healthy)`；`backend`、`worker` 是 `Up`。

**③ 看遷移有沒有跑完**：

```bash
docker compose -f docker-compose.prod.yml logs migrate
```

最後一行是 `Running upgrade dc5ba92ae679 -> eb686bfa04ce, add is_public to trips`。

**④ 用 API 文件測**：打開 http://127.0.0.1:8001/docs （用 `127.0.0.1`，不要用 `localhost`，原因在下面）：

1. `GET /health` → `{"status": "ok"}`
2. `POST /api/signup`：Email `prod@example.com`、密碼 `prodtest123`、名字隨便 → `201`
3. `GET /api/me` → 剛剛註冊的人
4. `POST /api/trips`：`{"title": "彩排行程", "days": 2}` → `201`
5. `GET /api/explore` → `[]`

用 `127.0.0.1` 是因為登入的手環（cookie）是**看網址的主機名稱**存的，不看埠。用 `localhost:8001` 登入，會蓋掉你開發網站（`localhost:3000`）的手環，回去開發網站就變成沒登入。

**不要**在這裡登入後搜資料庫沒有的城市：這裡用的是真的金鑰，會真的派 AI、花錢。

**⑤ 記錄裡沒有 SQL**：

```bash
docker compose -f docker-compose.prod.yml logs backend
```

只有 `INFO: ... "GET /health HTTP/1.1" 200 OK` 這種一行一行的請求，沒有 `SELECT`、`INSERT`。

**⑥ Redis 重建之後還是登入狀態**：

```bash
docker compose -f docker-compose.prod.yml up -d --force-recreate redis
```

回 `/docs` 再跑一次 `GET /api/me` → 還是剛剛註冊的人。

**⑦ 看記憶體**：

```bash
docker stats --no-stream
```

`travel-prod-...` 那幾個加起來大約 300 MB。

**⑧ 開發環境沒被動到**：

```bash
docker compose ps
```

開發用的 `travel-scheduler-db-1`、`travel-scheduler-redis-1` 還是 `Up`，開發網站（http://localhost:3000）照常能用。

**⑨ 關掉正式環境**：

```bash
docker compose -f docker-compose.prod.yml down
```

`down` 只刪容器，資料（volume）還在，下次 `up` 會接著用。**不要**加 `-v`：`-v` 會連資料庫的資料一起刪掉。在主機上打錯，正式網站的資料就沒了。

### 3. 這一段結束後的資料夾

```
travel-scheduler/
├── .env                       ← 新增：資料庫密碼（不進 git）
├── .gitignore                 ← 改：多一行 .env.prod
├── docker-compose.yml         ← 沒變：開發用（只有資料庫、Redis）
├── docker-compose.prod.yml    ← 新增：正式環境
└── backend/
    ├── .env.prod              ← 新增：正式環境的金鑰、設定（不進 git）
    ├── .dockerignore          ← 新增
    ├── Dockerfile             ← 新增
    └── core/database.py       ← 改：SQL_ECHO
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| Python | 3.10，`pip` ＋ `requirements.txt`，分兩階段建 | 3.13，`uv` ＋ `uv.lock`（`--locked`，版本跟開發時一模一樣） |
| 跑的身分 | 最高權限（root） | `appuser` |
| Compose 檔 | 一個基底檔 ＋ 開發、正式各一個覆寫檔 | 開發用的不動，正式環境另外一個完整的檔案，用 `name` 分開 |
| 資料表 | 資料庫第一次開的時候跑 `schema.sql`，之後改欄位要自己處理 | 每次開站前 `migrate` 跑一次 `alembic upgrade head` |
| Redis 的資料 | 沒有掛 volume，容器重建就不見 | 掛 volume ＋ `appendonly` |
| 映像檔在哪裡建 | GitHub Actions 建好，推到 GHCR，EC2 拉下來 | 先在主機上直接建（第 4 段），比較單純 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `Cannot connect to the Docker daemon` | Docker Desktop 沒開 | 打開 Docker Desktop |
| 最後一行是 `required variable POSTGRES_PASSWORD is missing a value`（前面會先有幾行 `variable is not set` 的警告） | 專案最外層沒有 `.env`，或放到 `backend` 裡了 | 步驟 23 ②：放在 `travel-scheduler/.env` |
| `env file .../backend/.env.prod not found` | `backend/.env.prod` 沒建，或檔名打錯 | 步驟 23 ③ |
| `migrate` 是 `Exited (1)`，記錄有 `password authentication failed` | 第一次開資料庫之後才改 `POSTGRES_PASSWORD`。PostgreSQL 只在**第一次**用這個密碼建帳號 | 彩排的資料還不重要：`docker compose -f docker-compose.prod.yml down -v` 把資料刪掉，再 `up`（**主機上不要這樣做**） |
| `migrate` 是 `Exited (1)`，記錄提到 `localhost` 或 `Connection refused` | 連資料庫的網址是 `localhost`：Compose 的 `environment` 少了 `DATABASE_URL`，用到 `.env.prod` 裡從開發複製來的 | 對照步驟 22；`environment` 會蓋過 `.env.prod` |
| `uv sync` 失敗：`The lockfile at uv.lock needs to be updated` | `pyproject.toml` 改過，`uv.lock` 沒跟著更新 | 在 `backend` 跑一次 `uv lock` |
| 開完彩排，開發用的後端連不上資料庫 | `docker-compose.prod.yml` 少了 `name: travel-prod`，把開發用的容器換掉了（測過） | 加上 `name`；開發用的 `docker compose up -d` 重開 |
| 回開發網站變成沒登入 | 在 `localhost:8001` 登入過，手環被蓋掉 | 開發網站重新登入；彩排用 `127.0.0.1:8001` |
| 開了正式環境，`docker compose ps` 卻只看到開發用的兩個 | 沒加 `-f`，讀的是預設的 `docker-compose.yml`（開發用的專案）。這正是 `name: travel-prod` 把兩組分開的效果 | `docker compose -f docker-compose.prod.yml ps -a`；想看全部用 `docker compose ls` 或 `docker ps` |
| 想關正式環境，結果開發網站連不上資料庫 | 打成 `docker compose down`（沒加 `-f`），關掉的是**開發用的**資料庫和 Redis（資料還在） | `docker compose up -d` 把開發用的開回來；關正式環境要 `docker compose -f docker-compose.prod.yml down` |
| `git status` 看得到 `.env.prod` | `.gitignore` 沒加，或加在同一行 | 步驟 23 ①：單獨一行 |

### 📌 這一段的 3 個重點

1. **一個映像檔，三種容器**：同一份後端程式，`migrate` 先升級資料表、做完就結束，`backend`、`worker` 才開（`depends_on`＋`healthcheck`）。
2. **在 Compose 裡用服務的名字找彼此**（`db`、`redis`），資料庫、Redis 不用開放到外面；資料放在 volume，容器重建也不會不見。
3. **密碼、金鑰不進映像檔、不進 git**：`.dockerignore`、`.gitignore` 兩邊都要擋；用 `name` 跟開發環境分開。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. `Dockerfile` 為什麼先 `COPY pyproject.toml uv.lock`、裝完套件，才 `COPY . .`？
2. 容器裡的後端，`DATABASE_URL` 為什麼寫 `@db:5432`，不是開發時的 `@localhost:5433`？
3. `migrate` 為什麼要單獨一個容器，而且 `backend` 要等它 `service_completed_successfully`？
4. Redis 為什麼也要掛 volume？它不是只放快取嗎？

<details>
<summary>點開看解答</summary>

1. Docker 會記住每一行的結果，前面沒變就直接用。你很常改程式、很少改套件：先裝套件，之後只改程式時，裝套件那一層直接拿上次的，幾秒就好。先 `COPY . .` 的話，改一行程式就要全部重裝。
2. 在容器裡，`localhost` 是**容器自己**，裡面沒有資料庫。同一組 Compose 的容器用服務的名字找彼此，`db` 就是資料庫那個容器；`5432` 是 PostgreSQL 在容器裡的埠，`5433` 只是開發時開放到你 Mac 上的埠。
3. 資料表要先升到最新，後端才能用。`migrate` 做完就結束，跟一直開著的 `backend` 不一樣，所以單獨一個；`service_completed_successfully` 讓後端等它**成功**做完才開，遷移失敗的話後端就不開，不會用錯的資料表回應。
4. Redis 不只放快取，還放**登入的手環**（session）和今天的 AI 次數。沒掛 volume 的話，每次更新程式重建容器，大家都被登出，AI 次數也歸零（對照實驗測過：資料不見了）。

</details>

#### 你的實作紀錄（2026-12-01）

- `Dockerfile`、`.dockerignore`、`docker-compose.prod.yml` 跟教材一字不差（第 12 行一開始少了 `:?…`，問過之後改回來了）。
- `database.py` 三行程式正確；上面那行註解還是舊的「`echo=True`：學習用」，建議改成新的，免得以後誤會成「永遠都印」。
- `.gitignore`：`.env.prod` 加在最後一行，git 擋得住（`git check-ignore` 對到第 5 行）；但最後**沒有換行**，建議補一個 Enter（10 月 `.env` 被 commit 就是這個原因）。
- 最外層 `.env`：`POSTGRES_PASSWORD` 48 個字（`openssl rand -hex 24`）。`backend/.env.prod`：兩把金鑰跟開發用的一樣、前後沒有空白；`SQL_ECHO=false`、`COOKIE_SECURE=false`。兩個檔案都不在 `git status` 裡。
- 彩排：`migrate` 正常結束、`db`／`redis` healthy、`backend`／`worker` 在跑；Redis 重建過（第 ⑥ 點）；最後用 `down` 關掉，`travel-prod_pgdata`、`travel-prod_redisdata` 兩個 volume 還在（沒有加 `-v`）。映像檔 312 MB，跟開始前測的一樣。
- 開發環境沒被動到，開發用的後端正常。
- 問過的地方，已經補進上面的觀念和常見踩雷：`ENV PATH`／`PYTHONUNBUFFERED` 在做什麼（附實驗）、`${…:?…}` 不是註解、`docker compose ps` 要加 `-f` 才看得到正式環境。

## 第 3 段下：前端、前門（Nginx）、記憶體

> 2026-12-02 決定：前門用 **Nginx**（業界最常見）。一開始用 Caddy 做過一次，Caddy 有了網域會自己申請 HTTPS，比較省事，之後有興趣可以另外學。換成 Nginx，第 5 段的 HTTPS 要多用 certbot 申請憑證、設定自動更新。

### 開始前的測試結果（2026-12-02）

我先在副本測過（金鑰都是**假的**，不會花錢）：

| 測試 | 結果 |
|---|---|
| `up -d --build`（第一次建前端） | 97 秒；前端映像檔 210 MB；7 個容器，`migrate` 正常結束 |
| 從前門 `http://localhost` 打首頁、`/api/explore` | 都是 200；回應標頭寫 `Server: nginx` |
| 後端的 8001 | 關掉了：外面只進得來 80 埠 |
| SSE 經過前門 | 心跳第 0、15、30 秒**即時**收到，沒有被存起來 |
| 開容器時把 `BACKEND_URL` 改成不存在的網址 | 還是轉得到後端：這個設定在**建映像檔時**就寫死了 |
| 瀏覽器從前門操作 | 顏色、字型正常；沒登入有提醒；註冊、建行程（直接跳到編輯頁）、分享連結變成 `http://localhost/share/…`、重新整理還是登入；登入後搜高雄 → 8 秒後「AI 找景點失敗了」經過前門送到瀏覽器（假金鑰，預期中的失敗）；沒有 500、主控台沒有錯誤（地圖的假金鑰不算） |
| 整站開著的記憶體 | worker 119、backend 111、frontend 50、PostgreSQL 28、Redis 11、Nginx 9，合計 **約 330 MB** |
| **建前端時**的記憶體 | `npm ci` 最高 340 MB；`npm run build` 最高 **約 1,270 MB** |
| 限制只能用 1GB 去建前端 | 在「Running TypeScript」那一步被系統砍掉（`OOMKilled`） |

**兩個 Nginx 的坑，都測過**：

| 實驗 | 結果 |
|---|---|
| 前端容器重建、換了位址，Nginx 沒重開 | **一直回 502**：Nginx 還在連舊的位址；重開 Nginx 才好 |
| 加上 `resolver 127.0.0.11 valid=10s;`，再做一次 | 第 3 秒起就是 200，Nginx 自己找到新位址 |
| 只把**一個檔案**掛進 Nginx 容器，在外面改它 | 容器裡看到的是**舊的、只剩一半**的檔案，`nginx -t` 失敗 |
| 改成掛**整個資料夾** | 改完，容器裡馬上看得到 |

### 1. 學到的觀念

#### 前門（反向代理）：百貨公司的服務台

```
瀏覽器 → Nginx（80 埠）→ 前端 Next.js（3000）→ 後端（8000）
                              └─ 頁面自己做   └─ /api 轉給後端
```

客人都從同一個大門進來，服務台再帶到對的櫃位：

- **只有 Nginx 開放到外面**。前端、後端、資料庫、Redis 都在裡面，外面連不到。
- 之後的 HTTPS（第 5 段）**只要在 Nginx 這裡設定**，後面的人都不用管。
- `/api` 還是交給前端轉（第 5 課的 rewrites），跟開發時一樣，所以 Nginx 只要一條規則：全部轉給前端。

#### 前端的映像檔：分兩段建

```dockerfile
FROM node:24.22.3-alpine AS build   ← 第一段：裝全部套件、npm run build
...
FROM node:24.22.3-alpine            ← 第二段：只拿建好的成品
COPY --from=build ... /app/.next/standalone ./
```

- 建的時候要全部的套件（包含 TypeScript、eslint 這些工具），`node_modules` 好幾百 MB；跑的時候只需要建好的成品。
- `output: "standalone"`：`next build` 會另外放一份「只有跑起來需要的東西」（`server.js` 和它真的用到的套件），第二段只複製這份＋瀏覽器要下載的 `static`、`public`。前端映像檔 210 MB，開著只用 50 MB。

#### 建的時候就決定的設定

`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` 和 `BACKEND_URL`，Next.js 在 `npm run build` 時就**寫進建好的程式裡**（測過：開容器時改 `BACKEND_URL`，沒有用）。所以：

- 它們要用 Dockerfile 的 `ARG`、Compose 的 `build.args` 給，不是 `environment`。
- **改了這兩個，要重新建**（`up -d --build`），重開容器不會變。
- 瀏覽器地圖的金鑰本來就會出現在網頁裡（第 7 課），寫進程式沒關係；後端的金鑰**不能**這樣做。

#### Nginx 的設定檔

```nginx
server {
    listen 80;              ← 聽 80 埠
    server_name _;          ← 什麼網址都接（第 5 段改成你的網域）
    server_tokens off;      ← 錯誤頁不寫出 Nginx 的版本
    resolver 127.0.0.11 valid=10s;
    set $frontend http://frontend:3000;
    location / {            ← 所有網址
        proxy_pass $frontend;        ← 轉給前端
        proxy_set_header ...;        ← 告訴前端「原本是誰、從哪個網址來的」
    }
}
```

- 每一行最後要有 `;`，區塊用 `{ }` 包起來。少了 `;`，Nginx 會拒絕開（`nginx: [emerg] ...`）。
- **`resolver` ＋ `set $frontend`**：Nginx 預設只在**開的時候**查一次 `frontend` 在哪，之後一直用同一個位址。更新網站時前端容器會重建、可能換位址，Nginx 就一直連到舊的，回 502（測過）。`resolver 127.0.0.11` 是 Docker 內建的通訊錄（DNS）；`proxy_pass` 用變數（`$frontend`），Nginx 才會每次去查，查到的位址只記 10 秒。
- **掛整個資料夾**（`./nginx:/etc/nginx/conf.d`），不要只掛 `default.conf` 一個檔案：只掛一個檔案時，在外面改它，容器裡可能還看著舊的（測過）。

#### SSE 經過 Nginx

Nginx 預設會把後面送來的回應先存起來再送（buffering），網路上常說 SSE 要特別設定。測過我們的設定：心跳是**即時**的。後端在第 4 課加的 `X-Accel-Buffering: no` 這個 header，就是寫給 Nginx 這類前門看的「這個回應不要存」，前端轉送時也有一路帶過來（測過）。

#### 記憶體：選 2GB

| | 需要 |
|---|---|
| 整站開著 | 約 330 MB |
| 在主機上建前端 | 約 1,270 MB（用 1GB 的限制建，被系統砍掉） |
| 主機的作業系統、Docker 本身 | 另外還要一些 |

更新網站時，舊的網站還在跑，同時在建新的前端：330 ＋ 1,270，再加上作業系統，接近 2GB。所以 **Lightsail 選 2GB 方案**，第 4 段再加一個 swap（拿硬碟當備用的記憶體）當保險。

（另一種做法是在自己電腦建好映像檔、上傳到映像檔倉庫，主機只負責下載來跑，1GB 就夠。原專案就是這樣：GitHub Actions 建、推到 GHCR。步驟比較多，我們先在主機上直接建。）

### 2. 實作步驟

#### 步驟 25：`frontend/next.config.ts`

整個換成：

```ts
import type { NextConfig } from "next";

// 前端把 /api/... 轉給誰。開發時是你電腦上的 uvicorn；
// 正式環境（Docker）建映像檔時給 http://backend:8000（Compose 裡後端的名字）
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // standalone：建好之後只留跑起來需要的檔案，Docker 映像檔比較小
  output: "standalone",
  // SSE 經過轉送時，壓縮會讓訊息被存起來、最後才一次送出，所以關掉
  compress: false,
  // 瀏覽器打 /api/... 到前端，由前端轉給後端
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
```

改了三個地方：最上面多了 `BACKEND_URL`；多了 `output: "standalone"`；`rewrites` 的 `destination` 改用 `BACKEND_URL`。開發時沒有設定 `BACKEND_URL`，就跟以前一樣轉給 `http://localhost:8000`，`npm run dev` 不受影響。

#### 步驟 26：新增 `frontend/Dockerfile`

```dockerfile
# 前端的映像檔，分兩段：
# 第一段「建」：裝全部套件、npm run build（工具很多、很大）
# 第二段「跑」：只拿建好的成品，映像檔小很多

# ---------- 第一段：建 ----------
FROM node:24.22.3-alpine AS build
WORKDIR /app

# 先只複製套件清單、裝套件（跟後端一樣：只改程式時，這一層直接用上次的）
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# 這兩個要在「建」的時候就知道：Next.js 會把它們寫進建好的程式裡
# NEXT_PUBLIC_GOOGLE_MAPS_API_KEY：瀏覽器地圖的金鑰
# BACKEND_URL：/api 要轉給誰（next.config.ts 用）
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
ARG BACKEND_URL
ENV NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_API_KEY \
    BACKEND_URL=$BACKEND_URL \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- 第二段：跑 ----------
FROM node:24.22.3-alpine
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# standalone：server.js 和它真的用到的套件；static、public：瀏覽器要下載的檔案
# --chown=node:node：檔案交給 node 這個使用者（不用最高權限跑）
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public

USER node
CMD ["node", "server.js"]
```

- `npm ci`：照 `package-lock.json` 裝，版本跟你電腦上一模一樣（跟後端的 `uv sync --locked` 一樣的意思）。
- `HOSTNAME=0.0.0.0`：讓 Next.js 接受從其他容器（Nginx）連進來的連線（Next.js 官方的 Docker 範例也這樣設）。
- `node` 是 Node 官方映像檔裡本來就有的使用者，不用自己建。

#### 步驟 27：新增 `frontend/.dockerignore`

```
node_modules/
.next/
.env*
.DS_Store
tsconfig.tsbuildinfo
```

`.env*` 會擋掉 `frontend/.env.local`：地圖金鑰改由 Compose 的 `build.args` 給，不從這個檔案進去。

#### 步驟 28：新增 `nginx/default.conf`

在**專案最外層**新增一個資料夾 `nginx`，裡面放 `default.conf`：

```nginx
# 前門：所有人都從這裡進來（80 埠），再轉給前端（Next.js）。/api 由前端再轉給後端
# 第 5 段有了網域，再加上 HTTPS（443 埠）
server {
    listen 80;
    server_name _;

    # 錯誤頁不要寫出 Nginx 的版本號（少給別人一點資訊）
    server_tokens off;

    # 用 Docker 內建的通訊錄（DNS，127.0.0.11）查 frontend 在哪裡，查到的結果只記 10 秒。
    # 更新網站時前端容器會重建、可能換位址；不這樣寫，Nginx 會一直連舊的位址，回 502
    resolver 127.0.0.11 valid=10s;
    set $frontend http://frontend:3000;

    location / {
        proxy_pass $frontend;
        proxy_http_version 1.1;

        # 把「原本連進來的是誰、用哪個網址」告訴後面的前端
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

#### 步驟 29：`docker-compose.prod.yml` 改兩個地方

**① 刪掉** `backend` 底下這三行（前門有了，不用再開 8001）：

```yaml
    ports:
      # 第 3 段上測試用：只有這台電腦連得到。第 3 段下有了前門（Nginx）就拿掉
      - "127.0.0.1:8001:8000"
```

**② 加上** `frontend`、`nginx`：在最下面 `volumes:` 的**上面**（`worker` 那一段的下面，空一行）加：

```yaml
  frontend:
    build:
      context: ./frontend
      # 建映像檔時就要給（Dockerfile 的 ARG）
      args:
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: ${NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:?在專案最外層的 .env 設定 NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}
        BACKEND_URL: http://backend:8000
    image: travel-frontend
    restart: unless-stopped
    depends_on:
      - backend

  # 前門：只有它開放到外面（80 埠）
  nginx:
    image: nginx:1.30.6-alpine
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      # 把整個 nginx 資料夾放進去，蓋掉 Nginx 預設的設定（掛資料夾，不要只掛一個檔案）
      - ./nginx:/etc/nginx/conf.d:ro
    depends_on:
      - frontend

```

<details>
<summary>改完的完整檔案（對照用）</summary>

```yaml
# 正式環境：整個網站一起開（第 10 課）
# 開：docker compose -f docker-compose.prod.yml up -d --build
# name：專案名字。跟開發用的 docker-compose.yml 分開，容器、資料庫的資料都不會混在一起
name: travel-prod

services:
  db:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: travel
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?在專案最外層的 .env 設定 POSTGRES_PASSWORD}
      POSTGRES_DB: travel_scheduler
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U travel -d travel_scheduler"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    # 登入的手環（session）存在 Redis。資料放在 volume（redisdata），容器重建也不會不見；
    # appendonly：每個改動馬上記進硬碟，主機突然當機也只會掉一點點
    command: redis-server --appendonly yes
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

  # 資料庫遷移：開站前跑一次 alembic upgrade head，跑完就結束
  migrate:
    build: ./backend
    image: travel-backend
    env_file: ./backend/.env.prod
    environment:
      DATABASE_URL: postgresql+psycopg://travel:${POSTGRES_PASSWORD}@db:5432/travel_scheduler
      REDIS_URL: redis://redis:6379/0
    command: alembic upgrade head
    depends_on:
      db:
        condition: service_healthy

  backend:
    build: ./backend
    image: travel-backend
    restart: unless-stopped
    env_file: ./backend/.env.prod
    environment:
      DATABASE_URL: postgresql+psycopg://travel:${POSTGRES_PASSWORD}@db:5432/travel_scheduler
      REDIS_URL: redis://redis:6379/0
    # 不加 --reload：正式環境不會改程式，不用盯著檔案
    command: uvicorn main:app --host 0.0.0.0 --port 8000
    depends_on:
      migrate:
        condition: service_completed_successfully
      redis:
        condition: service_healthy

  worker:
    build: ./backend
    image: travel-backend
    restart: unless-stopped
    env_file: ./backend/.env.prod
    environment:
      DATABASE_URL: postgresql+psycopg://travel:${POSTGRES_PASSWORD}@db:5432/travel_scheduler
      REDIS_URL: redis://redis:6379/0
    command: celery -A worker.tasks worker --loglevel=info --pool=solo
    depends_on:
      migrate:
        condition: service_completed_successfully
      redis:
        condition: service_healthy

  frontend:
    build:
      context: ./frontend
      # 建映像檔時就要給（Dockerfile 的 ARG）
      args:
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: ${NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:?在專案最外層的 .env 設定 NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}
        BACKEND_URL: http://backend:8000
    image: travel-frontend
    restart: unless-stopped
    depends_on:
      - backend

  # 前門：只有它開放到外面（80 埠）
  nginx:
    image: nginx:1.30.6-alpine
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      # 把整個 nginx 資料夾放進去，蓋掉 Nginx 預設的設定（掛資料夾，不要只掛一個檔案）
      - ./nginx:/etc/nginx/conf.d:ro
    depends_on:
      - frontend

volumes:
  pgdata:
  redisdata:
```

</details>

#### 步驟 30：最外層 `.env` 加地圖金鑰

用編輯器打開**專案最外層**的 `.env`，在 `POSTGRES_PASSWORD` 下面加一行（金鑰從 `frontend/.env.local` 複製）：

```
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=跟 frontend/.env.local 裡的一樣
```

#### 步驟 31：在你的 Mac 上彩排整個網站

**① 建、開**（第一次建前端大約 2 分鐘）：

```bash
cd ~/Desktop/travel-scheduler
docker compose -f docker-compose.prod.yml up -d --build
```

最後幾行會有 `npm warn deprecated eslint` 之類的警告，是開發工具的，不用管。

**② 看狀態**：

```bash
docker compose -f docker-compose.prod.yml ps -a
```

7 個：`migrate` 是 `Exited (0)`，`nginx`、`frontend`、`backend`、`worker` 是 `Up`，`db`、`redis` 是 `Up (healthy)`。

**③ 打開網站**：http://127.0.0.1 （**不用打埠號**，就是 80）

- 用 `127.0.0.1`，不要用 `localhost`：跟第 3 段上一樣，免得蓋掉開發網站（`localhost:3000`）的登入。
- 首頁的顏色、字型、會畫出來的路線都正常。

**④ 登入第 3 段上註冊的帳號**：`prod@example.com`、`prodtest123`（如果當時用了別的，就用你註冊的那一組）

- 資料在 volume 裡，`down` 再 `up` 也還在。「我的行程」看得到第 3 段上建的「彩排行程」。
- 點進去 → 編輯頁打得開 →「產生分享連結」→ 連結是 `http://127.0.0.1/share/…`。

**不要**在這裡登入後搜資料庫沒有的城市（這個資料庫是空的，搜什麼都會派 AI，用的是真的金鑰）。

**⑤ 地圖**：編輯頁的地圖會寫「Oops! Something went wrong」。這是正常的：瀏覽器地圖的金鑰只允許 `http://localhost:3000/*`（第 7 課設的），彩排的網址是 `http://127.0.0.1`。想看到地圖的話（可以跳過）：Google Cloud →「API 和服務」→「憑證」→ 瀏覽器地圖那把金鑰 →「網站」限制多加一行 `http://127.0.0.1/*` → 儲存，等幾分鐘再重新整理。

**⑥ SSE 經過前門是即時的**：

```bash
curl -N http://127.0.0.1/api/search/stream/test
```

馬上印出一行 `: heartbeat`，之後每 15 秒一行。看到兩、三行就按 `Ctrl + C`。

**⑦ 記憶體**：

```bash
docker stats --no-stream
```

`travel-prod-...` 那 6 個加起來大約 330 MB。

**⑧ 開發網站沒被動到**：http://localhost:3000 照常能用，還是登入狀態。

**⑨ 關掉**：

```bash
docker compose -f docker-compose.prod.yml down
```

（一樣不要加 `-v`。）

### 3. 這一段結束後的資料夾

```
travel-scheduler/
├── .env                       ← 改：多了 NEXT_PUBLIC_GOOGLE_MAPS_API_KEY（不進 git）
├── docker-compose.prod.yml    ← 改：拿掉 8001；多了 frontend、nginx
├── nginx/
│   └── default.conf           ← 新增：前門的設定
└── frontend/
    ├── .dockerignore          ← 新增
    ├── Dockerfile             ← 新增
    └── next.config.ts         ← 改：standalone、BACKEND_URL
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 前端映像檔 | 一段：`npm install`、`npm run build`、`npm start`，整包 `node_modules` 都在裡面 | 兩段：`npm ci` 建好，只留 standalone 的成品，用 `node` 使用者跑 |
| Nginx 怎麼轉 | `/api` 直接轉給後端（SSE 另外一段設定 `proxy_buffering off`）、`/docs` 也開放、圖片和 CSS 快取 30 天 | 全部轉給前端，`/api` 由前端轉（跟開發時一樣）；`/docs` 不開放 |
| 前端容器換位址 | 沒有 `resolver`：更新後可能一直 502，要重開 Nginx | `resolver 127.0.0.11` ＋ 變數，自己找到新位址（測過） |
| 映像檔在哪裡建 | GitHub Actions 建好、推到 GHCR | 在主機上直接建（所以選 2GB） |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 最後一行 `required variable NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is missing a value` | 最外層 `.env` 沒加 | 步驟 30 |
| `Bind for 0.0.0.0:80 failed: port is already allocated` | 80 埠被別的程式佔走 | `lsof -iTCP:80 -sTCP:LISTEN` 看是誰 |
| 剛開完打開網站是 `502 Bad Gateway` | 前端還在開（幾秒） | 等幾秒重新整理 |
| 更新前端之後一直 `502`，重開 Nginx 才好 | 少了 `resolver`、`set $frontend` 那兩行，或 `proxy_pass` 沒有用 `$frontend`（測過） | 對照步驟 28 |
| `nginx` 一直重開，記錄有 `nginx: [emerg] ...` | 設定檔打錯，最常見是少了 `;` 或 `}` | `docker compose -f docker-compose.prod.yml logs nginx` 看是第幾行 |
| 改了 `nginx/default.conf` 沒效果 | Nginx 還在用舊的設定 | `docker compose -f docker-compose.prod.yml restart nginx` |
| 改了 `.env` 的地圖金鑰，網站還是舊的 | 金鑰是建的時候寫進去的 | `up -d --build` 重新建 |
| 地圖「Oops! Something went wrong」 | 瀏覽器金鑰的網站限制沒有這個網址 | 步驟 31 ⑤（可以跳過） |
| 回開發網站變成沒登入 | 用 `localhost` 打開彩排網站 | 彩排用 `127.0.0.1` |
| 首頁打得開，但沒有顏色、字型 | `Dockerfile` 第二段少了複製 `.next/static` | 對照步驟 26 |

### 📌 這一段的 3 個重點

1. **前門（Nginx）**：只有它開放 80 埠，全部轉給前端；`resolver 127.0.0.11` 讓它在前端換位址後還找得到（不然會 502）。
2. **前端分兩段建、只留 standalone**：`NEXT_PUBLIC_*` 和 `BACKEND_URL` 是**建的時候**寫進去的，改了要 `--build`。
3. **建前端要約 1.3GB 記憶體**：1GB 的主機建不起來，所以選 2GB，第 4 段再加 swap。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼只有 Nginx 開放 80 埠，前端、後端都不開放到外面？
2. 前端映像檔為什麼分兩段建？
3. 改了最外層 `.env` 的地圖金鑰，`docker compose -f docker-compose.prod.yml restart frontend` 為什麼沒用？
4. Nginx 設定裡的 `resolver 127.0.0.11 valid=10s;` 拿掉會怎樣？

<details>
<summary>點開看解答</summary>

1. 大門只有一個，比較好管：HTTPS 只要在 Nginx 設定一次；後端、資料庫外面連不到，就不會被人直接亂打（例如繞過前端直接打 `/docs`）。
2. 建的時候要全部的套件和工具（好幾百 MB），跑的時候只需要建好的成品。第二段只複製 standalone 的成品，映像檔小、開著也只用 50 MB，主機的硬碟和記憶體都省。
3. 地圖金鑰是 `npm run build` 時寫進程式裡的，重開容器還是同一份建好的程式。要 `up -d --build` 重新建（測過：開容器時改設定沒有用）。
4. Nginx 只在開的時候查一次 `frontend` 的位址。更新網站時前端容器重建、換了位址，Nginx 還是連舊的，一直回 502，要手動重開 Nginx 才會好（測過）。

</details>

#### 你的實作紀錄（2026-12-02）

- `frontend/Dockerfile`、`frontend/.dockerignore`、`nginx/default.conf` 跟教材一字不差。
- `next.config.ts`：程式一樣；`rewrites` 上面的註解改成自己的寫法，多標了 3000、8000，意思正確。
- `docker-compose.prod.yml`：`frontend`、`nginx` 兩段一字不差。`backend` 的 8001 是**註解掉**，不是刪掉，效果一樣（埠真的關了，`127.0.0.1:8001` 連不到）。`worker` 下面那個空行多了 4 個空白，不影響。
- 最外層 `.env`：多了 `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`，跟 `frontend/.env.local` 的一樣（只比對、沒印出來）。
- tsc、eslint 都過；`docker compose config --quiet` 沒有錯誤。
- 彩排（你建過一次，我再開一次驗證）：
  - 7 個容器都對（`migrate` 是 `Exited (0)`）。
  - 首頁 200，CSS 也拿得到。
  - `Server` 標頭只有 `nginx`，沒有版本號；`/docs` 是 404。
  - 用 `prod@example.com` 登入成功，「彩排行程」還在。
  - SSE 一連上就收到 `: heartbeat`。
  - 前端重建之後，只有第 1 次 502（前端還在開），第 2 次就 200，不用重開 Nginx。
  - 6 個容器加起來大約 316 MB（前端 52 MB）。
  - 開發網站 `localhost:3000` 照常 200。
  - 最後用 `down` 關掉，沒有加 `-v`。
- 前端映像檔 210 MB。
