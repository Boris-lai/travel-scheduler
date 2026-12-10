# 教學日誌

重寫 Easy Travel Scheduler 的學習紀錄。每一課一份日誌，複習時從這裡進去。

每次開發要怎麼把專案開起來，看專案根目錄的 [README.md](../README.md)。

## 課程進度

| 課 | 主題 | 日誌 | 狀態 |
|---|---|---|---|
| 1 | 認識專案全貌 ＋ Docker 跑 PostgreSQL 和 Redis | [lesson-01.md](lesson-01.md) | ✅ 完成 |
| 2 | FastAPI ＋ SQLAlchemy 建第一張表 ＋ 第一支 API | [lesson-02.md](lesson-02.md) | ✅ 完成 |
| 3 | AI 找景點（同步版）＋ Alembic 加欄位 | [lesson-03.md](lesson-03.md) | ✅ 完成 |
| 4 | 背景任務（Celery）＋ SSE ＋ Redis 快取 | [lesson-04.md](lesson-04.md) | ✅ 完成 |
| 5 | 前端入門（Next.js）＋ 搜尋頁 | [lesson-05.md](lesson-05.md) | ✅ 完成 |
| 6 | 行程後端（行程、景點池、每日行程 API） | [lesson-06.md](lesson-06.md) | ✅ 完成 |
| 7 | 編輯頁（拖拉 ＋ 地圖） | [lesson-07.md](lesson-07.md) | ✅ 完成 |
| 8 | 登入、權限、分享 | [lesson-08.md](lesson-08.md) | ✅ 完成 |
| 9 | 畫面美化（照片、動畫、通知、導覽、首頁大圖） | [lesson-09.md](lesson-09.md) | ✅ 完成 |
| 10 | 部署（Lightsail） | [lesson-10.md](lesson-10.md) | 🚧 第 1、2 段 ✅（Google 配額、預算提醒在第 4 段下上線前設好），第 3 段 ✅（後端、前端、前門 Nginx 在 Mac 上彩排過），第 4 段上 ✅（主機準備好：Lightsail、固定 IP、防火牆、SSH、swap、Docker），第 4 段下 ✅（`http://52.196.225.127` 上線、重開機測試過；AI 找景點加了重試），第 5 段上 ✅（網域 `travel-scheduler.dev`，Cloudflare，僅 DNS），第 5 段下 ✅（`https://travel-scheduler.dev`：Let's Encrypt、自動更新、http／www／IP 都轉到 https），第 6 段（1）備份 ✅（2）監控 ✅（3）程式補強 ✅（4）示範資料 ✅（剩下的城市每天慢慢搜）；（5）README 移到第 11 課之後 |
| 11 | CI/CD（GitHub Actions）：① 在 Mac 上寫測試（pytest）、ruff；② CI：每次 push 自動跑 ruff、pytest、前端的 lint／型別檢查／建置、兩個 Dockerfile；（③ 在 GitHub 上建映像檔、推到 GHCR；④ CD 自動部署：做完 ①② 再決定） | [lesson-11.md](lesson-11.md) | ✅ 完成：測試（pytest、ruff）、CI、映像檔推到 GHCR、push 就自動部署（失敗自動退回） |
| 12 | 面試準備：從第 1～11 課的講義整理「面試常被問的問題」，附簡短的回答方向（為什麼這樣設計、遇過的問題怎麼解決） | — | ⏳ 第 11 課之後、選修之前 |
| 13 | （選修）EC2：看時間，也可能用另一個專案學 | — | ⏳ |
| 14 | （選修）Caddy：把前門從 Nginx 換成 Caddy，比較兩者（Caddy 有網域就自己申請、更新 HTTPS 憑證） | — | ⏳ |

> 2026-10-28：原本的第 5 課「排行程（拖拉、地圖）」內容太多，又還沒有任何前端畫面，拆成第 5～7 課（內容沒有減少，只是分開做、前端先做）。登入和部署順延成第 8、9 課。
>
> 2026-10-29：決定功能全部做完之後，再用一課專門美化畫面（原專案的照片、動畫、通知、導覽、彩帶這些），所以新增第 9 課「畫面美化」，部署順延成第 10 課。第 5～8 課先維持乾淨的 Tailwind 樣式。
>
> 2026-11-29：主機決定用 Lightsail（2GB 方案）。這個專案部署後當作**求職作品集**。第 11 課 EC2 是選修，看時間，也可能用另一個專案學。
>
> 2026-12-02：第 10 課的前門改用 **Nginx**（業界最常見），Caddy 排成選修（現在是第 14 課）。第 10 課第 3 段下一開始用 Caddy 做過一次，在 Mac 上整站測過都正常，記在這裡給 Caddy 那一課用：
> - 映像檔 `caddy:2.11.9-alpine`（當時選的版本，之後要重新挑），記憶體約 19 MB（Nginx 約 9 MB）。
> - 整個設定檔（`Caddyfile`）只要三行：`:80 {`、`reverse_proxy frontend:3000`、`}`。有了網域，把 `:80` 換成網域，Caddy 會自己申請、更新 HTTPS 憑證（Nginx 要另外用 certbot）。
> - Compose 要多掛兩個 volume：`/data`（存憑證）、`/config`。
> - SSE 經過 Caddy 是即時的（心跳第 0、15 秒收到）。
> - 還沒測：前端容器換位址之後，Caddy 會不會像 Nginx 一樣需要額外設定。
>
> 2026-12-03：新增第 11 課 **CI/CD（GitHub Actions）**，在這個專案裡做（原專案也是用 GitHub Actions 建映像檔、推到 GHCR、自動部署到 EC2，做完可以對照）。順序：先做完第 10 課第 5 段（網域＋HTTPS）、第 6 段（作品集收尾），部署的方式定下來，再把它自動化。選修的 EC2、Caddy 改成第 12、13 課。
>
> 2026-12-04：考慮過先跳 CI/CD，決定照原計畫：第 10 課第 6 段做完，再做第 11 課。第 11 課之後加第 12 課「面試準備」（從講義整理面試常被問的問題），選修的 EC2、Caddy 改成第 13、14 課。
>
> 2026-12-07：第 11 課先做第 1、2 段（測試＋CI），做完再決定要不要做第 3、4 段（在 GitHub 上建映像檔、自動部署）。第 10 課第 6 段（5）README 移到第 11 課之後再寫（可以放 CI 的徽章、寫進部署流程）。
>
> 2026-12-08：第 11 課第 1、2 段完成。決定接著做第 3、4 段（GHCR、自動部署），README 等第 11 課全部做完再寫。
>
> 2026-12-10：第 11 課完成。部署方式選「SSH＋只能執行部署腳本的金鑰」（22 改回開給所有 IPv4）。接下來：README（第 10 課第 6 段（5））→ 第 12 課面試準備。

## 我們跟原專案不一樣的地方

| 項目 | 原專案 | 我們 | 決定於 |
|---|---|---|---|
| 資料庫 | MySQL | PostgreSQL | 第 1 課 |
| 開發時後端怎麼跑 | 包在 Docker 裡 | 直接在 Mac 上用 uv 跑（第 10 課才包進 Docker） | 第 1 課 |
| Python 套件管理 | pip ＋ `requirements.txt` | uv | 第 2 課 |
| 存取資料庫 | 直接寫 SQL（pymysql） | SQLAlchemy ORM | 第 2 課 |
| AI 讀文章 | Gemini 自己開網址（`url_context`），失敗才改用 Jina 抓文字 | Gemini，一律由我們先抓文字再交給 AI | 第 3 課 |
| Celery 的訂單夾 | AWS SQS | Redis | 第 4 課 |
| 搜尋畫面 | 首頁輸入，跳到 `/search` 頁顯示結果 | 先做在首頁同一頁，比較單純 | 第 5 課 |
| 搜尋 API 怎麼打 | 自己寫 `useState`，用 `sessionStorage` 防止重複派 worker | TanStack Query 的 `useQuery`，關掉自動重抓和重試，快取 5 分鐘順便防止重複派 worker | 第 5 課 |
| 每一天的資料 | `trip_days` 表，一天存一筆日期 | 不建表，日期用「出發日 ＋ 第幾天 − 1」算 | 第 6 課 |
| 每日行程的外鍵 | 分別指向行程和景點；從景點池移除時，排好的那一站還留著 | 兩個欄位一起指向景點池；從景點池移除，排好的那一站由資料庫自動刪掉 | 第 6 課 |
| 存檔一整天 | `PUT .../itinerary/save`，順序和時間分兩份送 | `PUT .../itinerary`，一份清單，每一站帶著自己的時間 | 第 6 課 |
| 我的行程、編輯頁的網址 | `/dashboard`、`/edit/[tripId]` | `/trips`、`/trips/[tripId]` | 第 7 課 |
| 編輯頁的草稿 | 每一天各一份；換天自動儲存；有草稿時也能新增、刪除 | 只有正在看的那一天一份；換天前問要不要放棄；有草稿時先鎖住新增、刪除 | 第 7 課 |
| 填時間 | 自己做的時、分選單（24 小時制） | 第 7 課先用瀏覽器內建 `<input type="time">`；第 9 課換成自己做的 `TimePopover` | 第 7 課 |
| 地圖 | `@googlemaps/js-api-loader`，自己操作 Google 地圖物件；正在看的那一天＋還沒排的景點都插針 | `@vis.gl/react-google-maps`，圖釘寫成 React 元件；只插正在看的那一天 | 第 7 課 |
| 用 Google 加景點 | 瀏覽器裡放 Google 的搜尋框元件，瀏覽器直接問 Google | 後端 `GET /api/places/autocomplete` 去問 Google，搜尋框自己寫 | 第 7 課 |
| 交通時間 | `itinerary_legs` 表存交通方式和 Google Routes 算好的時間 | `itinerary_items.travel_mode` 只存交通方式；時間由後端 `estimate_leg()` 現算（問 Google Routes API，找不到路線才用直線估算） | 第 7 課 |
| 密碼雜湊 | `passlib` ＋ Argon2 | `pwdlib` ＋ Argon2（跟 todo-app 一樣） | 第 8 課 |
| 註冊的 Email | 照原樣存，大小寫不同算兩個帳號 | 一律轉小寫 | 第 8 課 |
| 登入時 Email 不存在 | 馬上回 401，從時間差猜得出有沒有這個帳號 | 用假的雜湊照樣比對一次，時間差不多 | 第 8 課 |
| 「我是誰」記在哪 | `AuthContext`（`useState` ＋ `useEffect` ＋ Context） | TanStack Query 的 `["me"]`，用 `useMe()` 拿 | 第 8 課 |
| 登入畫面 | 導覽列打開的彈出視窗 | 獨立的 `/login` 頁 | 第 8 課 |
| 登出後 | `window.location.href = "/"`，整個網站重新載入 | `resetQueries()` 擦掉小白板 ＋ `router.push("/")` | 第 8 課 |
| 行程權限的檢查 | `assert_trip_owner` 掛在 `dependencies=[...]`，只檢查 | `get_editable_trip` 當成參數，檢查完把行程交給函式 | 第 8 課 |
| `trips.user_id` | 只有索引，沒有外鍵 | 外鍵指向 `users`，刪會員連行程一起刪 | 第 8 課 |
| 認領匿名行程 | `PATCH /api/trips/{id}/bind`，只檢查有沒有登入（知道編號就能認領別人的） | `POST /api/trips/{id}/claim`，要登入，也要鑰匙；認領後鑰匙清掉 | 第 8 課 |
| 建立行程 | 一律先建成匿名的，有登入再打 `/bind` | 有登入就直接是主人，沒登入才有鑰匙 | 第 8 課 |
| 產生分享連結 | `PATCH /api/trips/{id}/share`，沒檢查是不是主人 | `POST`，要過 `get_editable_trip`；另外有 `DELETE` 停止分享 | 第 8 課 |
| 分享之後 | 出現在首頁「探索」（預設公開） | 只有拿到連結的人看得到 | 第 8 課 |
| 畫面風格 | 淡紫白底、藍色按鈕、風景照輪播、圓角卡片 | 路線圖：月台灰底、深藍站牌、每一天一個路線色 | 第 9 課 |
| 字型 | `next/font` 載 Geist，CSS 卻寫 Plus Jakarta Sans（沒載入） | Noto Sans TC（標題 900）＋ Barlow Semi Condensed（數字） | 第 9 課 |
| 首頁大圖 | 11 張風景照輪流淡入淡出 | 一條會自己畫出來的路線，熱門城市是線上的車站 | 第 9 課 |
| 景點照片 | 瀏覽器用 Maps JS 拿，網址存進 `sessionStorage`；卡片一出現就拿；沒有標拍照的人 | 後端問 Google，不存（Google 不准）；捲到畫面附近才拿；標出拍照的人和 Google Maps | 第 9 課 |
| 搜尋時怎麼比對地名 | `LIKE '%京都%'`，搜「京都」也會找到「東京都」 | `geo_tags` 要其中一段的開頭是這個地名；`city_name` 要開頭是 | 第 9 課 |
| 每日行程的交通方式 | 一樣的線，線上放 🚘👟🚌 表情符號 | 線本身的粗細和樣子：大眾運輸粗線、開車細線、走路點點 | 第 9 課 |
| 「我的行程」卡片 | 上面一張大照片（第一個景點） | 白色站牌：行程名稱、天數、出發日 | 第 9 課 |
| 時間選單 | 小框裡兩個下拉選單（時、分）＋「套用」 | 一格一格點、點了就生效；手機從下面滑出來；`Esc` 可以關 | 第 9 課 |
| 通知 | 幾乎每個動作都跳，深灰底、在上方 | 看得到的不跳；看不到的、出錯的才跳。站名藍底、在下方 | 第 9 課 |
| 彩帶 | 彩虹色，搜尋頁和按鈕上 | 只在儲存成功時噴，用這一天的路線色；減少動態效果的人不噴 | 第 9 課 |
| 動畫 | `framer-motion`，很多地方一打開頁面就動，沒處理減少動態效果 | `motion`，只回應動作（`initial={false}`），`MotionConfig reducedMotion="user"`；可拖拉的車站不做 | 第 9 課 |
| 導覽 | 電腦、手機各一組 `id`；看過就沒辦法再看；換頁不會關掉 | `data-tour` 一組就好；「乘車指南」按鈕隨時再看；換頁時 `destroy()`；導覽中按不到底下的按鈕 | 第 9 課 |
| 首頁的探索 | `is_public` 預設公開、沒有開關：分享過就上首頁，只能刪掉行程收回；空的行程也會出現；回傳 `trip_id` | 預設不公開，主人自己打開；要有分享連結、有登入、至少一站；停止分享一起收回，再分享不會自己回去；不回行程編號 | 第 9 課 |
| 探索的卡片 | Server Component 在前端伺服器拿資料；第一站的 Google 照片當滿版背景；叫「熱門行程推薦」 | 瀏覽器 `useQuery`；白色站牌＋前 4 站的小路線圖（路線色，換天斷開），不用問 Google；叫「其他人的路線」；分享區有「公開到探索」勾勾 | 第 9 課 |
| AI 找新城市 | 任何人都能叫 AI 上網找，沒有次數限制（還有 `/api/search-more`） | 要登入；每人每天 3 次、全站每天 5 次（Redis 計數）；沒過關就只回資料庫有的，附上原因；Google 那邊每個 API 再設每天配額（每月免費 ÷ 31） | 第 10 課 |
| 前門（反向代理） | Nginx：`/api` 直接轉給後端（SSE 另外設定）、`/docs` 也開放；沒有 `resolver`，前端容器換位址後可能一直 502 | Nginx：全部轉給前端，`/api` 由前端轉；`/docs` 不開放；`resolver 127.0.0.11`，前端換位址也找得到 | 第 10 課 |
| 前端映像檔 | 一段：`npm install` ＋ `npm start`，整包 `node_modules` | 兩段：`npm ci` 建好，只留 standalone 成品（210 MB、開著約 50 MB），用 `node` 使用者跑 | 第 10 課 |
| 雲端主機 | EC2 ＋ RDS | Lightsail 2GB（固定月費、設定少；在主機上建前端要約 1.3GB 記憶體，1GB 建不起來），整個網站用 Docker Compose 放同一台 | 第 10 課 |
