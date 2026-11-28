# 第 10 課：部署

> **狀態**：第 1 段（部署前準備：升級 Next.js）✅ ／ 其他段落升級完再一起規劃
> **日期**：2026-11-28 ～

---

## 這一課在整個專案的位置

功能和畫面到第 9 課都做完了。這一課把網站放到雲端主機上，讓別人用網址就打得開。

開始之前，先做一件準備：**升級 Next.js**。主機要用 Lightsail 還是 EC2、怎麼放上去，升級完再一起決定。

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
