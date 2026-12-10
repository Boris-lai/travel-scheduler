# 第 10 課：部署

> **狀態**：第 1 段（升級 Next.js）✅ ／ 第 2 段上（程式的保護）✅ ／ 第 2 段下（Google Cloud 的上限）程式 ✅、Google 設定留到第 4 段上線前確認 ／ 第 3 段上（後端這一邊）✅ ／ 第 3 段下（前端、前門、記憶體）✅ ／ 第 4 段上（主機準備好）✅（Google 配額、預算提醒移到第 4 段下步驟 43）／ 第 4 段下（把網站放上去）✅（`http://52.196.225.127` 上線；AI 找景點加了重試；Google 配額、預算提醒都設好） ／ 第 5 段上（買網域、指到主機）✅ `travel-scheduler.dev` ／ 第 5 段下（HTTPS）✅ `https://travel-scheduler.dev` ／ 第 6 段（1）備份 ✅（還原演練待做）／ 第 6 段（2）監控 ✅ ／ 第 6 段（3）程式補強 ✅ ／ 第 6 段（4）示範資料 ✅（剩下的城市每天慢慢搜）／ 第 6 段（5）README：移到第 11 課之後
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

---

## 第 4 段：開 Lightsail 主機、上線

到第 3 段，整個網站在你的 Mac 上用一個指令就開得起來。這一段租一台雲端主機，把同一套東西放上去。

| | 做什麼 |
|---|---|
| **上** | 主機準備好：先跑「上線前檢查清單」；建主機、固定 IP、防火牆、SSH 金鑰；主機上更新系統、加 swap、裝 Docker。做完時，主機上還**沒有**我們的網站 |
| 下 | 把網站放上去：從 GitHub 拿程式、放 `.env`、正式環境專用的後端金鑰（只有主機的 IP 能用）、`up -d --build`、用 `http://IP` 打開、重開機測試、以後怎麼更新 |

## 第 4 段上：主機準備好

> 2026-12-02 決定：你的 AWS 帳號是**免費方案**（剩約 170 天、100 美元額度），Lightsail 只能選雪梨。免費方案到期帳號會自動關閉，作品集要長期放就一定要升級，所以**現在就升級到付費方案**，主機放東京（從台灣連比較快，之後也不用搬家）。

### 開始前查到的、測過的（2026-12-02）

AWS 和 Google 的網頁設定，我看不到你的帳號，**沒辦法先替你做**。下面是讀官方文件查到的：

| 問題 | 官方的說法 |
|---|---|
| 2GB 方案多少錢？ | 每月 **12 美元**（有 IPv4）：2 個 vCPU、2GB 記憶體、60GB SSD、每月 3TB 流量 |
| 有沒有免費？ | 價格頁只寫「可以免費開始用」，**沒寫**是哪些方案、幾個月。建主機時方案旁邊有標「免費」才算；**先當作每月 12 美元來準備** |
| 把主機「停止」會停止收費嗎？ | **不會**。「執行中」和「已停止」都會收費，要**刪除**才停 |
| 固定 IP 要錢嗎？ | 接在主機上不另外收費；**沒接在主機上超過 1 小時**，每小時收 0.005 美元 |
| 沒有固定 IP 會怎樣？ | 主機每次停止再開，公開的 IP 就會換 |
| 新主機的防火牆開了哪些？ | Ubuntu：22（SSH）、80（HTTP），都是任何 IP 都能連。IPv4、IPv6 **各有一份**防火牆 |
| SSH 只給自己的 IP 連，網頁版的 SSH 還能用嗎？ | 能：勾「Allow Lightsail browser SSH」 |
| 自己做的 SSH 金鑰能用嗎？ | 能，建主機時上傳**公鑰**。Lightsail 的文件只寫 `ssh-rsa`，所以用 **RSA** 金鑰 |
| 有哪些 Ubuntu？ | 「Ubuntu 24 和 22」，還沒有 26.04。用 **24.04 LTS** |
| 有台北嗎？ | AWS 有台北區域，但 **Lightsail 沒有**。用**東京**：離台灣近，流量額度是完整的 3TB（香港也有 Lightsail，但流量額度只有一半） |
| 帳號是「免費方案」會怎樣？ | 2025 年 7 月以後開的帳號，要選「免費方案」或「付費方案」，兩種都送 100 美元額度。免費方案滿 **6 個月**或額度用完，帳號就**自動關閉**，資料 90 天後永久刪除，不能延長。常見問題把「多個區域」列為升級後才有的功能 |
| 升級到付費方案會怎樣？ | 剩下的額度會繼續拿來抵之後的帳單；超過額度的部分開始收費；**不能降回**免費方案 |
| 付費方案擋得住花費嗎？ | 升級時可以設「每月支出限額」，最低 20 美元：到了上限，AWS 會**暫停**你的專案（2026-12-02 升級畫面上看到的） |

資料來源：[Lightsail 價格](https://aws.amazon.com/lightsail/pricing/)、[Lightsail 常見問題](https://aws.amazon.com/lightsail/faq/)、[方案規格](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-bundles.html)、[固定 IP](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-static-ip-addresses-in-amazon-lightsail.html)、[防火牆](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-firewall-and-port-mappings-in-amazon-lightsail.html)、[改防火牆規則](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-editing-firewall-rules.html)、[SSH 金鑰](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-ssh-in-amazon-lightsail.html)、[匯入金鑰 API](https://docs.aws.amazon.com/cli/v1/reference/lightsail/import-key-pair.html)、[作業系統](https://docs.aws.amazon.com/lightsail/latest/userguide/compare-options-choose-lightsail-instance-image.html)、[區域](https://docs.aws.amazon.com/lightsail/latest/userguide/understanding-regions-and-availability-zones-in-amazon-lightsail.html)、[Docker 裝在 Ubuntu](https://docs.docker.com/engine/install/ubuntu/)、[Docker 安裝後的設定](https://docs.docker.com/engine/install/linux-postinstall/)、[免費方案和付費方案](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html)、[AWS 免費方案常見問題](https://aws.amazon.com/free/faqs/)

我在你的 Mac 上**模擬主機**測過的：

| 測試 | 結果 |
|---|---|
| 從 GitHub **重新 clone** 你的專案，用主機的 CPU 架構（x86；你的 Mac 是 arm）建映像檔 | 後端 21 秒、前端 111 秒，都成功：要用到的檔案都有進 git |
| 用 x86 的映像檔開整個網站 | 7 個容器都對；首頁 200、註冊 201、SSE 心跳收得到、worker 開好 |
| 在 x86 的 Ubuntu 24.04 照 Docker 官方步驟安裝 | 成功：Docker 29.10.1、Compose v5.8.1；`docker` 群組裝好就有（不用自己建）；`git`、`openssl` 都有 |
| 只給 1.5GB 記憶體去建前端（2GB 主機扣掉作業系統） | **建得起來**，最高用到約 1.3GB。第一次部署不靠 swap 也夠；以後更新網站時舊網站還開著（再多 330 MB），那時 swap 才是保險 |
| 做一把 RSA 金鑰、寫 SSH 設定檔 | 設定檔讀得懂（用 `ssh -G` 對過） |

### 1. 學到的觀念

#### 租一台主機：Lightsail 的名詞

| 名詞 | 意思 | 我們選 |
|---|---|---|
| 執行個體（instance） | 租來的那台電腦 | 名字 `travel-scheduler` |
| 區域（Region） | 電腦放在哪個城市的機房 | 東京 |
| 藍圖（blueprint） | 開機時已經裝好什麼 | 只有作業系統：Ubuntu 24.04 LTS |
| 方案（plan） | 多大台 | 12 美元、2GB |

LTS ＝ 長期支援版，有好幾年的安全更新。

#### 固定 IP：店面的門牌

沒有固定 IP 的主機，像每次重開就換門牌的店。之後的網域（第 5 段）、Google 金鑰的 IP 限制（第 4 段下），都要寫門牌號碼，門牌一換就全部失效。接上固定 IP，主機怎麼重開都是同一個號碼。

#### 防火牆：兩扇門

| 門 | 埠 | 誰能進 |
|---|---|---|
| 大門 | 80（HTTP） | 所有人：網站本來就是要給人看的 |
| 員工通道 | 22（SSH） | **只有你家的 IP**，而且還要有鑰匙（SSH 金鑰） |

- 這個防火牆是 Lightsail 的，擋在主機**外面**。Docker 開的埠會**繞過** Ubuntu 自己的防火牆（ufw，Docker 官方文件寫的），所以我們**不用 ufw**，只用 Lightsail 這一層。
- IPv4、IPv6 都要顧到（新版介面把兩者放在同一條規則裡）。22 的 IPv4 改成只有你家；IPv6 的來源直接刪掉：你從 Mac 連，用的是 IPv4。
- 你家的 IP 可能會換（很多家用網路會）。換了 SSH 就連不上，到 Lightsail 改一下規則就好（常見踩雷有寫）。

#### SSH 金鑰：鎖和鑰匙

```
~/.ssh/travel-lightsail.pub   ← 公鑰：「鎖」，裝到主機上，別人看到沒關係
~/.ssh/travel-lightsail       ← 私鑰：「鑰匙」，只放在你的 Mac，不給任何人、不進 git
```

- 金鑰在你的 Mac 上做，鑰匙從頭到尾只在你的電腦。（Lightsail 也可以幫你做一把再讓你下載，但那樣 AWS 手上也有一份。）
- **密語（passphrase）**：鑰匙再加一道密碼：就算私鑰檔案被拿走，沒有密語也用不了。Mac 會把它存進「鑰匙圈」，只要打一次。
- SSH 設定檔 `~/.ssh/config` 幫主機取個小名 `travel`，以後只要打 `ssh travel`。

#### 兩個終端機：先看清楚在哪一台

| 提示字元長這樣 | 你在 |
|---|---|
| `你的名字@你的Mac ~ %` | 你的 Mac（zsh） |
| `ubuntu@ip-172-26-…:~$` | Lightsail 主機（bash） |

最常見的錯，就是指令打錯台（例如在 Mac 上打 `sudo apt …`）。下面每一步都會標 **【Mac】**、**【主機】** 或 **【網頁】**。

#### swap：拿硬碟當備用的記憶體

記憶體不夠時，Linux 把暫時用不到的東西搬到硬碟上的 swap，騰出記憶體。比記憶體慢很多，但程式**不會被系統砍掉**（OOM）。平常用不到，是「更新網站、同時在建前端」時的保險。

#### Docker：從 Docker 官方的來源裝

照 Docker 官方文件：先把 Docker 自己的套件來源加進 Ubuntu，再用 `apt` 裝。這樣裝到的是最新版，以後 `apt upgrade` 也會一起更新。

`docker` 群組：把 `ubuntu` 這個使用者加進去，打 docker 指令就不用每次 `sudo`。官方提醒：這個群組**等於 root 的權限**，所以只加自己。

### 2. 實作步驟

#### 步驟 32：上線前檢查清單【網頁】

你在第 2 段下要我上線前再提醒一次，就是現在。

**Google**（照第 2 段下的步驟 15～17）：

- [ ] **配額**：Places API (New) 的 Text Search 161、Autocomplete 322、Place Details 161、Place Photo 32；Routes API 322；Maps JavaScript API 322（都是「每天」那一行）
- [ ] **預算提醒**：US$5，50%／90%／100% 寄信
- [ ] **金鑰**：兩把各是哪一把；API 限制都對；用不到的刪掉

**後端那把先不要加 IP 限制**。原本的計畫是加上主機的 IP，但你 Mac 上開發也是用這一把，加了 IP 限制，開發就不能用了。第 4 段下會**另外開一把正式環境專用的**，只有主機的 IP 能用。

**AWS**（主機是按月收錢的，也要有提醒）：

- [ ] **升級到付費方案**：帳單和成本管理 → 左邊「免費方案」→「升級方案」（Upgrade plan）→ 看完說明 →「升級帳戶」（Upgrade account）。升級之後，剩下的額度還在，但**不能再降回**免費方案。
  - 升級時第 1 步會問「**每月支出限額**」：選 **$20.00（建議）**→「設定支出限額」。這是**真的會停**的上限（到了會暫停你的 AWS 專案），跟只會寄信的預算提醒不一樣。主機每月 12 美元，20 美元有餘裕。
  - 第 2 步「自訂支出增加時會發生的情況」：
    - **警示**：到上限的 50%、75%、90%（10、15、18 美元）會自動寄信。簡訊只支援美國的電話號碼，不用開。
    - **成本控制**：只勾「**停止新資源啟動**」（快到上限時不能再開新東西，已經在跑的主機不受影響）。「暫停閒置資源」「暫停主要成本來源」**不要勾**：流量小的作品集主機可能被當成閒置，或被當成最貴的那個而被暫停，網站就停了。
    - 按「儲存成本控制」。
  - 這樣 AWS 就有兩層：10／15／18 美元寄信 → 20 美元真的停。
- [ ] **帳號有開 MFA**（兩步驟驗證）：右上角帳號名稱 →「Security credentials」，看「Multi-factor authentication (MFA)」有沒有裝置。沒有的話照畫面加一個（手機的驗證器 App）。
- [ ] ~~AWS 預算提醒（Budgets）~~：**不用另外建了**。上面的支出限額已經會在 10／15／18 美元寄信。

（AWS 主控台如果是中文介面，按鈕的位置一樣，名字是翻譯過的。）

#### 步驟 33：做 SSH 金鑰【Mac】

```bash
ssh-keygen -t rsa -b 4096 -f ~/.ssh/travel-lightsail -C travel-lightsail
```

- `Enter passphrase`：打一個你記得住的密語，再打一次確認。打字時畫面**不會動**，是正常的。
- 會做出兩個檔案：`~/.ssh/travel-lightsail`（私鑰）、`~/.ssh/travel-lightsail.pub`（公鑰）。

把**公鑰**複製一份到桌面，等一下上傳比較好找（公鑰別人看到沒關係）：

```bash
cp ~/.ssh/travel-lightsail.pub ~/Desktop/
```

#### 步驟 34：建主機【網頁】

打開 https://lightsail.aws.amazon.com →「Create instance」：

1. **Instance location**：按「Change AWS Region and Availability Zone」→ 選 **Tokyo**（`ap-northeast-1`），Zone 用預設的。
2. **Platform**：**Linux/Unix**。
3. **Blueprint**：**Operating System (OS) only** → **Ubuntu 24.04 LTS**。
4. **SSH key pair**：「Change SSH key pair」→「Upload New」→ 選桌面的 **`travel-lightsail.pub`** → 名字填 `travel-lightsail`。
5. **Networking type**：**Dual-stack**（預設的那個）。不要選 IPv6-only：固定 IP 只能接在 dual-stack 的主機上。
6. **Size**：**$12 USD**（2 GB Memory、2 vCPUs、60 GB SSD）。旁邊有沒有寫免費，記下來告訴我。
7. **Identify your instance**：名字改成 `travel-scheduler`。
8. 其他的（自動快照、標籤）先不用動 →「**Create instance**」。

等 1～2 分鐘，狀態變成 **Running**。從這時候開始算錢（先從那 100 美元的額度扣；過幾天可以到「帳單和成本管理」看 Lightsail 的費用有沒有被額度抵掉）。

⚠️ 第 1 點如果**還是選不到東京**（只能選雪梨，或建的時候說額度不夠），先停下來跟我說，不要先建在雪梨。

上傳完，桌面那份公鑰可以刪了：

```bash
rm ~/Desktop/travel-lightsail.pub
```

#### 步驟 35：固定 IP【網頁】

點進主機 `travel-scheduler` →「**Networking**」分頁 →「Public IPv4 address」那一格右上角的「**Attach static IP**」：

1. 選「建立新的固定 IP」，名字填 `travel-scheduler-ip`。
2. 按建立／接上（Create／Attach）。

（另一條路：Lightsail 首頁最上面的「Networking」分頁 →「Create static IP」→ 區域選 Tokyo、Attach to 選 `travel-scheduler`。結果一樣。）

接上之後，「Public IPv4 address」那一格會**換成新的號碼**，旁邊標著固定 IP。記下**這個新的** IP（長得像 `13.xx.xx.xx`），後面會一直用到。接上之前顯示的那個是會變的，不要記那個。

⚠️ 固定 IP 一定要接在主機上。沒接著放超過 1 小時，就會開始收錢。

#### 步驟 36：防火牆【Mac】＋【網頁】

> 2026-12-09 起改了：為了讓 GitHub 自動部署，SSH（22）改回開給所有 IPv4，只靠金鑰登入，見[第 11 課第 4 段](lesson-11.md)。下面是當時的做法。

先查你家現在的 IP【Mac】：

```bash
curl -4 https://checkip.amazonaws.com
```

再到主機 `travel-scheduler` →「**Networking**」分頁【網頁】→ **SSH**（TCP 22）那一行 → 編輯，會跳出「**Edit rule**」視窗。

新版介面把 IPv4、IPv6 放在**同一條規則**裡，「Source IP addresses」下面每一列是一個來源：

| 視窗裡的位置 | 原本 | 改成 |
|---|---|---|
| 第一列（Preset：Anywhere IPv4） | `0.0.0.0/0`：全世界 | 右邊「IP address or CIDR range」刪掉 `0.0.0.0/0`，填剛剛查到的 IP（只填數字，例如 `203.0.113.25`，不用加 `/32`）。左邊 Preset 會變成自訂；沒變的話，從下拉選單選自訂那一項 |
| 第二列（Preset：Anywhere IPv6） | `::/0`：全世界 | 按這一列的「**Remove**」刪掉（你從 Mac 連用的是 IPv4） |
| Lightsail browser SSH client | 兩格都勾著，灰色不能改 | 勾「**Enable IPv4**」；「Enable IPv6」不用勾 |

最後按「**Update rule**」。

- 為什麼兩格原本是灰色？來源是「Anywhere」時本來就誰都能連，網頁版 SSH 當然也連得到，所以不用你選。改成只有你家的 IP 以後才能勾。
- 為什麼勾 IPv4？視窗裡寫著：dual-stack 主機要開 IPv4，網頁版 SSH 才能用；IPv6 是給 IPv6-only 主機的。我們在步驟 34 選的是 dual-stack。
- 做完回到 Networking 分頁核對：SSH 那一行的來源只剩你的 IP（加上 Lightsail browser SSH）；**HTTP**（TCP 80）不要動，維持所有人都能連。

HTTPS（443）第 5 段再開。

#### 步驟 37：SSH 設定檔、第一次連進去【Mac】

建一個設定檔，用 VS Code 打開：

```bash
touch ~/.ssh/config
chmod 600 ~/.ssh/config
open -a "Visual Studio Code" ~/.ssh/config
```

貼上這幾行（`HostName` 換成步驟 35 的固定 IP），存檔：

```
Host travel
    HostName 你的固定IP
    User ubuntu
    IdentityFile ~/.ssh/travel-lightsail
    IdentitiesOnly yes
    AddKeysToAgent yes
    UseKeychain yes
```

| 這一行 | 意思 |
|---|---|
| `Host travel` | 小名 |
| `User ubuntu` | Lightsail 上 Ubuntu 預設的使用者 |
| `IdentityFile` | 用哪一把鑰匙 |
| `IdentitiesOnly yes` | 只用這一把，不要把你其他的鑰匙（例如 GitHub 用的 `id_rsa`）一把一把拿去試 |
| `AddKeysToAgent`、`UseKeychain` | 密語存進 Mac 的鑰匙圈，之後不用再打 |

連進去：

```bash
ssh travel
```

- 第一次會問 `Are you sure you want to continue connecting (yes/no/[fingerprint])?` → 打 `yes`。這是把主機的「身分證」記到 `~/.ssh/known_hosts`，以後如果有人冒充這台主機，SSH 會警告你。
- 問密語 → 打步驟 33 的密語。
- 提示字元變成 `ubuntu@ip-172-26-…:~$`，就是進來了。

要離開主機、回到 Mac：打 `exit`。

#### 步驟 38：更新系統【主機】

```bash
sudo apt update
sudo apt upgrade -y
```

- 跑到一半如果跳出**紫色的畫面**（問要重開哪些服務），直接按 Enter。
- 第一次更新通常會更新到核心，重開一次：

```bash
sudo reboot
```

連線會斷掉。等 1 分鐘，【Mac】再 `ssh travel`。

#### 步驟 39：加 swap【主機】

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

| 指令 | 做什麼 |
|---|---|
| `fallocate -l 2G /swapfile` | 在硬碟上切一個 2GB 的檔案 |
| `chmod 600` | 只有 root 能讀寫（swap 裡可能有記憶體裡的東西，例如密碼） |
| `mkswap`、`swapon` | 把它變成 swap、開始用 |
| `tee -a /etc/fstab` | 寫進開機設定，重開機也會自動用 |

⚠️ 最後一行**只跑一次**：跑兩次，開機設定裡就會有兩行一樣的。

檢查：

```bash
free -h
```

`Swap:` 那一行的 total 是 `2.0Gi` 就對了。

#### 步驟 40：裝 Docker【主機】

照 [Docker 官方文件](https://docs.docker.com/engine/install/ubuntu/)。先一行一行貼：

```bash
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

下面這段**整段一起貼**（從 `sudo tee` 到最後的 `EOF`）：

```bash
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
```

它會把寫進去的內容印出來：`Suites:` 是 `noble`（24.04 的代號）、`Architectures:` 是 `amd64`，就對了。

```bash
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

把 `ubuntu` 加進 `docker` 群組。要**登出再登入**才會生效：

```bash
sudo usermod -aG docker $USER
exit
```

【Mac】再 `ssh travel` 進來，然後【主機】：

```bash
docker run --rm hello-world
```

印出 `Hello from Docker!` 就是裝好了。Ubuntu 上的 Docker 裝好就會開機自動啟動，不用另外設定。

#### 步驟 41：回報給我【主機】

```bash
lsb_release -ds
uname -m
free -h
swapon --show
docker --version
docker compose version
systemctl is-enabled docker
groups
```

把整段結果貼給我，再加上：

1. **固定 IP**：第 4 段下我要從外面測。IP 本來就是公開的，貼給我沒關係。
2. **步驟 32** 每一項的結果：Google 配額「每天」那一行的名字和數字、預算、金鑰幾把；AWS 的 MFA、升級和支出限額。
3. 建主機時，方案旁邊**有沒有寫免費**。

預期會看到：`Ubuntu 24.04.x LTS`、`x86_64`、Swap `2.0Gi`、`Docker version 29.x`、`Docker Compose version v5.x`、`enabled`，`groups` 裡有 `docker`。

### 3. 這一段結束後

```
你的 Mac
└── ~/.ssh/
    ├── travel-lightsail       ← 新增：私鑰（只在這裡）
    ├── travel-lightsail.pub   ← 新增：公鑰
    ├── config                 ← 新增：小名 travel
    └── known_hosts            ← 多一行：主機的身分證

Lightsail 主機（東京，Ubuntu 24.04，2GB）
├── 固定 IP、防火牆：80 所有人；22 只有你家
├── /swapfile                  ← 2GB swap
└── Docker、Docker Compose

travel-scheduler 專案：這一段沒有改
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 主機 | EC2，資料庫另外租 RDS | 一台 Lightsail，資料庫也在 Docker 裡 |
| 映像檔在哪裡建 | GitHub Actions（x86）建好、推到 GHCR，主機只負責下載 | 主機上直接建（所以要 2GB ＋ swap） |
| 怎麼連主機 | GitHub Actions 用 SSH 自動連（私鑰存在 GitHub Secrets） | 你自己用 SSH 連，私鑰只在你的 Mac |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `ssh travel` 停很久，最後 `Operation timed out` | 你家的 IP 換了，防火牆不認得；或 `HostName` 打錯 | 再跑一次 `curl -4 https://checkip.amazonaws.com`，到 Lightsail 改 SSH 那一行。急的話，用 Lightsail 網頁上的「Connect using SSH」 |
| `Permission denied (publickey)` | `User` 打錯、`IdentityFile` 路徑錯，或上傳的不是 `travel-lightsail.pub` | 對照步驟 37；`ssh -v travel` 看它拿哪一把鑰匙 |
| 上傳公鑰時說格式不對 | 選到私鑰（沒有 `.pub` 的那個） | 選 `travel-lightsail.pub` |
| `WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!` | 同一個 IP 換了一台主機（例如你刪掉重建） | **確定是你自己重建的**，才跑 `ssh-keygen -R 你的固定IP`，再連一次 |
| `zsh: command not found: apt` | 在 Mac 上打了主機的指令 | 看提示字元，先 `ssh travel` |
| `permission denied while trying to connect to the docker API` | 加進 `docker` 群組之後，沒有重新登入 | `exit`，再 `ssh travel` |
| `grep swapfile /etc/fstab` 出現兩行 | 步驟 39 最後一行跑了兩次 | 跟我說，一起改 |
| 帳單比預期多 | 有沒接主機的固定 IP，或多開了主機 | 到 Lightsail 首頁檢查。不用的主機要**刪除**（停止還是會收錢） |
| 建主機時只能選雪梨（或某一個區域） | 帳號還在免費方案；或是新帳號在那個區域的額度是 0 | 確認步驟 32 已經升級；升級了還是不行，跟我說（可以開 AWS 支援案件，「Account and billing」這一類不用錢） |

### 📌 這一段的 3 個重點

1. **防火牆**：80 給所有人；22 只給你家的 IP，而且還要有私鑰。Docker 會繞過 ufw，所以只靠 Lightsail 的防火牆。
2. **私鑰只在你的 Mac**；打指令前先看提示字元，確定在哪一台。
3. **主機停止還是會收錢，固定 IP 沒接也會收錢**：不用就「刪除」；升級時設好每月支出限額（20 美元，到了會暫停）。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼要固定 IP？不設會怎樣？
2. 公鑰和私鑰，哪一個放到主機上？哪一個不能離開你的 Mac？
3. 為什麼主機上不開 ufw，只用 Lightsail 的防火牆？
4. 為什麼不直接在現在的後端金鑰加上主機 IP 的限制，而是另外開一把？

<details>
<summary>點開看解答</summary>

1. 沒有固定 IP，主機停止再開 IP 就會換：網域（第 5 段）指到舊的 IP、Google 金鑰的 IP 限制也對不上，網站就打不開、找不到景點。
2. 公鑰（`.pub`，鎖）放主機上；私鑰（鑰匙）只在你的 Mac。誰拿到私鑰（加上密語），誰就能進你的主機。
3. Docker 開的埠會繞過 ufw（Docker 官方文件寫的），開了 ufw 也擋不住 Docker 的 80 埠，反而會讓人以為有擋。Lightsail 的防火牆在主機外面，Docker 繞不過去。
4. 你 Mac 上開發也是用這一把。加了「只有主機 IP 能用」，你在家開發時打 Google 就會被拒絕。分開兩把：正式環境那把鎖住主機 IP，外洩了別人也用不了；開發那把留在你的 Mac。（正式環境那把在第 4 段下才做：步驟 43 ③ 在 Google Cloud 建金鑰、鎖 IP；步驟 44 放進主機的 `backend/.env.prod`。）

</details>

#### 你的實作紀錄（2026-12-03）

- 步驟 36 防火牆：Lightsail 的介面改版了（IPv4、IPv6 放在同一個「Edit rule」視窗），講義已經照新介面改寫。
- 步驟 41 主機檢查，8 項都跟預期一樣：Ubuntu 24.04.5 LTS、x86_64、記憶體 1.9Gi、Swap 2.0Gi（`/swapfile`）、Docker 29.10.1、Compose v5.8.1、`enabled`、`groups` 有 `docker`。
- `/etc/fstab` 只有一行 `/swapfile none swap sw 0 0`：重開機也會自動用 swap。
- 固定 IP：`52.196.225.127`。
- AWS：帳號已升級到付費方案，每月支出限額 20 美元。MFA 沒有回報。
- Google：金鑰兩把。**配額、預算提醒還不確定**，移到第 4 段下步驟 43，**開站之前一定要做完**。

---

## 第 4 段下：把網站放上去

主機準備好了，這一段把網站放上去：從 GitHub 拿程式、把祕密（`.env`）傳過去、開站，最後用 `http://52.196.225.127` 打開。

### 開始前查到的、測過的（2026-12-03）

| 問題 | 結果 |
|---|---|
| 主機怎麼拿到程式？ | 你的 GitHub 專案是**公開的**，主機直接 `git clone`，不用帳號密碼。Mac 上的程式都已經 push 了（`main` 跟 GitHub 上一樣） |
| 專案是公開的，會不會有金鑰外洩？ | 查過 git 的**全部歷史**：沒有任何 `.env` 檔被 commit 過，也找不到 Google 金鑰（`AIza` 開頭）的字串 |
| `.env` 會不會被打包進映像檔？ | 不會：`backend/.dockerignore` 排除了 `.env`、`.env.*`，`frontend/.dockerignore` 排除了 `.env*` |
| 程式裡有沒有寫死 `localhost`？ | 沒有。前端把 `/api` 轉給 `http://backend:8000`（Compose 裡後端的名字）；登入的 cookie 只看 `COOKIE_SECURE` |
| 後端金鑰能不能設成只有主機能用？ | 能。Google 的文件寫：伺服器呼叫的 API（Places、Routes）用「IP 位址」限制，填的 IP 要跟 **Google 看到的來源 IP** 一樣 |
| 主機連 Google 時，Google 看到的是哪個 IP？ | 應該是固定 IP。步驟 42（主機上）、步驟 45（後端容器裡）各查一次 |
| 瀏覽器地圖的金鑰能填 IP 嗎？ | Google 文件的例子都是網域，**沒寫**能不能填 IP。先試試看；不行的話地圖會顯示「Oops」，其他功能不受影響，第 5 段有了網域就解決 |
| 哪些功能**不用登入**也會用到 Google 的額度？ | 交通時間（`/api/legs/estimate`，每查一次就打一次 Routes）、景點照片（`/api/destinations/{id}/photo`，每次都打 Place Photo）。兩個都**沒有快取、沒有次數上限**（分享頁沒登入也要看得到照片，所以本來就是公開的） |

資料來源：[Google Maps Platform 金鑰安全指南](https://developers.google.com/maps/api-security-best-practices)、[Places API (New) 設定金鑰](https://developers.google.com/maps/documentation/places/web-service/get-api-key)、[幫 API 金鑰加限制](https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys)

### 1. 學到的觀念

#### 程式和祕密，分開送到主機

| | 是什麼 | 怎麼到主機上 |
|---|---|---|
| 程式 | `backend/`、`frontend/`、`nginx/`、`docker-compose.prod.yml`… | GitHub → `git clone`（以後用 `git pull`） |
| 祕密 | 最外層 `.env`、`backend/.env.prod`（資料庫密碼、金鑰） | **不進 git**。用 `scp` 從你的 Mac 直接傳到主機 |

像開分店：菜單（程式）公開貼在網路上，誰都能看；保險箱密碼（祕密）由老闆親手交給店長。

`scp` 就是「用 SSH 傳檔案」，一樣看得懂 `~/.ssh/config` 裡的小名 `travel`，用的是同一把鑰匙。

#### 後端兩把金鑰：開發用一把、正式環境用一把

| 金鑰 | 放在哪裡 | 應用程式限制 |
|---|---|---|
| 開發用（原本那把） | Mac 的 `backend/.env`、`backend/.env.prod` | 無（你家的 IP 會換，沒辦法鎖） |
| **正式環境用（新的）** | **主機上**的 `backend/.env.prod` | 只有 `52.196.225.127` 能用 |

正式環境那把就算外洩了（例如被印在記錄裡讓人看到），別人拿到自己的電腦上用，Google 也會拒絕。

#### 開站之前，先裝好 Google 的保險絲

第 2 段下的三道防線裡，第 1 道（程式：要登入、每天有上限）只管 **AI 搜尋**。上面查到，**交通時間、照片不用登入，也沒有次數上限**。網站一開，任何人都能一直呼叫這兩個網址，包括到處掃 IP 的機器人。每呼叫一次，就用掉一次 Google 的額度。

真的能封頂的只有 **Google 每天的配額**：到了就停，最壞的情況是當天照片、交通時間出不來，**不會收錢**。所以步驟 43 把配額跟新金鑰一起做，**做完才開站**（步驟 45）。

（程式這邊也可以補：交通時間、照片加快取或次數上限。網站先上線，第 6 段收尾時再看要不要做。）

#### 重開機自己回來：兩個開關

| 開關 | 在哪裡 | 作用 |
|---|---|---|
| Docker 開機自動啟動 | 第 4 段上：`systemctl is-enabled docker` 是 `enabled` | 主機重開機後，Docker 自己啟動 |
| `restart: unless-stopped` | `docker-compose.prod.yml` 裡每個一直開著的服務 | Docker 一啟動，就把容器開回來；容器當掉也會自己重開 |

兩個少一個，重開機之後網站就不會回來。`migrate` 沒有寫 `restart`：它跑完就結束，不用重開。

#### `http://IP` 還沒有加密

現在是 `http`，帳號密碼在網路上是**明碼**傳送的（例如在咖啡店的 Wi-Fi 上，有機會被別人看到）。第 5 段加了 HTTPS 才會加密。在那之前：

- 測試用的帳號，**不要用你在別的地方用過的密碼**。
- 網址先不要給別人，第 5 段之後再放進履歷。

### 2. 實作步驟

#### 步驟 42：從 GitHub 拿程式【主機】

```bash
cd ~
git clone https://github.com/Boris-lai/travel-scheduler.git
cd travel-scheduler
git log --oneline -1
```

最後一行跟你 Mac 上 `git log --oneline -1` 印出來的一樣，就對了。

再查主機連出去時，別人看到的 IP：

```bash
curl -4 https://checkip.amazonaws.com
```

印出 `52.196.225.127` 就對了。Google 看到的就是這個 IP，下一步的新金鑰就鎖這個 IP。

#### 步驟 43：上線前檢查＋新的後端金鑰【網頁】

打開 https://console.cloud.google.com ，上方確認是 **`travel-scheduler`** 專案。

**① 每天的配額（一定要做完，才能進步驟 45）**

照第 2 段下的步驟 15：左上選單 →「**Google Maps Platform**」→「**配額**」，一次選一個 API，找「**每天**」（per day）那一行：

| API | 哪一行 | 數字 |
|---|---|---|
| Places API (New) | `SearchTextRequest per day`（2026-12-03 看到的名字；原本是 75,000） | 161 |
| Places API (New) | Autocomplete（應該是 `AutocompletePlacesRequest per day`） | 322 |
| Places API (New) | Place Details（應該是 `GetPlaceRequest per day`） | 161 |
| Places API (New) | Place Photo（應該是 `GetPhotoMediaRequest per day`） | 32 |
| Routes API | Compute Routes | 322 |
| Maps JavaScript API | 地圖載入（Map loads） | 322 |

這一頁怎麼看：每一行是「名字｜配額｜**上限**｜用了幾 %｜目前用量」。第三欄的數字（例如 75,000）就是現在每天的上限，這是 Google 給的預設值，比免費額度高很多，所以要改小。一個 API 有 30 行左右，大部分我們用不到：在瀏覽器按 ⌘F 搜尋 `per day`，只看「每天」的那幾行；`per minute`、`per minute per user` 都不用動。

- 已經是表上的數字：不用改。不是的話：那一行最右邊的 **⋮** →「**編輯配額**」（或勾左邊的方框，再按上方的「編輯」）→ 填數字 →「提交要求」。
- **截圖，或把名字和數字記下來**，回報給我。
- 找不到「每天」那一行：先停在這裡，跟我說。

**② 預算提醒**：要有一個 US$5、50%／90%／100% 寄信的預算。

- 預算在 **Google Cloud 的「帳單」**（Cloud Billing）裡，**不是**「Google 地圖平台」左邊的「帳單」：那一頁是地圖的定價方案（Starter／Essentials／Pro／即付即用），沒有預算。
- 最快的找法：最上面的搜尋列打「**預算**」。2026-12-03 的介面叫「**帳單 → 費用控管 → 預算和上限**」（以前叫「預算與快訊」）。
- 地圖平台的方案維持「**即付即用**」（已選取），不要按 Starter 那些的「選取」：那些是每個月固定付錢的訂閱。

頁面中間只有一張「設定預算……」的卡片和「**新建**」按鈕，就代表**一個預算都沒有**，要建一個。先看左上「帳單帳戶」是不是你專案用的那個，再按「新建」：

| 畫面 | 填 |
|---|---|
| 範圍 | 名稱：`travel-scheduler-5usd`；時間範圍：**每月**；專案、服務：**全部**（預設） |
| 金額 | 預算類型：**指定金額**；目標金額：**5**（US$） |
| 動作（門檻規則） | **50%、90%、100%**，觸發條件選「**實際**」；勾「以電子郵件通知帳單管理員和使用者」 |

最後按「**完成**」。畫面跟上表不完全一樣的話，照意思填。如果看到會「自動停用」或「停止服務」的選項，**先不要開**，截圖問我。

**③ 正式環境專用的後端金鑰**：左上選單 →「**API 和服務**」→「**憑證**」→「**建立憑證**」→「**API 金鑰**」：

| 欄位 | 填 |
|---|---|
| 名稱 | `travel-prod-backend` |
| 應用程式限制 | **IP 位址** → 新增 `52.196.225.127` |
| API 限制 | **限制金鑰** → 只勾 **Places API (New)**、**Routes API** |

- 如果建立的畫面上沒辦法設限制：先建好，再到清單上按這把金鑰的名字進去設定 →「儲存」。
- 建好後畫面會顯示金鑰：先複製起來，步驟 44 要貼到主機上。除了主機上的 `backend/.env.prod`，**不要**貼到終端機、聊天或任何檔案裡。

**④ 瀏覽器地圖那把**：在清單上按它的名字進去 →「網站」限制**新增**一行 `http://52.196.225.127/*` → 儲存。原本的 `http://localhost:3000/*` 留著，開發還要用。

Google 說，金鑰的設定改了以後**最多要 5 分鐘**才生效。

#### 步驟 44：把祕密放到主機上【Mac】＋【主機】

【Mac】（開一個新的終端機分頁，在 Mac 上跑；一行一行貼）：

```bash
cd ~/Desktop/travel-scheduler
scp .env travel:travel-scheduler/.env
scp backend/.env.prod travel:travel-scheduler/backend/.env.prod
```

- 每一行都會印出檔名和 `100%`。
- `travel:travel-scheduler/.env`：冒號前面是主機的小名，後面是主機上的路徑（從 `ubuntu` 的家目錄算起）。

【主機】：

```bash
cd ~/travel-scheduler
chmod 600 .env backend/.env.prod
nano backend/.env.prod
```

`chmod 600`：只有 `ubuntu` 自己能讀寫這兩個檔案。

`nano` 是主機上的文字編輯器，把 `MAPS_API_KEY` 換成新的那把：

1. 用方向鍵移到 `MAPS_API_KEY=` 那一行。
2. `Ctrl + K`：刪掉整行。
3. 打 `MAPS_API_KEY=`，然後 ⌘V 貼上步驟 43 ③ 的新金鑰（`=` 的前後都不要有空白）。
4. `Ctrl + O` → Enter：存檔。`Ctrl + X`：離開。

檢查（只會印出名字，不會印出金鑰）：

```bash
cut -d= -f1 .env backend/.env.prod
grep -E "SQL_ECHO|COOKIE_SECURE" backend/.env.prod
ls -l .env backend/.env.prod
grep MAPS_API_KEY backend/.env.prod | tail -c 5
```

| 指令 | 應該看到 |
|---|---|
| `cut` | `POSTGRES_PASSWORD`、`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`、`GEMINI_API_KEY`、`MAPS_API_KEY`、`SQL_ECHO`、`COOKIE_SECURE`（有註解行的話也會印出來，沒關係） |
| `grep` | `SQL_ECHO=false`、`COOKIE_SECURE=false` |
| `ls -l` | 兩個都是 `-rw-------` |
| `tail -c 5` | 金鑰的**最後 4 個字**：要跟 Google 憑證清單上 `travel-prod-backend` 那把的最後 4 個字一樣（不一樣就是還沒換到新的） |

資料庫密碼用的是 Mac 彩排時那一個：資料庫沒有開任何埠到外面，外面連不到，用同一個沒關係。

#### 步驟 45：開站【主機】

先確認步驟 43 ① 的配額做完了，再跑：

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

第一次要下載基礎映像檔、建映像檔，大約 3～10 分鐘（前端最久）。跑完之後：

```bash
docker compose -f docker-compose.prod.yml ps -a
```

| 容器 | 應該是 |
|---|---|
| db、redis | `Up …(healthy)` |
| migrate | `Exited (0)` |
| backend、worker、frontend、nginx | `Up` |

再從**後端容器裡**查連出去的 IP（整行一起貼）：

```bash
docker compose -f docker-compose.prod.yml exec backend python -c "import urllib.request; print(urllib.request.urlopen('https://checkip.amazonaws.com').read().decode())"
```

印出 `52.196.225.127`，就代表 Google 看到的 IP 跟新金鑰的限制對得上。

#### 步驟 46：從外面打開【Mac】＋【瀏覽器】

【Mac】：

```bash
curl -I http://52.196.225.127
```

第一行是 `HTTP/1.1 200 OK`，還有一行 `Server: nginx`（沒有版本號）。

瀏覽器打開 `http://52.196.225.127`，照順序試。主機上的資料庫是**全新的**：Mac 上的帳號、景點、行程都不在這裡（第 6 段再放示範資料）。

| | 做什麼 | 應該看到 |
|---|---|---|
| ① | 打開首頁 | 打得開，樣式正常 |
| ② | 註冊一個新帳號（密碼**不要**用你在別的地方用過的） | 註冊完是已經登入的狀態 |
| ③ | 重新整理 | 還是登入的狀態 |
| ④ | AI 搜尋一個城市 | 進度一步一步出來，最後有景點和照片 |
| ⑤ | 建一個行程，進編輯頁，放兩個景點到同一天 | 地圖出得來（看到「Oops」請看下面）；兩個景點之間有交通時間 |
| ⑥ | 把行程分享出去，用**無痕視窗**打開分享頁 | 沒登入也看得到 |

地圖出現「Oops! Something went wrong」：等 5 分鐘再重新整理。還是一樣，可能是 Google 不接受 IP 當網站限制，記下來就好，第 5 段有了網域再處理。

#### 步驟 46 之後：AI 找景點失敗了（2026-12-03 遇到）

畫面寫「AI 找景點失敗了，請重新整理頁面後再搜一次」。查了 worker 的記錄：

| 第幾次 | 搜什麼 | 卡在哪一步 | 原因 |
|---|---|---|---|
| 1、2 | 台中 | ① 找文章 | 搜尋引擎一筆結果都沒回（`DDGSException`） |
| 3 | 東京 | ③ Gemini 讀文章 | 兩個模型都回 503：Google 那邊太忙 |

- 記錄裡最顯眼的 `DNSError … tz.wikipedia.org` 是**煙霧彈**。ddgs 會一次問很多個搜尋引擎，其中 Wikipedia 被 `tw-tz` 拼成一個不存在的網址，錯誤訊息剛好顯示它。真正的問題是「所有引擎加起來 0 筆」。
- **不是部署設定錯**：新金鑰、IP 都沒問題；Gemini 過一陣子再測就正常了。
- 在主機上連續測：只試一次的話，**大約一半**會失敗；Mac 上也會失敗，只是比較少。免費的搜尋套件是「假裝成瀏覽器」去問搜尋引擎，雲端主機的 IP 比較容易被當成機器人。
- 加上「失敗就等 2 秒再試，最多 5 次」之後，主機上 6 個城市**全部**成功（最多試到第 4 次，最久 15 秒）。
- 還有一件事：**失敗也算一次**（程式先扣次數，才派 AI）。你今天的 3 次都用掉了，全站也用掉 3 次。

**觀念：重試（retry）**

外面的服務（搜尋引擎、Gemini）偶爾失敗是常態。正式環境的程式要先想到它會失敗：失敗了就「等一下再試」，試了幾次還是不行，才告訴使用者。

像打電話訂位：忙線就等幾秒再撥；撥了 5 次都不通，才跟客人說「餐廳電話打不通」。

**為什麼 5 次都失敗要丟錯誤（raise），不能回傳空的 `[]`？**

`worker/tasks.py` 裡，新增的景點少於 3 個，就會貼一張「挖光了」的便利貼，1 天內不再找這個地點。搜尋只是暫時失敗，卻回傳 `[]`，就會被當成「這個城市沒有景點了」，冷卻 1 天。丟錯誤的話，這張單會被標成失敗、不會貼便利貼，使用者等一下就能再試。

**① 改 `backend/services/blog_search.py`【Mac】**

最上面：

```python
import re

from ddgs import DDGS
```

改成：

```python
import re
import time

from ddgs import DDGS
from ddgs.exceptions import DDGSException
```

`TRAVEL_KEYWORDS = [...]` 那一行下面，加：

```python
SEARCH_TRIES = 5  # 搜尋引擎時有時無（主機上大約一半會失敗），最多試幾次


def search_web(query: str) -> list[dict]:
    """問搜尋引擎。沒有結果就等 2 秒再問，最多 SEARCH_TRIES 次"""
    for attempt in range(1, SEARCH_TRIES + 1):
        try:
            with DDGS() as ddgs:
                return ddgs.text(query, region="tw-tz",
                                 max_results=15, backend="auto")
        except DDGSException:
            print(f"⚠️ 第 {attempt} 次搜尋沒有結果，等 2 秒再試")
            time.sleep(2)
    # 不能回傳空的 []：那樣會被當成「這個地點挖光了」，冷卻 1 天
    raise RuntimeError("搜尋引擎暫時找不到文章，請稍後再試")
```

`find_blog_urls` 裡的：

```python
    with DDGS() as ddgs:
        results = ddgs.text(query, region="tw-tz",
                            max_results=15, backend="auto")
```

改成：

```python
    results = search_web(query)
```

| 寫法 | 意思 |
|---|---|
| `range(1, SEARCH_TRIES + 1)` | `attempt` 從 1 數到 5（`range` 不包含最後一個數字，所以要 `+ 1`） |
| `return` 寫在 `try` 裡面 | 成功就帶著結果直接離開，後面不會再試 |
| `except DDGSException` | 只接「搜尋沒有結果」這一種錯。別的錯（例如程式寫錯）照樣丟出來，不會被藏起來 |
| 迴圈跑完都沒有 `return` | 5 次都失敗了 → `raise` |

**② 改 `backend/services/gemini.py`【Mac】**

最上面 `import os` 下面加一行：

```python
import time
```

`MODELS = [...]` 下面加：

```python
GEMINI_ROUNDS = 2  # 每個模型都忙線，就等 10 秒，從頭再試一輪
```

整個 `extract_attractions` 改成下面這樣。原本的 `for model in MODELS:` 整段要**往右多縮一層**（在 VS Code 選起來，按 Tab），外面再包一個 `for round_no …`：

```python
def extract_attractions(article: str, location: str) -> list[AttractionAI]:
    prompt = PROMPT.format(location=location, article=article)
    for round_no in range(1, GEMINI_ROUNDS + 1):
        for model in MODELS:
            try:
                resp = client.models.generate_content(
                    model=model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=list[AttractionAI],
                    ),
                )
                return resp.parsed
            except errors.ServerError as e:
                print(f"⚠️ {model} 暫時無法使用（{e.code}），換下一個模型")
        if round_no < GEMINI_ROUNDS:
            print("⏳ 模型都在忙，等 10 秒再試一輪")
            time.sleep(10)
    raise RuntimeError("Gemini 的模型都暫時無法使用，請稍後再試")
```

- `if round_no < GEMINI_ROUNDS`：最後一輪也失敗的話就不用再等了，直接 `raise`。
- 最多會問 Gemini 4 次（2 個模型 × 2 輪）。

**③ 在 Mac 上試【Mac】**

```bash
cd ~/Desktop/travel-scheduler/backend
uv run python -c "import services.blog_search, services.gemini; print('OK')"
uv run python -m services.blog_search 首爾
```

- 第一行印出 `OK`：兩個檔案都沒有打錯字、縮排也對。
- 第二行印出 1～3 個網址就對了。前面可能有幾行「⚠️ 第 1 次搜尋沒有結果」，是正常的：這就是重試在工作。
- **不要一直搜同一個城市**：短時間內搜太多次，搜尋引擎會暫時限制你（我測的時候就遇到了）。

**④ commit、push【Mac】**

```bash
cd ~/Desktop/travel-scheduler
git add backend/services/blog_search.py backend/services/gemini.py
git commit -m "AI 找景點：搜尋引擎、Gemini 失敗時重試"
git push
```

**⑤ 更新主機：第一次用步驟 48 的方法【主機】**

```bash
cd ~/travel-scheduler
git pull
docker compose -f docker-compose.prod.yml up -d --build
docker image prune -f
```

只有後端的映像檔要重建（前端沒改，直接用上次的），應該 1 分鐘左右就好。跑完用 `ps -a` 看一下，7 個容器都跟之前一樣。

**⑥ 把今天用掉的次數歸零（只有這次測試要做）【主機】**

```bash
docker compose -f docker-compose.prod.yml exec redis redis-cli del ai_quota:user:1:2026-12-03 ai_quota:site:2026-12-03
```

印出 `(integer) 2`，就是兩個計數都刪掉了。`ai_quota:user:1:…` 是你這個帳號（編號 1）今天用了幾次；`ai_quota:site:…` 是全站今天用了幾次。日期用的是台灣時間。

**⑦ 再搜一次【瀏覽器】**

搜一個城市（例如首爾）。會比以前多花幾秒。還是失敗的話，【主機】跑下面這行，把最後幾十行貼給我：

```bash
docker compose -f docker-compose.prod.yml logs --since 10m worker
```

**⑧ 第二次搜尋：搜尋好了，換成 Gemini 太忙（同一天 22:33）**

記錄裡看到：

- 搜尋**第 2 次就成功** ✅：重試有效。
- 第 1 篇文章太短，換第 2 篇交給 Gemini。
- Gemini：2 個模型 × 2 輪 = 4 次，**都是 503**。

我在主機上查到的：

- 錯誤訊息是「This model is currently experiencing high demand」（這個模型現在需求太高）：是 Google 那邊的狀況，不是我們的設定。
- 測了你的金鑰能用的 8 個 flash 模型，同一個時間只有 3 個有回應（`gemini-3-flash-preview`、`gemini-3.6-flash`、`gemini-3.5-flash-lite`），而且哪幾個在忙，幾分鐘就會換。
- `gemini-2.5-flash` 回 404「新使用者已經不能用」：模型會退休。名字有 `preview` 的，更可能哪天就被收掉。
- 順便用正式環境的 Places 金鑰查了一次「淺草寺」：**查得到** ✅，主機 IP 的限制是對的。

修法：備用的模型多放幾個，而且要放**不同的**模型。`backend/services/gemini.py`：

```python
MODELS = ["gemini-3.5-flash", "gemini-3-flash-preview"]
```

改成：

```python
MODELS = [
    "gemini-3.5-flash",
    "gemini-3.6-flash",
    "gemini-3-flash-preview",
    "gemini-3.5-flash-lite",
]
```

- 每個模型各自排隊：一個在忙，不代表別的也在忙。
- `lite` 放最後：它比較小、比較快，比較常有空，讀文章挑景點也夠用。前面的都在忙才輪到它。
- 最多 4 個模型 × 2 輪 = 8 次。最壞的情況大約等 2 分鐘，畫面上的進度會一直轉；SSE 最多等 10 分鐘，來得及。

接著照 ③～⑤ 再做一次：Mac 上跑第一行 `import` 的檢查 → commit、push（訊息例如 `AI 找景點：Gemini 多放幾個備用模型`）→ 主機 `git pull`、`up -d --build`。不用再歸零：你今天還有 2 次。

（之後可以再改進的：失敗的那次不扣次數；免費的搜尋套件如果還是常常失敗，換成正式的搜尋 API。第 6 段收尾時再看。）

#### 步驟 47：重開機測試【主機】

```bash
sudo reboot
```

連線會斷掉。等 1～2 分鐘，【Mac】`ssh travel`，再【主機】：

```bash
cd ~/travel-scheduler
docker compose -f docker-compose.prod.yml ps -a
```

- 跟步驟 45 一樣，就對了（`migrate` 還是 `Exited (0)`）。有 `Restarting` 的話，等 30 秒再看一次。
- 瀏覽器重新整理 `http://52.196.225.127`：還是登入的狀態，剛剛建的行程還在。

#### 步驟 48：以後怎麼更新（先看就好，不用做）

> 2026-12-08 起改了：映像檔改在 GitHub 上建、主機只下載，更新方式見[第 11 課步驟 22](lesson-11.md)。下面是當時的做法。

【Mac】改完程式 → commit → push。然後【主機】：

```bash
cd ~/travel-scheduler
git pull
docker compose -f docker-compose.prod.yml up -d --build
docker image prune -f
```

| 指令 | 做什麼 |
|---|---|
| `git pull` | 拿 GitHub 上最新的程式 |
| `up -d --build` | 有改到的映像檔重建，容器換成新的；`migrate` 也會再跑一次，有新的資料庫遷移就會套用 |
| `docker image prune -f` | 刪掉換下來的舊映像檔，硬碟才不會越用越滿 |

- 改了主機上的 `.env` 檔，也是跑同一行 `up -d --build`。
- 建前端的時候，舊的網站還開著，記憶體最緊，這時 swap 就是保險。
- 換容器的那幾秒，網站可能回 502，重新整理就好（第 3 段下測過）。
- **主機上不改程式**：都在 Mac 上改、push，主機只 `git pull`。

#### 步驟 49：回報給我

1. 步驟 43：① 每一行配額的名字和數字（截圖也可以）；② 預算提醒在不在；③ 新金鑰建好了沒（**不要**貼金鑰）。
2. 步驟 44：四個檢查的結果（最後 4 個字只要說「對得上」或「對不上」）。
3. 步驟 45：`ps -a` 的結果，和容器裡查到的 IP。
4. 步驟 46：`curl -I` 的結果，①～⑥ 哪些正常、哪些不正常。
5. 步驟 47：重開機之後的 `ps -a`。

### 3. 這一段結束後

```
Lightsail 主機
└── ~/travel-scheduler/            ← 新增：git clone 來的
    ├── .env                       ← 從 Mac scp：資料庫密碼、瀏覽器地圖金鑰
    ├── backend/.env.prod          ← 從 Mac scp，MAPS_API_KEY 換成正式環境那把
    └── （其他都跟 GitHub 上一樣）

Google Cloud
├── 配額：每天的上限都設好
├── 新金鑰 travel-prod-backend：只有 52.196.225.127 能用
└── 瀏覽器地圖金鑰：多一行 http://52.196.225.127/*

http://52.196.225.127              ← 網站上線（還是 http）

travel-scheduler 專案
├── backend/services/blog_search.py ← 改：搜尋失敗就重試，最多 5 次
└── backend/services/gemini.py      ← 改：備用模型多放兩個；都忙線就等 10 秒再試一輪
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 主機上放什麼 | 只放 Compose 檔和 `.env.prod`，不放原始碼（映像檔是 GitHub Actions 建好的） | 整個專案 clone 下來，在主機上建 |
| 怎麼更新 | push 到 GitHub，GitHub Actions 自動建好、自動部署 | 自己 `git pull` ＋ `up -d --build` |
| 建映像檔時要的金鑰（瀏覽器地圖） | 存在 GitHub Secrets | 存在主機最外層的 `.env` |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `scp` 說 `No such file or directory` | 主機上還沒 clone，或資料夾名字不一樣 | 先做步驟 42；`ssh travel` 之後 `ls`，要看得到 `travel-scheduler` |
| 步驟 44【主機】那三行，在 **Mac** 上跑了（2026-12-03 遇到） | `cd ~/travel-scheduler` 在 Mac 上失敗（Mac 的專案在 `~/Desktop`），所以還停在 Mac 的專案裡：`chmod` 改到 Mac 的檔案（沒關係），`nano` 把新金鑰存進了 **Mac 的** `backend/.env.prod` | 把這個檔案 `scp` 到主機，主機就不用再 `nano`；再把 Mac 那份的 `MAPS_API_KEY` 改回開發用的那把（Mac 彩排要用） |
| `required variable POSTGRES_PASSWORD is missing a value` | 主機上的專案最外層沒有 `.env` | 步驟 44 第一行 `scp` |
| 建到一半出現 `Killed`，或 `exit code: 137` | 記憶體不夠 | `free -h` 看 swap 還在不在；在的話，再跑一次 `up -d --build` |
| Mac 上 `curl -I` 停很久都沒回應 | 防火牆沒開 80，或 IP 打錯 | Lightsail →「Networking」：HTTP（80）要是所有人都能連 |
| AI 搜尋找不到景點，交通時間、照片也都失敗 | 新金鑰的 IP 不對、還沒生效，或 API 限制少勾一個 | 等 5 分鐘；對照步驟 43 ③；步驟 45 容器裡查到的 IP 要跟金鑰上的一樣 |
| 地圖顯示「Oops! Something went wrong」 | 瀏覽器金鑰的網站限制沒有這個網址（或 Google 不接受 IP） | 步驟 43 ④；還是不行，第 5 段有了網域再處理 |
| 登入之後，一重新整理就登出 | 主機上的 `COOKIE_SECURE` 是 `true`（`http` 的網站，瀏覽器不會送回這種 cookie） | 改成 `false`，再 `up -d --build` |
| 照片顯示「照片載入失敗」，但 AI 搜尋正常 | 今天的 Place Photo 配額（32 張）用完了 | 正常。Google 在美國太平洋時間半夜重新計算，大約是台灣下午 3、4 點 |
| 重開機之後 `ps -a` 有 `Restarting` | 後端比資料庫先開好，連不上就自己重開 | 等 30 秒再看；一直是 `Restarting` 才看 `docker compose -f docker-compose.prod.yml logs backend` |
| `ps -a` 的 IMAGE 欄是 `sha256:…`，不是 `travel-frontend`（2026-12-03 遇到） | 那個服務的程式沒改，容器沒換；名字已經指到後來建的映像檔，舊的被 `docker image prune` 清掉 | 網站不受影響。想顯示回來：`docker compose -f docker-compose.prod.yml up -d --force-recreate frontend` |
| `git pull` 說 `Your local changes … would be overwritten` | 在主機上直接改了程式 | 主機上不改程式。跟我說，一起處理 |

### 📌 這一段的 3 個重點

1. **程式走 GitHub，祕密走 `scp`**：`.env` 不進 git，從 Mac 直接傳到主機。
2. **開站之前先裝好保險絲**：交通時間、照片不用登入，Google 每天的配額是唯一真的會停的上限。
3. **正式環境的後端金鑰只給主機的 IP 用**；`restart: unless-stopped` 加上 Docker 開機自動啟動，重開機網站會自己回來。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼 `.env` 不跟著 `git clone` 一起拿，要另外用 `scp` 傳？
2. 正式環境的後端金鑰鎖了主機的 IP。如果把它放進你 Mac 上的 `backend/.env` 拿來開發，會怎樣？
3. 程式已經有「要登入、每天有上限」了，為什麼還一定要先設好 Google 每天的配額才開站？
4. 主機重開機，網站為什麼會自己回來？哪兩個設定少了一個就不會？

<details>
<summary>點開看解答</summary>

1. 你的 GitHub 專案是公開的，`.env` 進了 git 就等於把資料庫密碼和金鑰貼在網路上。就算之後刪掉，git 的歷史裡還找得到。
2. 從你家連 Google，Google 看到的是你家的 IP，不是 `52.196.225.127`，所以會被拒絕：AI 搜尋、交通時間、照片都會失敗。
3. 程式的上限只管 AI 搜尋。交通時間、照片不用登入、沒有次數上限，誰都能一直呼叫，每次都用掉 Google 的額度。只有 Google 每天的配額會真的停下來，最壞是當天功能不能用，但不會收錢。
4. Docker 開機自動啟動（`systemctl is-enabled docker` 是 `enabled`）讓 Docker 自己開起來；`restart: unless-stopped` 讓 Docker 把容器開回來。少了前面那個，Docker 根本沒開；少了後面那個，Docker 開了，但容器不會跟著開。

</details>

#### 你的實作紀錄（2026-12-03）

- 步驟 42：主機 clone 到 `db9115f`（跟 Mac 一樣）。
- 步驟 43：
  - ① 配額：回報「都已改完」。Places API (New) 頁面上看到的名字是 `SearchTextRequest per day`（原本 75,000）。
  - ② 預算：Cloud Billing 的「預算和上限」裡**一個都沒有**（第 3 課那個不在），照步驟新建。
  - ③ 新金鑰 `travel-prod-backend` 建好，鎖 `52.196.225.127`。
- 步驟 44：【主機】那三行不小心在 Mac 上跑了，新金鑰存進了 Mac 的 `backend/.env.prod`。改成把這份 `scp` 到主機（最後 4 個字對得上），再把 Mac 那份的 `MAPS_API_KEY` 改回開發用的那把。兩邊的 `.env` 檔都是 `-rw-------`。
- 步驟 45（我用 `ssh travel` 只讀檢查）：
  - 7 個容器都對：db、redis `healthy`，`migrate` 是 `Exited (0)`，其他 `Up`。
  - 後端容器連出去的 IP 是 `52.196.225.127`，跟新金鑰的限制對得上。
  - 記憶體用了 883Mi（6 個容器加起來大約 350 MB），swap 幾乎沒用到；硬碟用了 14%。
  - 最近 30 分鐘的後端、worker、migrate 記錄沒有錯誤。
- 步驟 46（從 Mac 測）：首頁 200，`Server: nginx` 沒有版本號；`/api/me` 是 `null`（還沒登入）、`/api/destinations` 是 `[]`（全新的資料庫）；`/docs` 是 404。
- 步驟 46 ④ AI 搜尋：3 次都失敗（台中 2 次搜尋引擎 0 筆、東京 1 次 Gemini 503），今天的次數也用完了。我在主機上查：只試一次大約一半會失敗；Gemini 之後再測就正常。修法寫在「步驟 46 之後」（重試）；加了重試後，主機上 6 個城市全部成功。
- 步驟 46 之後 ①～⑦ 做完，第二次搜尋（首爾）：搜尋第 2 次就成功；Gemini 4 次都 503（需求太高）。我測了 8 個模型，同一時間只有 3 個有回應；正式環境的 Places 金鑰查「淺草寺」成功。加了 ⑧：備用模型改成 4 個。
- ⑧ 之後第三次搜尋（首爾）：搜尋第 2 次成功；Gemini 前 3 個模型 503，第 4 個 `gemini-3.5-flash-lite` 200 → AI 找到 15 個，Google 查證後**全部新增**（24 秒）。正式環境的 Places 金鑰在真實流程裡也正常了。
- 步驟 46：網頁測試你回報「都沒問題」，首爾的景點也看得到。
- 步驟 47：主機 14:45（UTC）重開機，容器全部自己回來（`migrate` 還是 `Exited (0)`）。
- `ps -a` 裡 frontend 的 IMAGE 顯示 `sha256:4ba7…`，不是 `travel-frontend`：前端程式沒改，所以容器沒換；但 `travel-frontend` 這個名字已經指到後來建的映像檔，舊的那個被 `docker image prune` 清掉了。網站不受影響。要讓它顯示回來：`docker compose -f docker-compose.prod.yml up -d --force-recreate frontend`。
- 步驟 43 ② 預算：US$5 的預算**建好了** ✅。配額 6 行的完整名字沒有記下來（你回報「都已改完」）。

---

## 第 5 段：網域＋HTTPS

到第 4 段，網站用 `http://52.196.225.127` 打得開，但有兩個問題：IP 很難記，放不進履歷；`http` 沒有加密，帳號密碼都是明碼。這一段兩個一起解決。

| | 做什麼 |
|---|---|
| **上** | 買網域，讓網域指到主機：做完用 `http://你的網域` 打得開 |
| 下 | HTTPS：開 443 埠、用 certbot 跟 Let's Encrypt 拿憑證、Nginx 加上 HTTPS 和轉址、自動更新憑證、`COOKIE_SECURE=true`、Google 瀏覽器金鑰加上網域 |

## 第 5 段上：買網域、指到主機

### 開始前查到的（2026-12-04）

| 問題 | 查到的 |
|---|---|
| `.com` 多少錢？ | 註冊局（Verisign）的批發價 2026-11-01 從 10.26 漲到 10.97 美元。註冊商再加上自己的價錢 |
| 哪家便宜？ | **Cloudflare** 照成本賣、不加價：約 **11.17 美元／年**。**Porkbun** 約 11.81 美元／年（註冊、續約同價）。Namecheap 第一年常常有折扣，但續約要 14～20 美元。第三方網站整理的數字不完全一樣，**以結帳畫面為準** |
| Cloudflare 有什麼限制？ | 網域要用 Cloudflare 的 DNS（我們本來就要用）；帳號的 email 要先驗證；不支援中文網域 |
| 我的個人資料會被公開嗎？ | 註冊網域一定要填真實的聯絡資料，但 Cloudflare、Porkbun 都會在公開查詢（WHOIS）裡**遮掉**（註冊局允許的話） |
| 原專案怎麼做 HTTPS？ | Nginx 只開 80，前面放 **Cloudflare 代理**：瀏覽器到 Cloudflare 是 HTTPS，Cloudflare 到主機是 HTTP |
| Let's Encrypt 現在的規定？（第 5 段下用） | 憑證現在 **90 天**；2027-02-10 起 64 天，2028-02-16 起 45 天，所以一定要**自動更新**。2025-06-04 起**不再寄「快到期」的信**，要自己檢查 |

資料來源：[Cloudflare Registrar](https://www.cloudflare.com/products/registrar/)、[Cloudflare：註冊網域](https://developers.cloudflare.com/registrar/get-started/register-domain)、[.com 續約價格比較（第三方）](https://www.renewtracker.net/domains/domain-renewal-price-comparison/)、[Cloudflare vs Porkbun vs Namecheap（第三方）](https://elvisonunwa.com/vs/cloudflare-vs-porkbun-vs-namecheap)、[Porkbun FAQ](https://porkbun.com/about/porkbun-faq)、[Let's Encrypt：90 天變 45 天](https://letsencrypt.org/2025/12/02/from-90-to-45)、[Let's Encrypt：到期通知信停止](https://letsencrypt.org/2025/06/26/expiration-notification-service-has-ended)

### 1. 學到的觀念

#### 網域和 DNS：店名和電話簿

| 名詞 | 意思 | 像什麼 |
|---|---|---|
| 網域（domain） | `travel-xxx.com` 這種好記的名字 | 店名 |
| IP | `52.196.225.127`，電腦真正的地址 | 店的地址 |
| DNS | 把網域查成 IP 的系統 | 電話簿 |
| 註冊商（registrar） | 賣網域給你的公司（Cloudflare、Porkbun…），每年續約 | 登記店名的地方 |
| DNS 紀錄（record） | 電話簿裡的一行 | 「這個店名 → 這個地址」 |

瀏覽器打開 `http://你的網域`，會先問 DNS：「這個網域在哪個 IP？」拿到 `52.196.225.127`，再連過去。

#### 兩種 DNS 紀錄

| 類型 | 寫法 | 意思 |
|---|---|---|
| **A** | `@` → `52.196.225.127` | 網域本身（`@` 代表「網域本身」，沒有前綴） → 這個 IPv4 |
| **CNAME** | `www` → `你的網域` | `www.你的網域` 跟網域本身一樣，去查網域本身的 IP |

`www` 用 CNAME 指回網域本身：以後 IP 要換，只要改 A 那一行。第 5 段下會把 `www` 轉到不帶 `www` 的網址，兩個都打得開，但網址列只會顯示一種。

不加 AAAA（IPv6）：固定 IP 只有 IPv4，IPv6 的位址沒有固定。

#### Cloudflare 的橘色雲、灰色雲

Cloudflare 的 DNS 紀錄有一個「Proxy status」（代理狀態）開關：

| | 瀏覽器連到誰 | HTTPS 憑證是誰的 |
|---|---|---|
| **橘色雲（Proxied）** | Cloudflare，Cloudflare 再轉給主機 | Cloudflare 的（原專案就是這樣） |
| **灰色雲（DNS only）** ← 我們用這個 | 直接連到主機 | 我們自己的（Let's Encrypt，第 5 段下） |

這一段要學的是「主機自己的 HTTPS」，所以用**灰色雲**。橘色雲還有 CDN、擋攻擊這些好處，但瀏覽器到主機中間多了一層，第 5 段下的 certbot、記錄裡的使用者 IP 都會變得比較複雜。

橘色雲時，Cloudflare 到主機這一段怎麼走，有兩種設定（Cloudflare 的「SSL/TLS 加密模式」）：

| 模式 | Cloudflare → 主機 | 安全嗎 |
|---|---|---|
| Flexible（彈性） | **HTTP，沒加密**（原專案主機只開 80，就是這種） | 瀏覽器上看到鎖頭，但密碼在 Cloudflare 到主機這一段是明碼 |
| **Full (strict)（完整，嚴格）** | HTTPS，而且檢查主機的憑證是真的 | 全程加密。主機要有自己的憑證，也就是第 5 段下要做的 |

所以順序是：先用灰色雲把主機自己的 HTTPS 做好（第 5 段下）；之後想要 CDN、擋攻擊，再打開橘色雲、選 **Full (strict)**，兩個疊在一起用（業界常見的做法）。到時候還要多做兩件事：Nginx 設定「真正的使用者 IP」（不然記錄裡全都是 Cloudflare 的 IP）；Lightsail 的 80、443 只開給 Cloudflare 的 IP（不然別人還是可以繞過 Cloudflare，直接連主機）。第 5 段下做完再決定要不要做。

#### TTL：電話簿可以記多久

DNS 查到的結果，各地的電腦會記一段時間（TTL），時間到才重新查。Cloudflare 選 **Auto** 就好（大約 5 分鐘）。新買的網域，第一次全世界查得到，可能要幾分鐘到幾小時。

#### 買網域要注意

- **結尾（TLD）**：`.com` 最通用。`.dev`、`.app` 一定要 HTTPS 才打得開（瀏覽器內建的規定），第 5 段上用瀏覽器測不了，要用 `curl`。
- **名字**：短、好打、全部小寫；可以用 `-`。不要用別人的商標（例如 Google、Airbnb）。面試官會看到，可以用你的英文名字加上作品的名字。
- **自動續約要開著**：忘記續約，網域過期，網站就打不開了，名字還可能被別人買走。
- **驗證 email**：買完會寄一封「驗證聯絡人」的信。這是 ICANN（管理網域的組織）的規定，沒點的話，網域過一陣子會被**暫停**。

### 2. 實作步驟

#### 步驟 50：買網域【網頁】

用 **Cloudflare**（照成本賣、DNS 免費，業界很常用）。想用 Porkbun 也可以，DNS 的設定意思一樣，跟我說，我改成 Porkbun 的步驟。

1. 打開 https://dash.cloudflare.com ，註冊帳號（已經有就登入）。**先去信箱點驗證信**：email 沒驗證，不能買網域。
2. 左邊選單「**Domain Registration**」（網域註冊）→「**Register Domains**」（註冊網域）。
3. 搜尋你想要的名字（例如 `xxx-travel`）。選 `.com`，按「**Purchase**」（購買）。搜尋結果裡沒有的，就是已經被別人買走了。
4. 年數：**1 年**；**自動續約（Auto-renew）打開**。
5. 填聯絡資料（要真的，公開查詢會被遮掉）、付款 → 完成。
6. 去信箱找「驗證聯絡人 email」那封信，點裡面的連結。

（Cloudflare 的介面是中文的話，按鈕的位置一樣，名字是翻譯過的。）

#### 步驟 51：網域指到主機【網頁】

在 Cloudflare 點你的網域 → 左邊「**DNS**」→「**Records**」（記錄）。

如果已經有 `@`（或寫成你的網域）、`www` 的 A、AAAA、CNAME 紀錄，先刪掉。然後「**Add record**」（新增記錄），新增兩筆：

| Type | Name | 內容 | Proxy status | TTL |
|---|---|---|---|---|
| **A** | `@` | IPv4 address：`52.196.225.127` | **DNS only**（灰色雲） | Auto |
| **CNAME** | `www` | Target：你的網域（例如 `xxx-travel.com`） | **DNS only**（灰色雲） | Auto |

⚠️ Proxy status 預設是**橘色雲**（Proxied），一定要點一下，變成灰色的「DNS only」再存。**兩筆都要**：A 那筆已經存成橘色的話，按「編輯」改成灰色。

⚠️ CNAME 的「目標」填**網域本身**（`xxx-travel.com`），**不要**加 `www`。寫成 `www.xxx-travel.com`，就是「`www` 去查 `www`」，自己指自己，Cloudflare 會說 `CNAME content cannot reference itself`（2026-12-04 遇到）。

#### 步驟 52：確認生效【Mac】＋【瀏覽器】

把 `你的網域` 換成你買的（例如 `xxx-travel.com`）：

```bash
dig +short 你的網域
dig +short www.你的網域
```

| 看到 | 意思 |
|---|---|
| `52.196.225.127` | ✅ 生效了（`www` 那行會先印網域本身，再印 IP） |
| 什麼都沒印 | 還沒生效：等 5～10 分鐘再試。新網域偶爾要等到幾小時 |
| `104.…` 或 `172.67.…` 開頭的 IP | 那是 Cloudflare 的 IP：Proxy status 還是**橘色雲**，回步驟 51 改成灰色 |

生效之後，用 `curl` 從 Mac 連 `http://你的網域`（**`http`**，還不是 `https`）：

```bash
curl -I http://你的網域
```

第一行是 `HTTP/1.1 200 OK`、有一行 `Server: nginx` ✅。Nginx 的 `server_name _` 代表「不管用哪個名字連進來都接」，所以不用改任何設定。

**`.dev`、`.app` 的網域，瀏覽器現在還打不開，這是正常的**：這兩種網域整個被瀏覽器列在「一定要 HTTPS」的名單上（HSTS preload），打 `http://` 也會被瀏覽器自動改成 `https://`，而我們還沒有憑證，所以會看到「無法連線」或憑證錯誤。`curl` 不管這個名單，所以用 `curl` 測。第 5 段下有了憑證，瀏覽器就打得開了。（Let's Encrypt 驗證網域時走的是 `http`，不受這個名單影響。）

`.com` 的網域可以直接用瀏覽器打開 `http://你的網域`：看得到首頁；編輯頁的地圖會是「Oops」（瀏覽器金鑰還沒加上這個網域，第 5 段下一起加）。

#### 步驟 53：回報給我

1. 你買的網域（網域本來就是公開的，貼給我沒關係）。
2. 兩行 `dig` 印出來的結果。
3. `http://你的網域` 有沒有打開網站。

我會從外面再查一次 DNS，然後寫第 5 段下（HTTPS），裡面的指令會直接用你的網域。

#### 你的實作紀錄（2026-12-04）

- 網域：**`travel-scheduler.dev`**（Cloudflare）。`.dev` 一定要 HTTPS，所以這一段用 `curl` 測、不用瀏覽器。
- 步驟 51 遇到兩個問題，都改好了：
  - CNAME 的目標填成 `www.travel-scheduler.dev`（自己指自己）→ 改成 `travel-scheduler.dev`。
  - A 那筆一開始是橘色雲（查到的是 Cloudflare 的 `172.67.…`、`104.21.…`）→ 改成「僅 DNS」。
- 我從外面查（Cloudflare 自己的 DNS 伺服器、1.1.1.1、8.8.8.8）：網域本身、`www` 都是 `52.196.225.127` ✅；用這個網域名稱連到主機，回 `200`、`Server: nginx` ✅。
- 你家的網路還記著舊的結果（快取），等 TTL 過了就會更新。

---

## 第 5 段下：HTTPS

### 開始前查到的、測過的（2026-12-04）

| 問題 | 結果 |
|---|---|
| certbot 現在是哪一版？怎麼裝？ | 5.10.0。官方建議用 **snap** 裝：會自動裝好「一天檢查兩次、快到期就更新」的計時器（`snap.certbot.renew.timer`）；用 pip 裝的不會 |
| 一定要給 email 嗎？ | 不用。Let's Encrypt 2025 年起不寄到期通知，也不保存 email。我用 certbot 5.10 測過：不填 email 也能註冊（`Account registered.`） |
| 更新憑證之後，Nginx 會自己換新的嗎？ | 不會：Nginx 開起來時就把憑證讀進記憶體了。要用 `--deploy-hook`（拿到新憑證之後要跑的指令）叫 Nginx 重新讀一次 |
| 測試的 `--dry-run` 會跑 deploy hook 嗎？ | 預設不會，加上 `--run-deploy-hooks` 才會（certbot 的說明寫的） |
| Nginx 的 HTTPS 設定（在 Mac 上用自己做的假憑證、假前端測） | `nginx -t` 通過；`http://網域/trips/5?x=1` → 301 到 `https://travel-scheduler.dev/trips/5?x=1`（路徑完整保留）；`www`（http、https 都是）→ 轉到不帶 `www`；用 IP 連 → 也轉到網域；HTTPS 是 **HTTP/2 200**，有 HSTS，`server: nginx` 沒有版本號；前端收到 `X-Forwarded-Proto: https`；`/.well-known/acme-challenge/` 在 http 上照樣拿得到 |
| SSE 經過 HTTPS（HTTP/2）會不會被卡住？ | 不會：第 0、1、2 秒即時收到。我們的後端本來就有送 `X-Accel-Buffering: no`（叫 Nginx 不要存起來一次送） |
| Compose 的改法 | 兩次的改法 `docker compose config` 都通過 |

資料來源：[Certbot 官方說明](https://certbot.eff.org/instructions?ws=other&os=snap)、[Certbot 文件（更新憑證、hook）](https://eff-certbot.readthedocs.io/en/stable/using.html#renewing-certificates)、[Let's Encrypt：HTTP-01 驗證](https://letsencrypt.org/docs/challenge-types/)、[Let's Encrypt：到期通知信停止](https://letsencrypt.org/2025/06/26/expiration-notification-service-has-ended)、[Mozilla 的 TLS 設定建議](https://ssl-config.mozilla.org/)

### 1. 學到的觀念

#### 憑證：網站的身分證

HTTPS 要做兩件事：**加密**（中間的人看不到內容）、**證明身分**（你連到的真的是 `travel-scheduler.dev`，不是冒充的）。

證明身分要靠**憑證**：像身分證，要由大家都相信的單位（CA，憑證機構）發。瀏覽器內建一份「相信哪些 CA」的名單，**Let's Encrypt** 就在名單上，而且免費。

| 檔案 | 是什麼 | 誰能看 |
|---|---|---|
| `fullchain.pem` | 憑證（公開的，每個連進來的瀏覽器都會拿到） | 誰都可以 |
| `privkey.pem` | 私鑰（證明「我真的是這張憑證的主人」） | **只有主機**：跟 SSH 的私鑰一樣，不能給任何人 |

#### Let's Encrypt 怎麼確認網域是你的：放一張紙條

```
certbot（主機上）：「我要 travel-scheduler.dev 的憑證」
Let's Encrypt：   「證明給我看：在 http://travel-scheduler.dev/.well-known/acme-challenge/ 放一張紙條，內容是 abc123…」
certbot：          把紙條寫進主機的 /var/www/certbot/.well-known/acme-challenge/
Nginx：            有人來拿這個路徑，就把那個資料夾裡的檔案給他
Let's Encrypt：   從外面連過去拿紙條，內容對 → 發憑證
```

這叫 **HTTP-01 驗證**。所以 **80 埠要一直開著**：以後每次更新憑證，Let's Encrypt 都會再來拿一次紙條。

#### 主機上的 certbot、容器裡的 Nginx：靠兩個資料夾溝通

| 主機上的資料夾 | certbot | Nginx（容器裡，唯讀） |
|---|---|---|
| `/var/www/certbot` | 寫紙條 | 給 Let's Encrypt 拿紙條 |
| `/etc/letsencrypt` | 存憑證、私鑰 | 讀憑證，用來跑 HTTPS |

certbot 裝在主機上（不是容器），因為官方的 snap 版會自己裝好自動更新的計時器。

#### 雞生蛋：要分兩次改

- Nginx 的 HTTPS 設定要寫憑證在哪裡，**檔案不存在，Nginx 就開不起來**。
- 但要拿到憑證，Nginx 要先能把紙條給 Let's Encrypt。

所以分兩次：

| 次 | 改什麼 | 這時候的網站 |
|---|---|---|
| 第 1 次（步驟 55） | 只加「給紙條」的路徑 | 跟現在一樣（http） |
| 拿憑證（步驟 57） | | |
| 第 2 次（步驟 58） | 加上 443、HTTPS、轉址 | HTTPS |

每一次改完，網站都是好的，可以分開 commit。

#### 自動更新

| | |
|---|---|
| 憑證能用多久 | 現在 90 天（2027-02 起 64 天，2028-02 起 45 天） |
| 誰來更新 | snap 版 certbot 的計時器：一天檢查兩次，**快到期才真的更新**（大約剩 30 天時） |
| 更新完 | 跑 deploy hook：`docker exec travel-prod-nginx-1 nginx -s reload`，Nginx 重新讀憑證，**不用重開、不會斷線** |
| 壞掉了誰會知道 | Let's Encrypt 不寄信了，要自己看：`sudo certbot certificates` 會寫還剩幾天 |

#### 301、HSTS、www：網址只留一種

- **301**：永久搬家。`http://` 全部轉到 `https://`；`www.` 轉到不帶 `www`。網址只留一種，書籤、Google 搜尋都只記一個。
- **HSTS**（`Strict-Transport-Security`）：告訴瀏覽器「接下來一年，這個網域只用 https 連」。`.dev` 本來就在瀏覽器的強制名單上，加上去是業界的標準做法，換成 `.com` 也適用。
- **HTTP/2**：同一條連線可以同時傳好幾個檔案，網頁載入比較快。Nginx 加一行 `http2 on;` 就好。

#### `COOKIE_SECURE=true`

登入的手環（cookie）加上 `Secure`：瀏覽器**只在 https 時**才送回來，就算有人騙你連到 `http`，手環也不會在明碼裡傳出去。第 8 課寫好的開關，現在打開。

### 2. 實作步驟

#### 步驟 54：開 443 埠【網頁】

Lightsail → 主機 `travel-scheduler` →「**Networking**」→ 防火牆「**Add rule**」（新增規則）：

| 欄位 | 原本 | 改成 |
|---|---|---|
| Protocols and ports →「Application」 | Custom | 下拉選 **HTTPS**：Protocol 自動變 TCP、Port 自動填 443 |
| Source IP addresses → 第一列「Preset」 | Custom（右邊是空的） | 下拉選 **Anywhere IPv4**：右邊自動填 `0.0.0.0/0` |
| 往下捲，按「**Add**」，多出第二列 →「Preset」 | | 選 **Anywhere IPv6**：右邊自動填 `::/0` |

最下面會出現黃色的警告「This rule allows any IP address…」：網站本來就要給所有人看，正常。按「**Create**」。

- 回到 Networking 分頁，規則清單多一行 **HTTPS｜TCP｜443**，來源是 IPv4、IPv6 都可以。
- HTTP（80）**不要動**：Let's Encrypt 驗證、http 轉 https 都要用到。SSH（22）也不要動。
- 同一頁上的「Detach static IP」「Disable IPv6 networking」**不要按**。

#### 步驟 55：第 1 次改程式：給 Let's Encrypt 拿紙條的路徑【Mac】

`nginx/default.conf`，在 `location / {` 的**上面**加：

```nginx
    # Let's Encrypt 驗證網域用：certbot 把驗證檔放在主機的 /var/www/certbot，這裡原樣給出去
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

```

- `location /.well-known/acme-challenge/`：網址開頭是這個的，用這一段處理；其他的還是交給 `location /`（Nginx 會選**比較長、比較精確**的那個）。
- `root /var/www/certbot`：到這個資料夾找檔案。網址 `/.well-known/acme-challenge/abc` → 檔案 `/var/www/certbot/.well-known/acme-challenge/abc`。

`docker-compose.prod.yml` 的 `nginx` → `volumes`，在 `./nginx` 那行下面加：

```yaml
      # Let's Encrypt 驗證網域用的檔案：主機上的 certbot 寫進去，Nginx 只讀
      - /var/www/certbot:/var/www/certbot:ro
```

⚠️ 從這一步開始，`docker-compose.prod.yml` 會掛主機上的資料夾（`/var/www/certbot`，步驟 58 再加 `/etc/letsencrypt`），**只能在主機上開**，Mac 上不再用它彩排。Mac 上開發照舊。

```bash
cd ~/Desktop/travel-scheduler
git add nginx/default.conf docker-compose.prod.yml
git commit -m "第 10 課第 5 段下：Nginx 加上 Let's Encrypt 驗證用的路徑"
git push
```

#### 步驟 56：更新主機，先自己放一張紙條試試【主機】＋【Mac】

【主機】：

```bash
sudo mkdir -p /var/www/certbot/.well-known/acme-challenge
cd ~/travel-scheduler
git pull
docker compose -f docker-compose.prod.yml up -d --build
echo hello | sudo tee /var/www/certbot/.well-known/acme-challenge/test.txt
```

- `nginx` 會換成新的容器（`volumes` 改了）。其他容器沒改，不會動。
- 最後一行：自己先放一張紙條，內容是 `hello`。

【Mac】：

```bash
curl http://travel-scheduler.dev/.well-known/acme-challenge/test.txt
```

印出 `hello` 就對了：Let's Encrypt 等一下也拿得到。然後【主機】把測試的紙條刪掉：

```bash
sudo rm /var/www/certbot/.well-known/acme-challenge/test.txt
```

#### 步驟 57：裝 certbot、拿憑證【主機】

照 [certbot 官方說明](https://certbot.eff.org/instructions?ws=other&os=snap)：

```bash
sudo snap install --classic certbot
sudo ln -s /snap/bin/certbot /usr/bin/certbot
certbot --version
```

印出 `certbot 5.x` 就裝好了。

**先試跑**（`--dry-run`：用 Let's Encrypt 的測試環境，不會真的發憑證。失敗太多次會被暫時擋，所以先試）。整段一起貼（`\` 是「下一行接著寫」）：

```bash
sudo certbot certonly --webroot -w /var/www/certbot \
  -d travel-scheduler.dev -d www.travel-scheduler.dev \
  --agree-tos --non-interactive --dry-run
```

最後印出 `The dry run was successful.` 再做真的：

```bash
sudo certbot certonly --webroot -w /var/www/certbot \
  -d travel-scheduler.dev -d www.travel-scheduler.dev \
  --agree-tos --non-interactive \
  --deploy-hook "docker exec travel-prod-nginx-1 nginx -s reload"
```

| 寫法 | 意思 |
|---|---|
| `certonly` | 只拿憑證，不要幫我改 Nginx 的設定（設定我們自己寫，在 git 裡） |
| `--webroot -w /var/www/certbot` | 用「放紙條」的方式驗證，紙條放這個資料夾 |
| `-d … -d …` | 一張憑證同時給網域本身和 `www` 用 |
| `--agree-tos` | 同意 Let's Encrypt 的使用條款 |
| `--non-interactive` | 不要問問題（也就不會問 email，用不到） |
| `--deploy-hook "…"` | 每次拿到新憑證，叫 Nginx 重新讀。**會記起來**，以後自動更新也會跑 |

成功會印出 `Successfully received certificate.`、憑證的位置（`/etc/letsencrypt/live/travel-scheduler.dev/fullchain.pem`），和到期日（大約 90 天後）。

```bash
sudo certbot certificates
```

會列出這張憑證：`Identifiers` 有兩個名字（舊版 certbot 寫 `Domains`）、`Expiry Date` 寫還剩幾天。

`--deploy-hook` 會記在 `/etc/letsencrypt/renewal/travel-scheduler.dev.conf`，名字是 `renew_hook`（舊的叫法，意思一樣）。

#### 步驟 58：第 2 次改程式：HTTPS【Mac】

`nginx/default.conf` **整個換成**下面這樣（把 `travel-scheduler.dev` 寫死在設定裡沒關係：網域本來就是公開的）：

```nginx
# 前門：所有人都從這裡進來，再轉給前端（Next.js）。/api 由前端再轉給後端
# 80（http）只做兩件事：Let's Encrypt 驗證網域、其他全部轉到 https
# 443（https）才是真正的網站

# 下面這幾行寫在 server 外面，所有 server 都適用
# 錯誤頁不要寫出 Nginx 的版本號（少給別人一點資訊）
server_tokens off;

# 憑證：certbot 放在主機的 /etc/letsencrypt，Compose 掛進來（唯讀）
ssl_certificate     /etc/letsencrypt/live/travel-scheduler.dev/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/travel-scheduler.dev/privkey.pem;
# 同一個瀏覽器再連進來，沿用上次的加密設定，不用重新握手（Mozilla 建議的設定）
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 1d;
ssl_session_tickets off;

# ---------- 80：http ----------
server {
    listen 80;
    server_name _;

    # Let's Encrypt 驗證網域用：certbot 把驗證檔放在主機的 /var/www/certbot，這裡原樣給出去
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    # 其他全部轉到 https（301：永久搬家）
    location / {
        return 301 https://travel-scheduler.dev$request_uri;
    }
}

# ---------- 443：www 轉到不帶 www 的網址 ----------
server {
    listen 443 ssl;
    http2 on;
    server_name www.travel-scheduler.dev;

    return 301 https://travel-scheduler.dev$request_uri;
}

# ---------- 443：真正的網站 ----------
server {
    listen 443 ssl default_server;
    http2 on;
    server_name travel-scheduler.dev;

    # 告訴瀏覽器：接下來一年，這個網域只用 https 連
    add_header Strict-Transport-Security "max-age=31536000" always;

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

| 這一段 | 做什麼 |
|---|---|
| 最上面（`server` 外面） | 所有 `server` 都適用：不顯示版本號、憑證在哪裡、加密連線的快取 |
| 80 的 `server` | 只做兩件事：給紙條、其他全部 301 到 `https://travel-scheduler.dev` |
| 443 的第一個 `server`（`www`） | 轉到不帶 `www` 的網址（`www` 也在憑證上，瀏覽器才不會跳警告） |
| 443 的第二個 `server` | 真正的網站：跟原本 80 做的事一樣，交給前端；多了 HSTS。`default_server`：用 IP 或其他名字連到 443 的，也交給它 |
| `$request_uri` | 原本網址的路徑和參數（例如 `/trips/5?x=1`），轉址時整個帶過去 |

`docker-compose.prod.yml` 的 `nginx` 整段變成：

```yaml
  # 前門：只有它開放到外面（80、443 埠）
  nginx:
    image: nginx:1.30.6-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      # 把整個 nginx 資料夾放進去，蓋掉 Nginx 預設的設定（掛資料夾，不要只掛一個檔案）
      - ./nginx:/etc/nginx/conf.d:ro
      # Let's Encrypt 驗證網域用的檔案：主機上的 certbot 寫進去，Nginx 只讀
      - /var/www/certbot:/var/www/certbot:ro
      # 憑證：整個 /etc/letsencrypt 掛進來。live 裡的檔案其實是捷徑，指到 archive 裡真正的檔案，只掛 live 會找不到
      - /etc/letsencrypt:/etc/letsencrypt:ro
    depends_on:
      - frontend
```

（改了兩個地方：`ports` 多 `443`；`volumes` 多 `/etc/letsencrypt`。最上面的註解也改成 80、443。）

```bash
cd ~/Desktop/travel-scheduler
git add nginx/default.conf docker-compose.prod.yml
git commit -m "第 10 課第 5 段下：HTTPS（Let's Encrypt）、http 和 www 都轉到 https"
git push
```

#### 步驟 59：更新主機【主機】

```bash
cd ~/travel-scheduler
git pull
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec nginx nginx -t
docker compose -f docker-compose.prod.yml ps -a
```

- `nginx -t`：檢查設定，印出 `syntax is ok`、`test is successful`。
- `ps -a`：`nginx` 的 PORTS 多了 `443`，7 個容器都跟之前一樣。

#### 步驟 60：登入的手環只走 https、地圖金鑰換成網域【主機】＋【網頁】

【主機】：

```bash
nano backend/.env.prod
```

`COOKIE_SECURE=false` 改成 `COOKIE_SECURE=true` → `Ctrl + O`、Enter、`Ctrl + X`。然後：

```bash
grep COOKIE_SECURE backend/.env.prod
docker compose -f docker-compose.prod.yml up -d --build
```

印出 `COOKIE_SECURE=true`；`backend`、`worker` 會換成新的容器（設定改了）。Mac 上的 `backend/.env.prod` **不要改**（Mac 上是 http）。

【網頁】Google Cloud →「API 和服務」→「憑證」→ 瀏覽器地圖那把 →「網站」限制：

- **新增** `https://travel-scheduler.dev/*`
- **刪掉** `http://52.196.225.127/*`（用 IP 連會被轉到網域，用不到了）
- `http://localhost:3000/*` 留著（開發要用）

→ 儲存。最多 5 分鐘生效。

#### 步驟 61：從外面測【Mac】＋【瀏覽器】

```bash
curl -I http://travel-scheduler.dev
curl -I https://travel-scheduler.dev
curl -I https://www.travel-scheduler.dev
curl -I http://52.196.225.127
echo | openssl s_client -connect travel-scheduler.dev:443 -servername travel-scheduler.dev 2>/dev/null | openssl x509 -noout -issuer -enddate
```

| 指令 | 應該看到 |
|---|---|
| `http://網域` | `301`，`Location: https://travel-scheduler.dev/` |
| `https://網域` | `HTTP/2 200`，有 `strict-transport-security` |
| `https://www…` | `301`，`Location: https://travel-scheduler.dev/` |
| `http://IP` | `301`，`Location: https://travel-scheduler.dev/` |
| `openssl` | `issuer` 有 `Let's Encrypt`；`notAfter` 是大約 90 天後 |

瀏覽器打開 `https://travel-scheduler.dev`：

| | 做什麼 | 應該看到 |
|---|---|---|
| ① | 網址列 | 有鎖頭，沒有警告 |
| ② | 登入（網域是新的網址，要重新登入；第 4 段下註冊的帳號還在） | 登入成功，重新整理還是登入的狀態 |
| ③ | 編輯頁 | 地圖出得來（如果是「Oops」，等 5 分鐘再重新整理） |
| ④ | AI 搜尋一個新的城市 | 進度一步一步出來（SSE 經過 HTTPS 正常） |
| ⑤ | 無痕視窗開分享頁 | 看得到 |

#### 步驟 62：確認會自動更新【主機】

```bash
systemctl list-timers | grep certbot
sudo certbot renew --dry-run --run-deploy-hooks
```

- 第一行：看得到 `snap.certbot.renew.timer`，`NEXT` 是下一次檢查的時間。
- 第二行：用測試環境**模擬**一次更新，`--run-deploy-hooks` 讓 deploy hook 也跑一次（叫 Nginx 重新讀）。最後印出 `Congratulations, all simulated renewals succeeded`。

以後想知道憑證還剩幾天：`sudo certbot certificates`（例如每個月看一次；或第 6 段再設一個會寄信提醒的檢查）。

#### 步驟 63：回報給我

1. 步驟 56：`curl` 有沒有印出 `hello`。
2. 步驟 57：`sudo certbot certificates` 的結果（憑證是公開的，貼給我沒關係；**不要**貼 `privkey.pem` 的內容）。
3. 步驟 59：`nginx -t`、`ps -a` 的結果。
4. 步驟 61：五個指令的結果，瀏覽器 ①～⑤ 哪些正常。
5. 步驟 62：兩行的結果。

### 3. 這一段結束後

```
travel-scheduler 專案
├── nginx/default.conf        ← 改：80 只給紙條、轉 https；443 是網站（HTTP/2、HSTS），www 轉到不帶 www
└── docker-compose.prod.yml   ← 改：nginx 開 443、掛 /var/www/certbot、/etc/letsencrypt

Lightsail 主機
├── 防火牆：多了 443（所有人）
├── certbot（snap）：一天檢查兩次，快到期自動更新，更新完叫 Nginx 重新讀
├── /var/www/certbot/          ← 紙條放這裡
├── /etc/letsencrypt/          ← 憑證、私鑰
└── backend/.env.prod          ← COOKIE_SECURE=true

Google Cloud
└── 瀏覽器地圖金鑰：https://travel-scheduler.dev/*、http://localhost:3000/*

https://travel-scheduler.dev   ← 網站（http、www、IP 都會轉到這裡）
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| HTTPS 誰做 | Cloudflare 代理（橘色雲）：瀏覽器到 Cloudflare 是 HTTPS | 主機自己：Let's Encrypt 的憑證，Nginx 開 443 |
| Cloudflare／主機之間 | HTTP（Nginx 只聽 80） | 沒有 Cloudflare 在中間，瀏覽器直接用 HTTPS 連到主機 |
| 憑證更新 | Cloudflare 自己處理 | certbot 自動更新＋deploy hook 叫 Nginx 重新讀 |
| http、www | 交給 Cloudflare | Nginx 自己 301 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 步驟 56 的 `curl` 印出 `404` | `location` 沒加、加錯位置，或 `volumes` 沒掛 `/var/www/certbot` | 對照步驟 55；`docker compose -f docker-compose.prod.yml exec nginx ls /var/www/certbot/.well-known/acme-challenge` 要看得到 `test.txt` |
| 步驟 56 的 `curl` 連到 Cloudflare 的 IP、或說找不到主機 | 你家的網路還記著舊的 DNS | 等 30 分鐘；或在 `curl` 加 `--resolve travel-scheduler.dev:80:52.196.225.127` 先測 |
| certbot：`Invalid response from …/.well-known/acme-challenge/…: 404` | 同上：Nginx 沒把紙條給出去 | 回步驟 56 先自己測 |
| certbot：`Timeout during connect (likely firewall problem)` | 80 被擋了，或 DNS 不是指到主機（例如又變成橘色雲） | Lightsail 的 HTTP（80）要開著；`dig +short @1.1.1.1 travel-scheduler.dev` 要是 `52.196.225.127` |
| certbot：`too many failed authorizations recently` | 短時間失敗太多次，Let's Encrypt 暫時擋你 | 等 1 小時；以後先 `--dry-run` |
| 步驟 59 之後 `nginx` 一直 `Restarting` | 憑證還沒拿到，或 `/etc/letsencrypt` 沒掛進去：`cannot load certificate` | `docker compose -f docker-compose.prod.yml logs nginx` 看最後幾行；`sudo certbot certificates` 確認有憑證 |
| `https://` 一直轉圈、最後連不上 | Lightsail 沒開 443 | 步驟 54 |
| 地圖「Oops! Something went wrong」 | 瀏覽器金鑰的網站限制沒有 `https://travel-scheduler.dev/*` | 步驟 60；等 5 分鐘 |
| 只改了 `nginx/default.conf`（Compose 沒改），`up -d` 之後沒變化 | Compose 只看 `docker-compose.prod.yml` 有沒有改；設定檔的內容改了它不知道 | `docker compose -f docker-compose.prod.yml exec nginx nginx -t` 確認沒錯，再 `exec nginx nginx -s reload` |
| `renew --dry-run --run-deploy-hooks` 印出 `Hook 'deploy-hook' ran with error output: … [notice] … signal process started`（2026-12-04 遇到） | 不是錯誤：`nginx -s reload` 把通知寫在錯誤輸出，certbot 只要看到錯誤輸出就照抄 | 最後一行是 `all simulated renewals succeeded` 就沒問題 |
| 憑證過期了：瀏覽器整頁寫「你的連線不是私人連線」（`NET::ERR_CERT_DATE_INVALID`），而且**沒有「繼續前往」的按鈕** | 自動更新失敗，沒人發現。`.dev` 有 HSTS，瀏覽器不讓人略過憑證錯誤，等於網站掛了（主機、容器其實都還在跑） | SSH 不受影響（SSH 用的是自己的金鑰，跟網站的憑證無關）：`ssh travel` → `sudo certbot renew`（成功的話 deploy hook 會自動叫 Nginx 重新讀）。失敗就看錯誤訊息，最常見的是 80 被擋、DNS 變了（例如變成橘色雲）、Nginx 沒在跑；對照上面幾行 |
| Mac 上 `docker compose -f docker-compose.prod.yml up` 失敗 | 要掛主機上的 `/var/www/certbot`、`/etc/letsencrypt`，Mac 上沒有 | 正常：從第 5 段下開始，正式環境的 Compose 只在主機上用 |

### 📌 這一段的 3 個重點

1. **憑證 = 網站的身分證**，Let's Encrypt 用「放紙條」確認網域是你的，所以 **80 要一直開著**。
2. **雞生蛋**：先讓 Nginx 能給紙條，拿到憑證之後，才加上 HTTPS 的設定。
3. **自動更新 + deploy hook**：certbot 快到期自動換新憑證，換完叫 Nginx 重新讀。Let's Encrypt 不寄信了，要自己偶爾看 `sudo certbot certificates`。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 有了 HTTPS 之後，為什麼 80 埠還不能關？
2. 為什麼不一次把 HTTPS 的設定寫好，要分兩次改？
3. certbot 自動更新了憑證，如果沒有 deploy hook，會發生什麼事？
4. `privkey.pem` 和 `fullchain.pem`，哪一個可以給別人看？

<details>
<summary>點開看解答</summary>

1. 兩個原因：Let's Encrypt 每次更新憑證都要從 `http://` 拿紙條，80 關了就更新不了，90 天後憑證過期，網站就打不開；還有人會直接打 `http://`，要靠 80 把他們轉到 `https://`。
2. HTTPS 的設定要寫憑證的位置，檔案不存在 Nginx 就開不起來，整個網站都會掛。但憑證要靠 Nginx 給紙條才拿得到。所以先只加「給紙條」，拿到憑證再加 HTTPS。
3. 新的憑證已經在硬碟上，但 Nginx 還在用記憶體裡舊的那張。舊的到期那天，網站就會跳憑證過期的警告，直到有人重開 Nginx。
4. `fullchain.pem`（憑證）本來就會送給每個連進來的瀏覽器，公開沒關係。`privkey.pem`（私鑰）只能在主機上：別人拿到就能冒充你的網站。

</details>

#### 你的實作紀錄（2026-12-04）

- 步驟 54～59 完成（我從外面、主機上檢查）：
  - `http://網域`、`https://www…`、`http://52.196.225.127` 都 301 到 `https://travel-scheduler.dev/`；`https://travel-scheduler.dev` 是 **HTTP/2 200**，有 HSTS ✅
  - 憑證：Let's Encrypt（`YE1`），兩個名字都在上面，到期 **2027-03-04**（還剩 89 天），金鑰類型 ECDSA（certbot 5 的預設）✅
  - 自動更新：`snap.certbot.renew.timer` 在跑；更新設定是 `webroot`、`/var/www/certbot`，`renew_hook = docker exec travel-prod-nginx-1 nginx -s reload` ✅
  - `COOKIE_SECURE=true`，`backend`、`worker` 已經換成新的容器 ✅
  - 兩次的 commit：`edda58a`（驗證路徑）、`9d7b331`（HTTPS）
- 步驟 60：瀏覽器地圖金鑰加了 `https://travel-scheduler.dev/*`、刪了 IP 那一行 ✅
- 步驟 61：瀏覽器 ①～⑤ 全部正常（鎖頭、登入、地圖、AI 搜尋、分享頁）✅
- 步驟 62：計時器下一次 17:28（UTC）；`renew --dry-run --run-deploy-hooks` → `Congratulations, all simulated renewals succeeded` ✅。中間那行 `Hook 'deploy-hook' ran with error output: … signal process started` 不是錯誤：`nginx -s reload` 把「已經送出重新讀取的訊號」這句通知寫在錯誤輸出（stderr），certbot 看到就照抄。

---

## 第 6 段：作品集收尾

網站上線了，這一段讓它「可以放心長期放著、給面試官看」。

> 2026-12-04 決定：順序照下表；備份用「Lightsail 自動快照＋每天 pg_dump」兩層（每月約 0.5～1 美元）；**不做共用的示範帳號**（任何人都能刪改它的行程、AI 額度也會被第一個人用完）。訪客不登入就能建行程、排行程，熱門城市先準備好（不登入也搜得到），首頁的公開行程用你自己的帳號建。

| 小段 | 做什麼 | 為什麼排這裡 |
|---|---|---|
| （1）備份 | Lightsail 自動快照、每天 pg_dump、還原演練 | 從現在起可能有別人的資料，先保護 |
| （2）監控 | 網站掛了寄信；備份沒跑、憑證快到期也寄信 | 出事要先知道 |
| （3）程式補強 | AI 失敗時退還次數；交通時間、照片的 API 加保護；拿掉 `X-Powered-By` | 開始邀請人來看之前 |
| （4）示範資料 | 熱門城市先準備好；首頁放幾個公開行程 | 程式補好、有備份之後再放 |
| （5）README | 給面試官看的 GitHub 首頁：截圖、架構、技術選擇 | 最後寫，截圖才是最終的樣子 |

## 第 6 段（1）：備份

### 開始前查到的、測過的（2026-12-04）

| 問題 | 結果 |
|---|---|
| Lightsail 自動快照多少錢？ | 打開不用錢，只算快照佔的空間：**每 GB 每月 0.05 美元**。第一張是完整的，之後每張只算「跟上一張比，有變動的部分」。主機硬碟用了大約 7.5 GB，估計每月 0.5～1 美元 |
| 會留幾張？ | 最近 **7 張**（每天一張），第 8 張進來就刪最舊的。想永久留某一張，可以複製成「手動快照」 |
| 什麼時候拍？ | 自己選整點（**UTC 時間**），會在那個時間之後 45 分鐘內拍好 |
| 要注意的 | **刪掉主機，它的自動快照也會一起被刪**（手動快照不會） |
| pg_dump 備份腳本（在 Mac 上用 PostgreSQL 17 模擬） | 跑一次：產生 `travel-…dump`，權限 `-rw-------` ✅；一個月前的舊檔被刪掉、上次失敗留下的 `.tmp` 被清掉 ✅；資料庫沒開時：回報錯誤（exit 1），**不會**留下一個看起來像備份、其實是壞的檔案 ✅ |
| 還原演練（模擬） | 還原到另一個資料庫，筆數跟原本一樣 ✅，測完刪掉 |

資料來源：[Lightsail 快照常見問題（價格、保留張數）](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-faq-snapshots.html)、[設定自動快照](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-configuring-automatic-snapshots.html)、[改自動快照的時間](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-changing-automatic-snapshot-time.html)、[PostgreSQL：pg_dump](https://www.postgresql.org/docs/17/app-pgdump.html)、[PostgreSQL：pg_restore](https://www.postgresql.org/docs/17/app-pgrestore.html)

### 1. 學到的觀念

#### 兩層備份：各自擋不同的壞事

| | Lightsail 自動快照 | pg_dump |
|---|---|---|
| 備份什麼 | **整台主機**的硬碟（系統、Docker、資料庫、憑證、`.env`…） | 只有**資料庫**，匯出成一個檔案 |
| 放在哪裡 | 主機**以外**（AWS 幫你存） | 主機的硬碟上（`~/backups/db`） |
| 留多久 | 7 天 | 14 天 |
| 擋得住 | 主機壞掉、被刪、整台設定被改壞 | 程式寫錯把資料弄亂、不小心刪了資料：只要把資料庫還原到某一天 |
| 怎麼還原 | 用快照**開一台新主機**，把固定 IP 接過去 | `pg_restore` 倒回資料庫，其他都不用動 |

pg_dump 每天台灣時間 02:00 跑，快照 03:00 拍：**當天的 pg_dump 檔案也會被拍進快照**，所以 pg_dump 也間接有了「放在主機以外」的一份。

像店裡的帳本：pg_dump 是每天晚上把帳本影印一份放在店裡的抽屜（要查哪天的帳很方便）；快照是每天把整間店拍照存到銀行保險箱（店燒掉了也還在）。

#### 沒有還原過的備份，不算備份

很多人是到真的出事才發現：備份檔是空的、少了某張表、或是根本不知道怎麼還原。所以做好備份後，馬上**演練一次還原**：還原到另一個資料庫（`travel_restore_test`），數一數筆數跟正式的一樣，再刪掉。正式的資料庫完全不會被碰到。

#### cron：每天定時做一件事

```
0 18 * * * ubuntu /home/ubuntu/travel-scheduler/scripts/backup-db.sh >> /home/ubuntu/backups/backup.log 2>&1
│ │  │ │ │ │      └ 要跑的指令；>> 把結果接在記錄檔後面，2>&1 連錯誤訊息一起記
│ │  │ │ │ └ 用哪個使用者跑
│ │  │ │ └ 星期幾（* = 每天）
│ │  │ └ 月
│ │  └ 日
│ └ 時（18 點）
└ 分（0 分）
```

主機用的是 **UTC** 時間：UTC 18:00 = 台灣 02:00。

### 2. 實作步驟

#### 步驟 64：打開 Lightsail 自動快照【網頁】

Lightsail → 主機 `travel-scheduler` →「**Snapshots**」（快照）分頁：

1. 「**Automatic snapshots**」（自動快照）那一區，點開關 → 跳出確認 → 確認。
2. 同一區按「**Change snapshot time**」（改快照時間）→ 選 **19:00 UTC**（台灣 03:00）→「Change」。

（時間只能選整點，而且要比現在晚 30 分鐘以上；如果今天已經拍過，明天才照新的時間。）

#### 步驟 65：備份腳本【Mac】

新增 `scripts/backup-db.sh`（專案最外層多一個 `scripts` 資料夾）：

```bash
#!/usr/bin/env bash
# 每天備份資料庫：用 pg_dump 匯出成一個檔案，留最近 14 天
# 主機的 /etc/cron.d/travel-backup 每天叫它一次（第 10 課第 6 段）
set -euo pipefail
umask 077  # 備份檔裡有會員資料（包括密碼雜湊），只有自己能讀

BACKUP_DIR="$HOME/backups/db"
KEEP_DAYS=14

mkdir -p "$BACKUP_DIR"
cd "$HOME/travel-scheduler"

# 先寫到 .tmp，成功了才改成正式的名字：失敗時不會留下一個壞掉、看起來卻像備份的檔案
FILE="$BACKUP_DIR/travel-$(date -u +%Y%m%d-%H%M).dump"
rm -f "$BACKUP_DIR"/*.tmp
docker compose -f docker-compose.prod.yml exec -T db \
  pg_dump -U travel -d travel_scheduler --format=custom > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"

# 刪掉超過 KEEP_DAYS 天的舊備份
find "$BACKUP_DIR" -name "travel-*.dump" -mtime +"$KEEP_DAYS" -delete

echo "$(date -u '+%F %T') OK $FILE $(du -h "$FILE" | cut -f1)"
```

| 寫法 | 意思 |
|---|---|
| `set -euo pipefail` | 任何一行失敗就停下來（不然前面失敗了，後面還是會印 OK） |
| `umask 077` | 這個腳本建的檔案、資料夾，只有自己能讀寫 |
| `exec -T db pg_dump …` | 在 `db` 容器裡跑 `pg_dump`，結果從 `>` 存到主機上的檔案。`-T`：不要假裝是終端機，不然二進位的備份檔會被弄壞 |
| `--format=custom` | PostgreSQL 自己的格式：有壓縮，用 `pg_restore` 還原，可以只還原某幾張表 |
| `find … -mtime +14 -delete` | 刪掉修改時間超過 14 天的備份 |

設成可以執行、commit：

```bash
cd ~/Desktop/travel-scheduler
chmod +x scripts/backup-db.sh
git add scripts/backup-db.sh
git commit -m "第 10 課第 6 段：資料庫備份腳本"
git push
```

（`chmod +x` 會記在 git 裡，主機 `git pull` 下來也是可以執行的。）

#### 步驟 66：在主機上先手動跑一次【主機】

```bash
cd ~/travel-scheduler
git pull
./scripts/backup-db.sh
ls -l ~/backups/db
```

- 印出一行 `… OK /home/ubuntu/backups/db/travel-…dump 大小` 就對了。
- `ls -l`：檔案權限是 `-rw-------`。

#### 步驟 67：每天自動跑【主機】

整段一起貼（從 `sudo tee` 到最後的 `EOF`）：

```bash
sudo tee /etc/cron.d/travel-backup <<'EOF'
0 18 * * * ubuntu /home/ubuntu/travel-scheduler/scripts/backup-db.sh >> /home/ubuntu/backups/backup.log 2>&1
EOF
```

- 它會把寫進去的那一行印出來。
- `/etc/cron.d/` 裡的檔案，cron 會自己讀，不用重開什麼。檔名不能有 `.`。
- 明天之後看記錄：`tail ~/backups/backup.log`，每天多一行 `OK`。

#### 步驟 68：還原演練【主機】

還原到一個**測試用**的資料庫，跟正式的比筆數，再刪掉。一行一行貼：

```bash
cd ~/travel-scheduler
LATEST=$(ls -t ~/backups/db/travel-*.dump | head -1)
echo $LATEST
docker compose -f docker-compose.prod.yml exec -T db createdb -U travel travel_restore_test
docker compose -f docker-compose.prod.yml exec -T db pg_restore -U travel -d travel_restore_test --no-owner < $LATEST
docker compose -f docker-compose.prod.yml exec -T db psql -U travel -d travel_restore_test -c "select (select count(*) from users) as users, (select count(*) from trips) as trips, (select count(*) from destinations) as destinations"
docker compose -f docker-compose.prod.yml exec -T db psql -U travel -d travel_scheduler -c "select (select count(*) from users) as users, (select count(*) from trips) as trips, (select count(*) from destinations) as destinations"
docker compose -f docker-compose.prod.yml exec -T db dropdb -U travel travel_restore_test
```

| 指令 | 做什麼 |
|---|---|
| `LATEST=$(…)` | 找最新的備份檔，記在 `LATEST` 這個變數裡 |
| `createdb … travel_restore_test` | 開一個空的測試資料庫 |
| `pg_restore … < $LATEST` | 把備份倒進測試資料庫（`--no-owner`：不管原本是誰建的） |
| 兩行 `psql` | 測試的、正式的各數一次：users、trips、destinations 的筆數要**一樣**（中間有人新增資料的話，正式的會比較多） |
| `dropdb` | 測完刪掉測試資料庫 |

#### 步驟 69：回報給我

1. 步驟 64：自動快照打開了沒、時間設幾點。
2. 步驟 66：腳本印出的那一行、`ls -l` 的結果。
3. 步驟 67：`cat /etc/cron.d/travel-backup` 的結果。
4. 步驟 68：兩次筆數。

明天（12/5）之後再補：`tail ~/backups/backup.log`（cron 有沒有自己跑），和 Snapshots 分頁有沒有出現第一張自動快照。

### 萬一真的要還原（先不要做）

**只是資料壞了**（主機正常）：先跟我說。大致是：停掉後端和 worker（才不會有人在寫資料）→ 刪掉正式資料庫、建一個空的 → 用 `pg_restore` 倒回去 → 開回後端和 worker。

**整台主機壞了**：Lightsail → Snapshots → 選一張自動快照 →「Create new instance」（用快照開一台新的主機）→ 把固定 IP 從舊主機拆下來、接到新主機。網域、Google 金鑰都指著固定 IP，不用改。

### 3. 這一段結束後

```
travel-scheduler 專案
└── scripts/backup-db.sh        ← 新增：pg_dump 備份，留 14 天

Lightsail 主機
├── /etc/cron.d/travel-backup   ← 新增：每天 UTC 18:00（台灣 02:00）跑備份
└── ~/backups/
    ├── db/travel-….dump        ← 每天一個
    └── backup.log              ← 每天一行 OK

Lightsail
└── 自動快照：每天 UTC 19:00（台灣 03:00），留 7 張
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 資料庫在哪裡 | AWS RDS（託管的資料庫，AWS 自己會備份） | 主機上的 Docker 容器，所以**備份要自己做** |
| 備份 | RDS 的自動備份 | Lightsail 自動快照（整台）＋每天 pg_dump（資料庫） |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `./scripts/backup-db.sh: Permission denied` | 沒有 `chmod +x`，或 commit 之前沒做 | Mac 上 `chmod +x scripts/backup-db.sh`、commit、push；主機 `git pull` |
| 腳本印出 `service "db" is not running` | 資料庫容器沒在跑 | `docker compose -f docker-compose.prod.yml ps -a` 看 `db`；備份不會留下壞檔案，修好再跑 |
| `backup.log` 隔天還是空的 | cron 的那一行打錯、檔名有 `.`、最後沒有換行 | `cat /etc/cron.d/travel-backup` 對照步驟 67；`grep CRON /var/log/syslog \| tail` 看 cron 有沒有跑 |
| `createdb: database "travel_restore_test" already exists` | 上次演練到一半，沒刪掉 | 先跑最後那行 `dropdb`，再從頭做 |
| 步驟 68 測試的筆數比正式的少很多 | 備份檔是很久以前的，或還原時有錯誤 | 看 `echo $LATEST` 的日期；`pg_restore` 有印錯誤的話貼給我 |
| Snapshots 分頁一直沒有自動快照 | 開關沒打開，或還沒到時間（時間之後 45 分鐘內才會拍） | 隔天再看；還是沒有就截圖給我 |

### 📌 這一段的 3 個重點

1. **兩層備份**：快照在主機以外（整台救得回來）；pg_dump 方便只還原資料庫。
2. **沒還原過的備份不算備份**：還原到測試資料庫、比筆數。
3. **cron + UTC**：主機的時間是 UTC，台灣要加 8 小時。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 已經有每天的 pg_dump 了，為什麼還要 Lightsail 快照？
2. 為什麼 pg_dump 排在快照的前一個小時？
3. 備份腳本為什麼要先寫到 `.tmp`，成功了才改名？
4. 要把整台主機刪掉重建之前，為什麼要先把自動快照複製成手動快照？

<details>
<summary>點開看解答</summary>

1. pg_dump 的檔案就在主機的硬碟上，主機壞了、被刪了，備份也一起沒了。快照存在主機以外，整台都救得回來。
2. 這樣當天的 pg_dump 檔案會被拍進快照裡，等於 pg_dump 也有一份放在主機以外。
3. 如果 pg_dump 跑到一半失敗，直接寫正式的檔名，就會留下一個「看起來像備份、其實是壞的」檔案；真的要還原時才發現不能用。先寫 `.tmp`，失敗了就只是一個 `.tmp`，下次會被清掉。
4. 刪掉主機，它的自動快照會一起被刪；手動快照不會。

</details>

#### 你的實作紀錄（2026-12-05）

- 步驟 64：自動快照打開了，時間台灣 03:00（UTC 19:00）✅
- 步驟 65、66：`backup-db.sh` 拉到主機是 `100755`（可以執行）；手動跑一次 → `travel-20261205-1113.dump`（21 KB，`-rw-------`）；`~/backups`、`~/backups/db` 都是 `drwx------` ✅
- 步驟 67：`/etc/cron.d/travel-backup` 是 root 的、`-rw-r--r--`，那一行最後有換行；cron 服務在跑 ✅。第一次自動跑：UTC 12/5 18:00（台灣 12/6 02:00）
- 我用 `pg_restore --list`（只讀，不碰資料庫）看了備份檔：6 張表的資料都在（`alembic_version`、`destinations`、`itinerary_items`、`trip_places`、`trips`、`users`）✅
- 正式資料庫現在：users 1、trips 0、destinations 30、itinerary_items 0
- 還沒做：步驟 68 還原演練

## 第 6 段（2）：監控

### 開始前查到的、測過的（2026-12-05）

| 問題 | 結果 |
|---|---|
| UptimeRobot 免費方案 | 50 個監控、**每 5 分鐘**檢查一次。**憑證到期提醒要付費**（免費方案不檢查憑證），所以憑證另外用下面的方法 |
| Healthchecks.io 免費方案（Hobbyist） | **20 個檢查**，0 元。用法：工作做完就去打它給的網址（`https://hc-ping.com/…`）「打卡」；超過時間沒打卡，就寄信 |
| 現在的 `/health` | 不在 `/api` 底下：從外面連會被 Nginx 交給前端，前端只轉 `/api/…`，所以拿到的是前端的 404。而且只回 `ok`，不檢查資料庫、Redis。沒有其他地方用到它 |
| 新的 `/api/health`（在 Mac 上用臨時的 PostgreSQL、Redis 測） | 兩個都正常 → `200 {"status":"ok"}`；停掉 Redis → **500**；停掉 PostgreSQL → **500**（都是馬上回，不會卡住）；開回來 → 自動恢復 200 |
| 憑證檢查腳本 | 用你網站真的憑證測：門檻 20 天 → OK；門檻 100 天 → 不 OK（只剩 89 天）。主機上的 OpenSSL 3.0.13 結果一樣，主機也連得到自己的網域 |
| 打卡（用本機的假伺服器接） | 備份成功 → 打卡 ✅；資料庫停掉、備份失敗 → **沒打卡** ✅；憑證 OK → 打卡 ✅；憑證不 OK → 沒打卡 ✅；沒有 `~/.healthchecks` → 照常做、不打卡 ✅ |

資料來源：[Healthchecks.io 價格](https://healthchecks.io/pricing)、[Healthchecks.io 常見問題](https://healthchecks.io/faq)、[UptimeRobot：憑證監控是付費功能](https://help.uptimerobot.com/en/articles/11358746-ssl-certificate-expiration-and-errors)、[UptimeRobot 使用條款](https://uptimerobot.com/terms)、[OpenSSL x509（-checkend）](https://docs.openssl.org/3.0/man1/openssl-x509/)

### 1. 學到的觀念

#### 兩種監控：「從外面敲門」和「做完了打卡」

| | UptimeRobot | Healthchecks.io |
|---|---|---|
| 怎麼運作 | 它**主動**每 5 分鐘連你的網站，連不上就寄信 | 它**等你**來打卡；超過時間沒打卡，就寄信 |
| 適合 | 網站有沒有活著 | 每天要做一次的事：備份、檢查憑證 |
| 像什麼 | 巡邏的保全，每 5 分鐘敲一次門 | 員工打卡機：今天沒打卡，主管就會收到通知 |

為什麼備份不能用「敲門」的？因為備份是主機自己在半夜做的，外面看不到。反過來，**做完才打卡**還有一個好處：主機整台掛掉、cron 沒跑、腳本出錯，**全部都是「沒打卡」**，一個檢查就全部抓得到。

#### 我們要監控的 4 件事

| 監控 | 服務 | 抓得到什麼 |
|---|---|---|
| `https://travel-scheduler.dev` | UptimeRobot | 主機、Nginx、前端掛了；憑證過期（連不上） |
| `https://travel-scheduler.dev/api/health` | UptimeRobot | 後端、資料庫、Redis 任何一個掛了 |
| 備份（每天 UTC 18:00） | Healthchecks.io | 備份失敗、cron 沒跑、主機掛了 |
| 憑證（每天 UTC 20:00） | Healthchecks.io | 憑證剩不到 20 天：自動更新壞了，或 Nginx 沒讀新的憑證 |

憑證為什麼抓「剩不到 20 天」？certbot 大約剩 30 天時就會換新。正常的話永遠不會低於 30 天；低於 20 天，代表自動更新已經失敗十天了，還有 20 天可以修。

#### 健康檢查（health check）API

業界的習慣：後端開一個專門給監控用的網址，**真的去碰一下**資料庫和 Redis，都通才回 200。放在 `/api` 底下，從外面連的時候，Nginx → 前端 → 後端 → 資料庫、Redis 整條路都會被檢查到。

#### 打卡網址不進 git

打卡網址等於「通行證」：別人拿到，就能一直替你打卡，備份壞了你也不會知道。所以它放在主機的 `~/.healthchecks`（跟 `.env` 一樣，不進 git），兩個腳本都去讀它。

### 2. 實作步驟

#### 步驟 70：改程式【Mac】

**① `backend/main.py`**：最上面的 import 改成：

```python
from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session

from core.database import get_db
from core.redis import redis_client
from router import auth, destinations, itinerary, legs, search, trips, places, share
```

最下面原本的 `/health` 整段換成：

```python
# 給監控（UptimeRobot）用：資料庫、Redis 都連得上，才回 ok。
# 任何一個連不上就會出錯（500），監控就知道網站有問題。
# 放在 /api 底下：從外面經過 Nginx → 前端 → 後端，整條路都會被檢查到
@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("select 1"))
    redis_client.ping()
    return {"status": "ok"}
```

- `text("select 1")`：最簡單的 SQL，只是確認資料庫有回應。
- `redis_client.ping()`：問 Redis「你在嗎？」，沒回應就丟錯誤。
- 不用自己寫 `try`：出錯了 FastAPI 會自動回 500，監控要的就是這個。

**② `scripts/backup-db.sh`** 整個換成（多了兩段：讀 `~/.healthchecks`、最後打卡）：

```bash
#!/usr/bin/env bash
# 每天備份資料庫：用 pg_dump 匯出成一個檔案，留最近 14 天
# 主機的 /etc/cron.d/travel-backup 每天叫它一次；成功了去 Healthchecks.io 打卡（第 10 課第 6 段）
set -euo pipefail
umask 077  # 備份檔裡有會員資料（包括密碼雜湊），只有自己能讀
# Healthchecks.io 的打卡網址放在主機的 ~/.healthchecks（不進 git）。沒有這個檔案就不打卡
if [ -f "$HOME/.healthchecks" ]; then . "$HOME/.healthchecks"; fi

BACKUP_DIR="$HOME/backups/db"
KEEP_DAYS=14

mkdir -p "$BACKUP_DIR"
cd "$HOME/travel-scheduler"

# 先寫到 .tmp，成功了才改成正式的名字：失敗時不會留下一個壞掉、看起來卻像備份的檔案
FILE="$BACKUP_DIR/travel-$(date -u +%Y%m%d-%H%M).dump"
rm -f "$BACKUP_DIR"/*.tmp
docker compose -f docker-compose.prod.yml exec -T db \
  pg_dump -U travel -d travel_scheduler --format=custom > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"

# 刪掉超過 KEEP_DAYS 天的舊備份
find "$BACKUP_DIR" -name "travel-*.dump" -mtime +"$KEEP_DAYS" -delete

echo "$(date -u '+%F %T') OK $FILE $(du -h "$FILE" | cut -f1)"

# 告訴 Healthchecks.io「今天的備份做完了」。哪天沒打卡，它就寄信給你
if [ -n "${HC_BACKUP_URL:-}" ]; then
  curl -fsS -m 10 --retry 5 -o /dev/null "$HC_BACKUP_URL"
fi
```

**③ 新增 `scripts/check-cert.sh`**：

```bash
#!/usr/bin/env bash
# 每天檢查網站「正在用」的憑證：還有 MIN_DAYS 天以上，才去 Healthchecks.io 打卡
# 沒打卡 → Healthchecks.io 寄信。代表自動更新壞了，或 Nginx 沒有重新讀新的憑證
# 主機的 /etc/cron.d/travel-cert 每天叫它一次（第 10 課第 6 段）
set -euo pipefail
# Healthchecks.io 的打卡網址放在主機的 ~/.healthchecks（不進 git）。沒有這個檔案就不打卡
if [ -f "$HOME/.healthchecks" ]; then . "$HOME/.healthchecks"; fi

DOMAIN="travel-scheduler.dev"
MIN_DAYS="${MIN_DAYS:-20}"

# 像瀏覽器一樣連到網站拿憑證，再問「MIN_DAYS 天後還有效嗎？」（-checkend 的單位是秒）
if echo | openssl s_client -connect "$DOMAIN:443" -servername "$DOMAIN" 2>/dev/null \
    | openssl x509 -noout -checkend $((MIN_DAYS * 86400)) >/dev/null; then
  echo "$(date -u '+%F %T') OK 憑證還有 $MIN_DAYS 天以上"
  if [ -n "${HC_CERT_URL:-}" ]; then
    curl -fsS -m 10 --retry 5 -o /dev/null "$HC_CERT_URL"
  fi
else
  echo "$(date -u '+%F %T') 注意：憑證剩不到 $MIN_DAYS 天，或連不上網站"
  exit 1
fi
```

| 寫法 | 意思 |
|---|---|
| `. "$HOME/.healthchecks"` | 把那個檔案裡的 `HC_…=網址` 讀進來（`.` 就是「讀進來執行」） |
| `${HC_BACKUP_URL:-}` | 有設定就是那個網址，沒設定就是空字串（不加 `:-`，`set -u` 會說變數不存在） |
| `curl -fsS -m 10 --retry 5 -o /dev/null` | 打卡：失敗算錯誤（`-f`）、不印進度、最多等 10 秒、失敗重試 5 次、回應丟掉 |
| `openssl s_client … \| openssl x509 -checkend 秒數` | 像瀏覽器一樣連到網站、拿到憑證，再問「這麼多秒之後還有效嗎？」 |
| `MIN_DAYS="${MIN_DAYS:-20}"` | 預設 20 天；測試時可以在前面寫 `MIN_DAYS=100` 臨時改 |

確認後端、commit（`import main` 只抓得到 import 的錯；Mac 上的開發環境有開著的話，再跑 `curl http://localhost:8000/api/health`，函式裡面的打錯字才抓得到）：

```bash
cd ~/Desktop/travel-scheduler/backend
uv run python -c "import main; print('OK')"
cd ~/Desktop/travel-scheduler
chmod +x scripts/check-cert.sh
git add backend/main.py scripts/backup-db.sh scripts/check-cert.sh
git commit -m "第 10 課第 6 段：健康檢查 API、備份和憑證檢查會去 Healthchecks.io 打卡"
git push
```

#### 步驟 71：更新主機，試健康檢查【主機】＋【Mac】

【主機】：

```bash
cd ~/travel-scheduler
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

【Mac】：

```bash
curl https://travel-scheduler.dev/api/health
```

印出 `{"status":"ok"}` 就對了。

#### 步驟 72：UptimeRobot【網頁】

1. 到 https://uptimerobot.com 註冊（免費方案），信箱點驗證信。
2. 「**New monitor**」（新增監控）：
   - 類型：**HTTP / website monitoring**（HTTP(s)）
   - URL：`https://travel-scheduler.dev`
   - 間隔：**5 分鐘**（免費方案只能這樣）
   - 通知：勾你的 **email**（通常預設就勾了）
   - →「Create monitor」
3. 再新增一個，URL 填 `https://travel-scheduler.dev/api/health`，其他一樣。
4. 幾分鐘後，兩個都是綠色的 **Up**。

#### 步驟 73：Healthchecks.io【網頁】

1. 到 https://healthchecks.io 註冊（免費的 Hobbyist），用 email 登入。
2. 「**Add Check**」（新增檢查）：
   - 名字：`travel-backup`
   - Schedule（排程）：**Simple**；**Period**（多久打一次卡）**1 day**；**Grace**（寬限時間）**1 hour**
   - → 存檔
3. 再新增一個 `travel-cert`，排程一樣（1 day、1 hour）。
4. 點進每個檢查，會看到它的 **Ping URL**：`https://hc-ping.com/` 後面接一長串。先複製下來，下一步要用。**不要**貼到 git 或聊天。
5. 通知：左上角「Integrations」（整合），email 預設就開著，寄到你註冊的信箱。

#### 步驟 74：主機上設定打卡網址、加憑證檢查的排程【主機】

```bash
nano ~/.healthchecks
```

打兩行（網址換成步驟 73 複製的）：

```
HC_BACKUP_URL=https://hc-ping.com/travel-backup那一長串
HC_CERT_URL=https://hc-ping.com/travel-cert那一長串
```

`Ctrl + O`、Enter、`Ctrl + X`。然後：

```bash
chmod 600 ~/.healthchecks
mkdir -p ~/logs
```

加每天檢查憑證的排程（整段一起貼，到 `EOF`）：

```bash
sudo tee /etc/cron.d/travel-cert <<'EOF'
0 20 * * * ubuntu /home/ubuntu/travel-scheduler/scripts/check-cert.sh >> /home/ubuntu/logs/cert.log 2>&1
EOF
```

UTC 20:00 = 台灣 04:00。備份的排程（`/etc/cron.d/travel-backup`）**不用改**：腳本自己會去讀 `~/.healthchecks`。

先手動各跑一次，讓 Healthchecks.io 收到第一次打卡：

```bash
cd ~/travel-scheduler
./scripts/backup-db.sh
./scripts/check-cert.sh
```

兩行都印出 `OK`；到 Healthchecks.io 看，`travel-backup`、`travel-cert` 都從灰色變成綠色的 **up**。

#### 步驟 75（選做）：演練一次「網站掛了」【主機】

把後端停掉，看會不會收到信：

```bash
cd ~/travel-scheduler
docker compose -f docker-compose.prod.yml stop backend
```

等 5～10 分鐘：UptimeRobot 寄信說 `…/api/health` **Down**（首頁還是 Up：前端、Nginx 沒停）。收到後馬上開回來：

```bash
docker compose -f docker-compose.prod.yml start backend
```

再過幾分鐘，會收到 **Up** 的信。（這段時間網站的登入、搜尋都不能用。）

#### 步驟 76：回報給我

1. 步驟 71：`curl` 的結果。
2. 步驟 72：UptimeRobot 兩個監控是不是都 Up。
3. 步驟 74：手動跑兩個腳本印出的結果；Healthchecks.io 兩個檢查是不是都 up。
4. 步驟 75（有做的話）：有沒有收到 Down、Up 的信。

明天之後：`tail ~/backups/backup.log`、`tail ~/logs/cert.log` 各有一行 `OK`；Healthchecks.io 兩個檢查都還是綠的。

### 3. 這一段結束後

```
travel-scheduler 專案
├── backend/main.py           ← 改：/health 換成 /api/health（會檢查資料庫、Redis）
└── scripts/
    ├── backup-db.sh          ← 改：讀 ~/.healthchecks，成功了去打卡
    └── check-cert.sh         ← 新增：憑證剩 20 天以上才打卡

Lightsail 主機
├── ~/.healthchecks           ← 新增：兩個打卡網址（不進 git）
├── ~/logs/cert.log           ← 每天一行
└── /etc/cron.d/travel-cert   ← 新增：每天 UTC 20:00（台灣 04:00）

UptimeRobot：首頁、/api/health，每 5 分鐘
Healthchecks.io：travel-backup、travel-cert，每天要打卡，晚 1 小時就寄信
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 健康檢查 | `/health`：對資料庫 `SELECT 1`，3 秒逾時就回 503；Nginx 把 `/health` 直接轉給後端；給 **Docker 的 healthcheck** 用（不健康就自動重啟容器） | `/api/health`：碰資料庫和 Redis；經過 Nginx → 前端 → 後端整條路；給**外面的監控**用（不健康就寄信給你） |
| 外部監控 | 沒有看到 | UptimeRobot（網站）＋ Healthchecks.io（備份、憑證） |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `curl …/api/health` 拿到一整頁 HTML（404） | 主機還沒 `git pull`、`up -d --build`，還是舊的 `/health` | 步驟 71 |
| `curl …/api/health` 回 `Internal Server Error`，後端記錄最後是 `AttributeError: 'Redis' object has no attribute 'pint'. Did you mean: 'ping'?`（2026-12-05 遇到） | 打錯字。`import main` 只檢查得到 import 那幾行；函式**裡面**的打錯字，要真的跑到那一行才會出錯 | 改成 `ping()`，commit、push，主機 `git pull`、`up -d --build`。看錯誤：`docker compose -f docker-compose.prod.yml logs --tail 30 backend`，最後一行最重要 |
| 手動跑腳本印出 `OK`，但 Healthchecks.io 還是灰色 | `~/.healthchecks` 網址打錯、`=` 前後有空白，或兩行的網址貼反了 | `cat ~/.healthchecks` 對照 Healthchecks.io 上的 Ping URL |
| `curl: (22) The requested URL returned error: 404` | 打卡網址不對（少了一段、多了空白） | 同上 |
| Healthchecks.io 寄信說 `travel-backup` is **down** | 備份那天失敗了，或主機掛了 | `tail ~/backups/backup.log` 看最後幾行；`docker compose -f docker-compose.prod.yml ps -a` |
| Healthchecks.io 寄信說 `travel-cert` is **down** | 憑證剩不到 20 天（自動更新壞了），或那天連不上網站 | `sudo certbot certificates`；`sudo certbot renew` 看錯誤訊息（第 5 段下的常見踩雷） |
| UptimeRobot 一直 Down，但瀏覽器打得開 | URL 打錯（例如少了 `https://`） | 編輯監控對照步驟 72 |

### 📌 這一段的 3 個重點

1. **敲門 vs 打卡**：網站有沒有活著用「從外面敲門」；每天要做的事用「做完才打卡」，沒打卡就寄信。
2. **健康檢查 API 要真的碰資料庫、Redis**，而且放在整條路的最後面，一次檢查整條路。
3. **打卡網址也是祕密**：放主機的 `~/.healthchecks`，不進 git。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼備份要用「打卡」，不用 UptimeRobot 去檢查？
2. 如果健康檢查只回 `{"status":"ok"}`，不碰資料庫，會漏掉什麼？
3. 憑證檢查為什麼要連到網站去拿憑證，而不是看 `sudo certbot certificates`？
4. 打卡網址放進公開的 GitHub，會有什麼問題？

<details>
<summary>點開看解答</summary>

1. 備份是主機自己在半夜做的，外面看不到。打卡的好處是：腳本出錯、cron 沒跑、主機整台掛了，結果都是「沒打卡」，一個檢查全部抓得到。
2. 資料庫或 Redis 掛了，後端本身還活著，就會一直回 ok；可是登入、搜尋、行程全部都壞了，你卻不會收到信。
3. `certbot certificates` 看的是硬碟上的檔案。如果新的憑證已經拿到了，但 Nginx 沒有重新讀（deploy hook 壞了），硬碟上是新的、網站給的還是舊的。連到網站去拿，檢查的才是使用者真的看到的那張。
4. 任何人都能一直去打卡。哪天備份真的壞了，因為有人在打卡，Healthchecks.io 不會寄信，你就不知道。

</details>

#### 你的實作紀錄（2026-12-05）

- 步驟 70、71：第一次部署後 `/api/health` 回 `Internal Server Error`：後端記錄是 `redis_client.pint()`（`ping` 打錯字）。`import main` 抓不到函式裡面的打錯字。改好重新部署 → `{"status":"ok"}` ✅
- 步驟 72：UptimeRobot 兩個監控（首頁、`/api/health`）✅
- 步驟 73、74：第一次 `~/.healthchecks` 沒存到（主機、Mac 上都找不到），腳本照常跑完、印出 `OK`，但沒有打卡。重做之後：`-rw-------`、兩行 `HC_BACKUP_URL`、`HC_CERT_URL`，網址格式都對；Healthchecks.io 的 `travel-backup`、`travel-cert` 都是綠色 ✅
- `/etc/cron.d/travel-cert`、`~/logs` 都對 ✅
- 還沒做：步驟 75 演練（選做）；第 6 段（1）的步驟 68 還原演練。明天看 `backup.log`、`cert.log`、第一張自動快照。

## 第 6 段（3）：程式補強

### 開始前查到的、測過的（2026-12-05）

| 問題 | 結果 |
|---|---|
| 照片、交通時間的結果，可以存在我們這邊（快取）嗎？ | **不行**。Google 的服務條款裡，**明確寫可以存的只有 place ID**；照片、路線的時間和距離都沒寫可以存，所以不存（第 9 課的照片也是這樣決定的） |
| 那要怎麼保護？ | ① 每個 IP 限制速度（Nginx 的 `limit_req`）；② Google 出錯時有備案（交通時間改用直線估算） |
| AI 失敗退還次數（用臨時的 Redis 直接跑程式測） | 失敗 → 自己的、全站的次數都還回去（1→0、3→2）✅；成功 → 不還 ✅；舊的叫法（沒傳鑰匙）照樣能跑 ✅ |
| 順便發現的小漏洞 | **全站**用完、沒派 AI 的時候，剛剛扣的**自己的**那一次沒還回去。一起修，測過 ✅ |
| 交通時間：Google 出錯（例如 429 額度用完） | 原本回 502、畫面那一段壞掉；改成直線估算 → `estimated: True`，前端本來就會顯示「（直線估算）」✅ |
| Nginx 限速（在 Mac 上用假前端測） | 連打 80 次交通時間：前 62 次通過（60 次額度＋過程中補的 2 次），後面 18 次回 **429** ✅；照片、打字找地點**共用**同一個額度 ✅；首頁、`/api/health`、景點清單各打 60 次都不受影響 ✅；等 3 秒又補回來 ✅；`proxy_set_header` 搬到 location 外面，前端照樣收到 `X-Forwarded-Proto: https` ✅ |
| burst 要多大？ | 一開始用 40：編輯頁一打開（景點池 30 張小圖＋10 段交通時間）就用掉 40，正常的人也可能被擋。改成 **60** |
| 429 時前端顯示什麼？ | Nginx 回的是一頁 HTML，前端原本只會顯示「後端回應 429」。改成「操作太頻繁了，請等一下再試」 |
| `X-Powered-By: Next.js` | Next.js 16.4.6 的設定有 `poweredByHeader`（預設 `true`），設成 `false` 就不送 |
| 前端改完 | `tsc`、`eslint` 都通過 |

資料來源：[Google Maps Platform 服務專屬條款（快取）](https://cloud.google.com/maps-platform/terms/maps-service-terms)、[Nginx：limit_req](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)、[Next.js：poweredByHeader](https://nextjs.org/docs/app/api-reference/config/next-config-js/poweredByHeader)

### 1. 學到的觀念

#### 失敗的話，把扣掉的還回去

派 AI 之前先扣次數（不然同一個人同時按很多次，就會超過上限）。但如果 AI 失敗了，使用者什麼都沒拿到，次數卻被扣了，很不公平。所以：

```
/api/search：扣自己的、扣全站的 → 把「兩個次數的名字」交給 worker
worker：     失敗了 → 兩個都 decr（減 1）還回去
```

`decr` 是 Redis 的「減 1」，跟 `incr`（加 1）相反。

#### 速度限制（rate limiting）：水桶和水龍頭

Nginx 的 `limit_req` 用的是**漏水桶**的想法（面試很常問）：

```
每個 IP 一個水桶，最多裝 60 個代幣（burst=60）
水龍頭每秒補 1 個代幣（rate=60r/m）
每個請求拿走 1 個代幣；拿不到 → 429
```

| 設定 | 意思 |
|---|---|
| `limit_req_zone $binary_remote_addr zone=google:10m rate=60r/m;` | 用「IP」分水桶，記在叫 `google` 的區域（10 MB），每分鐘補 60 個 |
| `limit_req zone=google burst=60 nodelay;` | 這個 location 用 `google` 的水桶；最多先拿 60 個；`nodelay`：還有代幣就馬上放行，不要排隊慢慢放 |
| `limit_req_status 429;` | 拿不到的回 429（Too Many Requests）。預設是 503，看起來像網站壞了 |

**它擋得住什麼、擋不住什麼**

- 擋得住：**一個人或一支程式**狂打（例如有人寫迴圈一直查交通時間）。
- 擋不住：很多 IP 一起來。那時真正封頂的還是 Google 每天的配額（第 2 段下）。

所以這是「多一層」，不是唯一的一層。

#### Google 不能用的時候，要有備案

交通時間本來就有直線估算的備案（Google 找不到路線時用）。現在 Google **出錯**（額度用完、暫時故障、網路斷了）也走備案：使用者看到的是「大約 25 分鐘（直線估算）」，而不是一行紅字。這叫 **graceful degradation**（優雅降級）：外面的服務壞了，功能變差一點，但不會整個壞掉。

#### 錯誤訊息是給使用者看的

「請確認後端（uvicorn）有在跑」是開發時給自己看的。網站上線之後，看到的是訪客和面試官：錯誤訊息要說**使用者能做什麼**（例如「請稍後再試」），不要講內部的東西。

### 2. 實作步驟

#### 步驟 77：後端【Mac】

**① `backend/router/search.py`**，`today = …` 那一行下面，先把兩個次數的名字存起來，後面都用它：

```python
    today = datetime.now(TAIPEI).date().isoformat()  # 例如 2026-11-29
    user_key = f"ai_quota:user:{user.id}:{today}"
    site_key = f"ai_quota:site:{today}"
    # 先算自己的、再算全站的：自己的用完了，就不會再吃掉全站的額度
    if not use_quota(user_key, USER_DAILY_LIMIT):
```

全站的那一段：

```python
    if not use_quota(site_key, SITE_DAILY_LIMIT):
        redis_client.decr(user_key)  # 全站用完了、沒派 AI：剛剛扣的自己的那一次還回去
        return {
```

派 AI 的那一行：

```python
    # 把兩個次數的鑰匙也交給 worker：失敗的話，它會把次數還回去
    task = ingest_location_task.delay(location, [user_key, site_key])
```

**② `backend/worker/tasks.py`**：

```python
def ingest_location_task(self, location: str, quota_keys: list[str] | None = None) -> int:
```

`except Exception as e:` 下面、`redis_client.publish(` 上面加：

```python
        # 失敗了不算次數：把派 AI 時扣掉的次數（自己的、全站的）還回去
        for key in quota_keys or []:
            redis_client.decr(key)
```

- `quota_keys: list[str] | None = None`：沒傳的時候是 `None`。部署時如果還有舊的工作在排隊（沒傳鑰匙），也不會出錯。
- `quota_keys or []`：`None` 的話就當成空的清單，迴圈一次都不跑。

**③ `backend/services/legs.py`** 的 `estimate_leg` 換成：

```python
def estimate_leg(a_lat: float, a_lng: float, b_lat: float, b_lng: float, mode: str) -> dict:
    """一段路要多久：先問 Google。Google 找不到路線、或 Google 出錯（例如今天的額度用完），就用直線估算"""
    try:
        route = google_route(a_lat, a_lng, b_lat, b_lng, mode)
    except requests.RequestException as e:
        print(f"⚠️ Google 路線查詢失敗，改用直線估算：{e}")
        route = None
    if route is None:
        return straight_estimate(a_lat, a_lng, b_lat, b_lng, mode)
    return route
```

**④ `backend/router/legs.py`**：錯誤已經在 ③ 處理掉了，這裡的 `try` 拿掉。最上面兩行 import 改成：

```python
from fastapi import APIRouter, Query
```

函式最後的 `try … except` 整段換成：

```python
    # Google 出錯時 estimate_leg 自己會改用直線估算，這裡不用再接錯誤
    return estimate_leg(from_lat, from_lng, to_lat, to_lng, mode)
```

（`import requests`、`HTTPException` 用不到了，一起刪掉。）

#### 步驟 78：前端【Mac】

**① `frontend/app/page.tsx`** 兩句錯誤訊息：

| 原本 | 改成 |
|---|---|
| `搜尋失敗：請確認後端（uvicorn）有在跑` | `搜尋失敗，請稍後再試` |
| `AI 找景點失敗了，請重新整理頁面後再搜一次` | `AI 找景點失敗了（這次不算次數），請重新整理頁面後再搜一次` |

**② `frontend/app/lib/api.ts`** 的 `apiFetch`，`if (!res.ok) {` 下面第一件事：

```ts
    // 429：Nginx 說「太快了」（用到 Google 額度的 API 有限制速度）。它回的是一頁 HTML，沒有 detail
    if (res.status === 429) {
      throw new Error("操作太頻繁了，請等一下再試");
    }
```

**③ `frontend/next.config.ts`**，`output: "standalone",` 下面：

```ts
  // 回應裡不要有「X-Powered-By: Next.js」：少告訴別人我們用什麼（跟 Nginx 不顯示版本號一樣）
  poweredByHeader: false,
```

#### 步驟 79：Nginx 限速【Mac】

`nginx/default.conf`：

**① 最上面**（`ssl_session_tickets off;` 下面）加：

```nginx
# 會用到 Google 額度的 API：每個 IP 每分鐘最多 60 次（平均 1 秒 1 次）
# zone=google:10m：用 10 MB 的記憶體記「每個 IP 用了多少」（大約可以記 16 萬個 IP）
limit_req_zone $binary_remote_addr zone=google:10m rate=60r/m;
# 超過的回 429（Too Many Requests），預設是 503，看起來像網站壞了
limit_req_status 429;
```

**② 443 真正的網站那個 `server`**，原本的 `location / { … }` 整段換成：

```nginx
    # 下面這幾行寫在 location 外面，兩個 location 都適用
    proxy_http_version 1.1;
    # 把「原本連進來的是誰、用哪個網址」告訴後面的前端
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # 交通時間、打字找地點、景點照片：每次都會用到 Google 的額度，限制速度
    # burst=60 nodelay：一次湧進來的 60 個馬上放行（例如編輯頁：30 張小圖＋10 段交通時間），之後每秒補 1 個
    location ~ ^/api/(legs/|places/|destinations/[0-9]+/photo) {
        limit_req zone=google burst=60 nodelay;
        proxy_pass $frontend;
    }

    location / {
        proxy_pass $frontend;
    }
```

| 寫法 | 意思 |
|---|---|
| `location ~ ^/api/(…)` | `~`：後面是**正規表示式**。`^`：網址從這裡開始；`(a\|b\|c)`：三個其中一個；`[0-9]+`：一個以上的數字（景點編號） |
| 為什麼 `proxy_set_header` 搬到外面 | 兩個 location 都要；寫在 `server` 這一層，裡面的 location 會**繼承** |
| Nginx 選哪個 location | 正規表示式的（`~`）比 `location /` 優先：符合的就用限速那個，其他的都走 `location /` |

#### 步驟 80：檢查、commit、部署【Mac】＋【主機】

【Mac】：

```bash
cd ~/Desktop/travel-scheduler/backend
uv run python -c "import main, worker.tasks; print('OK')"
cd ../frontend
npx tsc --noEmit
npx eslint app/page.tsx app/lib/api.ts next.config.ts
cd ..
git add backend frontend nginx
git commit -m "第 10 課第 6 段：AI 失敗退還次數、交通時間的備案、Nginx 限速、錯誤訊息"
git push
```

`tsc`、`eslint` 沒有印任何東西，就是通過。

【主機】：

```bash
cd ~/travel-scheduler
git pull
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec nginx nginx -t
docker compose -f docker-compose.prod.yml exec nginx nginx -s reload
```

- `up -d --build`：後端、前端重建（前端要幾分鐘）。
- 這次 **Compose 檔沒改**，Nginx 容器不會換新的，**新的設定不會自己生效**：要 `nginx -t` 檢查、再 `nginx -s reload` 叫它重新讀（第 5 段下的常見踩雷）。

#### 步驟 81：從外面測【Mac】

```bash
curl -sI https://travel-scheduler.dev | grep -i -E "^HTTP|powered"
seq 1 100 | xargs -P 20 -I{} curl -s -o /dev/null -w "%{http_code}\n" https://travel-scheduler.dev/api/destinations/999999/photo | sort | uniq -c
```

| 指令 | 應該看到 |
|---|---|
| 第一行 | 只有 `HTTP/2 200`，**沒有** `x-powered-by` |
| 第二行 | 大約 `60 多個 404`、`30 多個 429`：通過的是 404（找不到 999999 號景點，**不會用到 Google 的額度**），其他被限速 |

第二行為什麼要「同時送」（`xargs -P 20`：20 個一起送）？從台灣連到東京，一次 `curl` 大約 0.3 秒。一個一個送的話，70 次要 20 秒，水桶這段時間又補回 20 個，60＋20 > 70，就全部放行、看不到 429（2026-12-07 第一次測就是這樣）。

用一個不存在的景點測，是故意的：限速照樣算，但後端找不到景點就直接回 404，不會真的去問 Google。測完等 1 分鐘，水桶就補滿了。

瀏覽器（用 `https://travel-scheduler.dev`）：編輯頁照常顯示交通時間、照片。

#### 步驟 82：回報給我

1. 步驟 80：`nginx -t` 的結果。
2. 步驟 81：兩行的結果。
3. 瀏覽器：編輯頁、搜尋有沒有正常。

### 3. 這一段結束後

```
travel-scheduler 專案
├── backend/router/search.py    ← 改：次數的名字交給 worker；全站用完時退還自己的
├── backend/worker/tasks.py     ← 改：失敗了把次數還回去
├── backend/services/legs.py    ← 改：Google 出錯也改用直線估算
├── backend/router/legs.py      ← 改：不用再接錯誤
├── frontend/app/page.tsx       ← 改：兩句錯誤訊息
├── frontend/app/lib/api.ts     ← 改：429 顯示「操作太頻繁了」
├── frontend/next.config.ts     ← 改：poweredByHeader: false
└── nginx/default.conf          ← 改：交通時間、找地點、照片每個 IP 限速
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 速度限制 | 沒有（Nginx、後端都沒有找到） | Nginx `limit_req`：用到 Google 額度的 API，每個 IP 每分鐘 60 次 |
| AI 的次數上限 | 沒有每人每天的上限 | 每人每天 3 次、全站 5 次；失敗時退還 |
| AI 失敗時 | 工作放在 AWS SQS（訊息佇列）：暫時性的錯誤會退回佇列**自動重試**，超過次數放進 DLQ（死信佇列） | 不自動重試整個工作（搜尋、Gemini 那幾步自己會重試，第 4 段下）；退還次數，讓使用者自己再按一次 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 步驟 81 第二行全部都是 `404`，沒有 `429` | ① 一個一個送：太慢了，水桶一直在補（看上面的說明）；② Nginx 還在用舊的設定（Compose 沒改，容器沒換） | ① 用步驟 81 的 `xargs -P 20` 同時送；② `docker compose -f docker-compose.prod.yml exec nginx nginx -s reload` |
| `nginx -t` 說 `"limit_req_zone" directive is not allowed here` | `limit_req_zone` 寫到 `server` 裡面了：它要寫在最上面（`server` 外面） | 對照步驟 79 ① |
| `nginx -t` 說 `"proxy_pass" directive is not allowed here` | `proxy_pass` 寫到 `location` 外面了 | `proxy_pass` 只能在 `location` 裡；搬到外面的只有 `proxy_http_version`、`proxy_set_header` |
| 編輯頁交通時間一直顯示「操作太頻繁了」 | 短時間內開了很多頁、或剛做完步驟 81 的測試 | 等 1 分鐘；真的常常遇到，就把 `burst` 調大 |
| 交通時間全部變成「（直線估算）」 | Google 那邊出錯（例如今天的 Routes 額度用完）：這就是備案在工作 | `docker compose -f docker-compose.prod.yml logs --tail 20 backend` 看 `⚠️ Google 路線查詢失敗` 後面寫什麼 |
| `curl -sI` 還看得到 `x-powered-by` | 前端沒重建 | 主機 `up -d --build` 跑完了嗎？`ps -a` 看 `frontend` 是不是剛建立的 |

### 📌 這一段的 3 個重點

1. **失敗不算次數**：先扣、失敗了 `decr` 還回去；派 AI 前被擋下來的，也要還。
2. **速度限制是多一層，不是唯一一層**：漏水桶擋得住一個人狂打；很多人一起來，還是靠 Google 每天的配額封頂。
3. **外面的服務壞了要有備案**：交通時間改用直線估算；錯誤訊息講使用者能做什麼。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼派 AI **之前**就要扣次數，而不是 AI 成功了才扣？
2. `burst=60 nodelay` 拿掉 `nodelay` 會怎樣？
3. 已經有 Google 每天的配額了，為什麼還要 Nginx 限速？
4. 步驟 81 為什麼用一個不存在的景點（999999）來測？

<details>
<summary>點開看解答</summary>

1. AI 要跑 30～60 秒。如果成功了才扣，同一個人在這段時間內可以連按很多次，每一次檢查時都還沒扣，就會超過上限。先扣才擋得住；失敗了再還回去。
2. 超過速度的請求不會馬上放行，而是排隊、照每秒 1 個慢慢放。一頁 30 張照片會一張一張慢慢出來，要等 30 秒。
3. 配額是全站共用的：一個人寫程式狂打，幾分鐘就能把當天的額度用光，其他人那天就都不能用了。限速讓一個人沒辦法一下子用光；很多人一起來的時候，才輪到配額封頂。
4. 限速只看網址，不管後端找不找得到；後端找不到景點就直接回 404，不會去問 Google。如果用真的景點測，70 次裡有 60 多次會真的去拿照片，一下子就把當天 32 張的照片額度用光了。

</details>

#### 你的實作紀錄（2026-12-07）

- 步驟 77、78：跟測過的版本一樣。`search.py` 第一個 `use_quota(…)` 還是直接寫字串 `f"ai_quota:user:{user.id}:{today}"`，沒有用上面定義的 `user_key`：結果一樣，下次 commit 可以順手換成 `user_key`。
- 步驟 79：第一次把新內容貼進了原本的 `location / {` 裡面（location 包 location、多一個 `}`）。`nginx -t` 會過、我用假前端測行為也一樣，但結構跟註解對不上，改成講義的寫法。
- 步驟 80：commit `ced3a7b`（8 個檔案），主機重建、`nginx -s reload` ✅
- 步驟 81：`x-powered-by` 沒了 ✅。限速第一次測是 70 個 `404`、沒有 `429`：一個一個送太慢（20 次花 5.8 秒），水桶一直在補。改成同時送 100 個 → `62 404`、`38 429` ✅
- 步驟 82：瀏覽器的編輯頁、搜尋都正常 ✅

## 第 6 段（4）：示範資料

### 開始前查到的（2026-12-07）

| 問題 | 結果 |
|---|---|
| 主機的資料庫現在有什麼？ | 景點：**大阪 15、首爾 15**；會員 1 個（你）；行程 **0 個**（測試的行程刪掉了） |
| 一個城市要幾個景點才算「夠了」？ | `ENOUGH = 5`（`router/search.py`）：資料庫有 5 個以上，搜尋時**直接查資料庫**，不用登入、不派 AI、不用 Google 的額度 |
| 首頁「其他人的路線」最多幾個？ | `EXPLORE_LIMIT = 6`。要同時符合：有分享連結、打開「公開到探索」、至少排了一站 |
| 哪些畫面會用到照片的額度（每天 32 張）？ | 只有**搜尋結果的卡片**和**編輯頁景點池的小圖**，而且捲到附近才拿（第 9 課做的）。**首頁、探索、分享頁都沒有照片**，面試官看展示的行程不會用到 |

### 1. 學到的觀念

#### 先把熱門城市準備好

沒登入的訪客（例如面試官）搜尋時：

| 資料庫裡這個城市 | 訪客看到 |
|---|---|
| 5 個以上 | **馬上**看到景點，可以加進行程、排行程 |
| 不到 5 個 | 「要登入才能用 AI 找景點」 |

所以先用你的帳號把熱門城市搜一輪，資料庫有了，之後所有人搜這些城市都是**秒出、免登入、不花額度**。像餐廳開門前先備料：客人點熱門的菜，馬上就能上。

每天的限制：你的帳號 3 次、全站 5 次。**每天搜 3 個**，留 2 次給來看的人。

#### 展示的行程用你自己的帳號建

首頁「其他人的路線」是面試官第一眼會看到的。用你的帳號建，只有你能改；如果做成共用的示範帳號，任何人都能刪掉（第 6 段一開始決定的）。

好的展示行程：

- **標題**讓人一看就懂：例如「首爾 3 天 2 夜：第一次去就上手」。
- 每天 **3～4 站**，順路排（用編輯頁的地圖看）。
- **不填出發日期**：填了，過一陣子看起來就像過期的行程。

#### 照片額度：之後再決定

每天 32 張是「一定不花錢」的設定（第 2 段下）。一個訪客搜一次城市，大概會看到 10 張左右（捲到才拿），所以**一天大約 3 個訪客之後，照片就會顯示「照片載入失敗」**，隔天下午 3、4 點（台灣時間）恢復。

這是取捨，先不改。等開始投履歷、真的有人在看，再決定要不要調高（例如每天 64 張，最多一個月多花大約 7 美元）。

### 2. 實作步驟

#### 步驟 83：每天搜 3 個熱門城市【瀏覽器】

用你的帳號登入 `https://travel-scheduler.dev`，在首頁搜尋：

| 天 | 城市 |
|---|---|
| 第 1 天 | 東京、京都、福岡 |
| 第 2 天 | 台北、台南、沖繩 |
| 第 3 天 | 曼谷、香港 |

（想換城市可以，挑你覺得面試官會想搜的。）

每搜一個：

- 等進度跑完，看到景點卡片 ✅。
- 如果寫「只找到幾個」或之後一直不到 5 個：那個城市會冷卻 1 天，隔天換個寫法再試（例如「沖繩」換成「那霸」）。
- 失敗的話**不算次數**（第 6 段（3）做的），可以再按一次。

#### 步驟 84：用無痕視窗確認「不登入也搜得到」【瀏覽器】

開一個**無痕視窗**（沒登入），搜剛剛搜過的城市：

- 馬上出現景點卡片 ✅
- **沒有**出現「要登入才能用 AI」的提示 ✅

#### 步驟 85：建 2～3 個展示行程【瀏覽器】

例如：

| 標題 | 天數 |
|---|---|
| 首爾 3 天 2 夜：第一次去就上手 | 3 |
| 大阪・京都 4 天：吃喝和古蹟一次滿足 | 4 |
| 東京 3 天：經典景點不走回頭路 | 3 |

每一個行程：

1. 「我的行程」→ 填標題、天數（出發日期**不要填**）→「**建立行程**」。
2. 回首頁搜尋城市 → 上面「**選一個行程**」選剛剛建的 → 在卡片上按「**加入＋**」，加 8～12 個景點進景點池。
3. 進編輯頁 → 景點池的每個景點按「**排到第幾天**」→ 每天 3～4 站，用地圖看順不順路，拖拉調整順序。
4. 上面的分享區 →「**產生分享連結**」→ 打開「**公開到探索**」。

#### 步驟 86：用無痕視窗看首頁【瀏覽器】

無痕視窗打開 `https://travel-scheduler.dev`：

- 最下面「**其他人的路線**」看得到你的行程 ✅
- 點進去是分享頁，沒登入也看得到每天的行程 ✅

#### 步驟 87：回報給我

1. 每天搜了哪些城市、有沒有失敗的。
2. 步驟 84、86 是不是都正常。
3. 搜完之後跟我說，我從主機把每個城市的景點清單拉出來，**一起看有沒有 AI 找錯的**（例如不是景點、在別的城市）。

### 3. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 「公開到探索」打開時說「先產生分享連結，才能公開到探索」 | 還沒按「產生分享連結」 | 先產生連結，再打開 |
| 「公開到探索」說「登入之後才能公開到探索」 | 這個行程是**沒登入時**建的（匿名行程） | 登入後在「我的行程」重新建一個；或先登入再「認領」這個行程 |
| 打開了「公開到探索」，首頁還是看不到 | 行程**一站都還沒排**（景點只在景點池，沒有排到某一天） | 至少排一站到某一天 |
| 搜尋說「你今天的 AI 搜尋用完了」 | 你的帳號今天 3 次用完了 | 明天再搜；剩下的城市排到隔天 |
| 搜尋說「今天整個網站的 AI 搜尋次數用完了」 | 全站 5 次用完了（可能有別人在用） | 明天再搜 |
| 搜尋結果的照片顯示「照片載入失敗」 | 今天 32 張的照片額度用完了 | 正常，台灣時間下午 3、4 點之後恢復；不影響加景點、排行程 |

#### 你的實作紀錄（2026-12-07）

- 步驟 83：搜了東京（33）、京都（22）、福岡（19），加上之前的大阪（15）、首爾（15）。台北、台南、沖繩、曼谷、香港之後每天慢慢搜。
- 我從主機把 104 個景點全部看過一次：都是真的景點、地址也對。福岡有 5 個不在福岡市（太宰府天滿宮在太宰府市；小倉城、旦過市場、門司港、皿倉山在北九州市），都在福岡縣、也都是觀光客常去的，不算錯；排行程時注意距離。
- 步驟 85、86：展示行程「首爾 3 天 2 夜：第一次去就上手」（3 天、6 站），公開到探索，`/api/explore` 看得到 ✅
- 第 6 段（5）README：決定移到第 11 課（CI）之後再寫。
