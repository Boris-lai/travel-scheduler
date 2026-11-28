# 第 9 課：畫面美化（路線圖風格）

> **狀態**：第 1 段（站牌和路線色）✅ ／ 第 2 段（首頁）✅ ／ 第 3 段（景點照片）✅ ／ 插曲（搜尋比對）✅ ／ 第 4 段上（路線）✅ ／ 第 4 段中（站牌樣式）✅ ／ 第 4 段下（時間選單、景點池照片）✅ ／ 第 5 段上（通知、彩帶）✅ ／ 第 5 段下（動畫）✅ ／ 第 6 段（導覽）✅ ／ 第 7 段上（探索後端）✅ ／ 第 7 段下（探索前端）✅　**第 9 課全部完成**
> **日期**：2026-11-21 ～ 2026-11-28
> **對照原專案**：`frontend/app/globals.css`、`frontend/app/layout.tsx`、`frontend/app/components/layout/`、`frontend/app/components/home/`、`frontend/app/components/ui/`

---

## 這一課在整個專案的位置

功能到第 8 課都做完了，但畫面還是 Tailwind 預設的灰底、藍按鈕。這一課把原專案的畫面美化（照片、動畫、通知、導覽、首頁大圖……）**全部都做**，但**不照原專案的樣子**，換一個自己的風格。

### 設計規劃：路線圖

原專案是淡紫白的底色、藍色按鈕、首頁好幾張風景照輪流淡入淡出、一張張圓角卡片，是很常見的網站樣板。我們從「排行程」這件事本身找風格：**一天就是一條路線，一個景點就是一個車站**，跟東京、台北捷運的路線圖一樣。

**顏色**

| 名字 | 色碼 | 用在哪 |
|---|---|---|
| 月台灰 | `#ECEFF3` | 整個網站的底色 |
| 站牌白 | `#FFFFFF` | 內容放在這上面 |
| 站名藍 | `#13294B` | 文字、導覽列、主要按鈕 |
| 次要字 | `#5B6B82` | 說明、日期 |
| 路線色 | 第 1 天紅 `#E5302F`、第 2 天藍 `#0072BC`、第 3 天綠 `#009B4E`、第 4 天橘 `#F08300`、第 5 天紫 `#8E4F9E`，超過就從頭輪 | **只用在「哪一天」** |

**字型**

- 站名、標題：Noto Sans TC **Black（900，最粗）**，像車站站牌的粗黑體。
- 內文：Noto Sans TC 一般粗細。
- 時間、數字：Barlow Semi Condensed，參考道路和交通號誌設計的字型。

**四個原則**

1. **路線就是資料**：每一天一條線、每一站一個圓點；兩站之間的線型代表交通方式。不加沒有意義的裝飾。
2. **站牌，不是卡片**：內容放在白色站牌上，用細框線；不是每一塊都加一樣的灰色陰影。
3. **只有一個地方會自己動**：首頁那條路線會畫出來。其他動畫都是回應你的動作（打開、存檔、刪除）。
4. **不用樣板上常見的小把戲**：不在標題上面加英文小標；「3 天・12/20 出發」這種用 `・` 串起來的寫法也會改掉。

### 7 段

| 段 | 做什麼 | 新東西 |
|---|---|---|
| **1** | 站牌和路線色：字型、顏色、導覽列改成站牌、手機版選單、每一天的路線分頁 | Tailwind 的 `@theme`、`next/font` |
| 2 | 首頁：會自己畫出來的路線圖（首頁大圖），熱門城市是線上的車站（熱門搜尋），搜尋結果卡片換新樣式 | SVG 動畫 |
| 3 | 景點照片：後端去 Google 拿照片網址（Google 不准存，所以不快取），搜尋結果的卡片顯示照片和拍照的人 | Google 照片 API、`IntersectionObserver` |
| 4 | 編輯頁變成路線圖，拆成上中下：上＝每日行程變成路線（交通方式畫在線上、地圖用路線色、分享頁一起改）；中＝編輯頁其他部分、我的行程、登入頁換成站牌樣式；下＝自訂時間選單、景點池加照片 | — |
| 5 | 回饋，拆成上下：上＝通知、存檔彩帶（用路線色）；下＝進場、離場動畫 | `react-hot-toast`、`canvas-confetti`、`motion` |
| 6 | 導覽：第一次進編輯頁自己跳出來的「乘車指南」，之後隨時按按鈕再看 | `driver.js` |
| 7 | 探索，拆成上下：上＝後端（「公開到探索」的開關，預設不公開；探索 API）；下＝前端（分享區的開關、首頁「其他人的路線」） | Alembic 的 `server_default` |

每一段改完，那幾頁就換成新風格；還沒輪到的頁面會先維持原本的藍色按鈕，到它那一段再換。

---

## 第 1 段：站牌和路線色

### 開始前的測試結果（2026-11-21）

我先在另一份複製的前後端測過，用 Chrome 截圖看實際的樣子（桌機 1280 寬、手機 390 寬）：

| 測試 | 結果 |
|---|---|
| 整個網站的底色 | 月台灰 `rgb(236, 239, 243)` |
| 字型 | 內文是 Noto Sans TC；分頁上的數字、日期是 Barlow Semi Condensed |
| 導覽列 | 深藍色站牌：左邊三個車站連成一線的標誌 ＋ 粗黑體的網站名稱；右邊「哈囉，小明」和白框的「登出」 |
| 你在這裡 | 在「我的行程」或編輯頁（`/trips/1`），「我的行程」下面有白色粗底線；在首頁是「搜尋景點」 |
| 編輯頁的分頁 | 「① 第 1 天 12/20」紅圈、② 藍、③ 綠；選中的那一天外面有一圈它的路線色 |
| 分享頁 | 一樣的路線分頁 |
| 手機寬度 | 導覽列只剩標誌、名稱、「選單」按鈕；按下去展開，連結一行一個，最下面是登入；點連結換頁後選單自己收起來 |
| 手機寬度的橫向捲軸 | 沒有 |
| 主控台 | 沒有錯誤 |

畫面截下來之後我自己檢查過一次，發現手機選單裡「我的行程」的底線拉滿整行，加了 `w-fit` 修好了（步驟 7 會說明）。

### 1. 學到的觀念

#### Tailwind 的 `@theme`：自己的顏色名字

```css
@theme {
  --color-ink: #13294b;
}
```

在 `@theme` 裡寫 `--color-名字`，Tailwind 就會多出 `text-名字`、`bg-名字`、`border-名字` 這些 class。所以之後寫 `text-ink`、`bg-platform`，不用到處貼 `#13294b`；哪天要換顏色，只改這一個地方。字型一樣：`--font-num` 就有 `font-num`。

字型的變數是 `next/font` 給的，寫在 `@theme inline` 裡：`inline` 是「直接用那個變數」，不要先算出值，因為字型的變數是 `<html>` 上才有的。

#### `next/font`：字型跟著網站一起送

```ts
const notoSansTC = Noto_Sans_TC({ weight: ["400", "700", "900"], variable: "--font-noto-sans-tc", ... });
<html className={notoSansTC.variable}>
```

- `next/font/google` 在開發、建置時把 Google 的字型**下載下來，跟網站放在一起**。使用者的瀏覽器不用另外去連 Google，也不會出現「先用別的字型、過一下才換成正確的字型」那一下跳動。
- `variable`：把字型變成一個 CSS 變數，放在 `<html>` 上，`globals.css` 再接起來用。
- `weight`：只下載用得到的粗細。中文字型很大，不用的粗細不要載。

#### 算出來的顏色，用 `style`

```tsx
<span style={{ backgroundColor: lineColor(day) }} className="rounded-full ...">
```

Tailwind 是在**建置的時候**掃過你的程式，看到 `bg-red-500` 這種完整的字，才產生那個 class。寫成 `` `bg-[${color}]` `` 這種拼起來的字，它掃不到，就不會有效果。所以「第幾天是什麼顏色」這種執行時才算出來的值，直接用 `style`。

#### 你在這裡：`usePathname` ＋ `aria-current`

```tsx
const pathname = usePathname(); // 例如 "/trips/1"
<Link aria-current={isCurrent(link.href) ? "page" : undefined}>
```

- `usePathname()`：拿到現在的網址，判斷要在哪個連結下面畫底線。編輯頁 `/trips/1` 也算「我的行程」，所以用 `startsWith`。
- `aria-current="page"`：告訴螢幕閱讀器「這是目前這一頁」，看不到畫面的人也知道自己在哪。

#### 手機版選單

```tsx
<div className="hidden md:flex">...桌機的連結...</div>
<button className="md:hidden">選單</button>
```

- `md:` 是「畫面寬度 768px 以上才套用」。`hidden md:flex`：手機隱藏、桌機顯示；`md:hidden`：反過來。
- 選單有沒有打開，用一個 `useState` 記著；點了連結就關起來。
- `aria-expanded`：告訴螢幕閱讀器這個按鈕現在是打開還是關著。

#### 一樣的東西，做成一個元件

編輯頁和分享頁都有「第 1 天、第 2 天……」的分頁，程式碼幾乎一樣。第 8 課把 `dayDate` 搬到 `lib` 共用，這次把整個分頁做成 `DayTabs` 元件。改一次，兩頁一起變。

### 2. 實作步驟

這一段**只改前端**，不用裝套件（`next/font` 是 Next.js 內建的）。

#### 步驟 1：`app/globals.css` 整個換掉

```css
@import "tailwindcss";

/* 路線圖風格的顏色和字型。寫在 @theme 裡，Tailwind 就會多出對應的 class：
   --color-ink → text-ink、bg-ink、border-ink；--font-num → font-num */
@theme {
  --color-platform: #eceff3; /* 月台灰：整個網站的底色 */
  --color-board: #ffffff; /* 站牌白：內容放在這上面 */
  --color-ink: #13294b; /* 站名藍：文字、導覽列、主要按鈕 */
  --color-ink-2: #5b6b82; /* 次要的字：說明、日期 */
  --color-rule: #d5dbe3; /* 站牌的細框線 */
}

/* 字型是 layout.tsx 用 next/font 載入的，這裡接上它給的變數名稱 */
@theme inline {
  --font-sans: var(--font-noto-sans-tc), system-ui, sans-serif;
  --font-num: var(--font-barlow), var(--font-noto-sans-tc), sans-serif;
}

/* 用鍵盤（Tab）移動時，看得到現在在哪個按鈕上 */
:focus-visible {
  outline: 3px solid #0072bc;
  outline-offset: 2px;
}
```

`:focus-visible`：用鍵盤 Tab 移動時，現在在哪個按鈕上，會有一圈藍框。用滑鼠點的時候不會出現。

#### 步驟 2：新增 `app/lib/lineColors.ts`

```ts
// 每一天一個路線色，像捷運一樣：第 1 天紅線、第 2 天藍線……超過 5 天就從頭輪
const LINE_COLORS = ["#E5302F", "#0072BC", "#009B4E", "#F08300", "#8E4F9E"];

export function lineColor(day: number) {
  return LINE_COLORS[(day - 1) % LINE_COLORS.length];
}
```

`(day - 1) % LINE_COLORS.length`：`%` 是除完的餘數。第 6 天是 `5 % 5 = 0`，又回到第一個顏色。

#### 步驟 3：新增 `app/components/DayTabs.tsx`

```tsx
"use client";

import { dayDate } from "@/app/lib/dayDate";
import { lineColor } from "@/app/lib/lineColors";

type Props = {
  days: number; // 總共幾天
  startDate: string | null; // 出發日，用來算每一天的日期
  activeDay: number; // 現在看第幾天
  onChange: (day: number) => void;
};

// 每一天的分頁：像路線圖上的路線標誌，第幾天就是第幾號線，顏色就是那一天的路線色
export default function DayTabs({ days, startDate, activeDay, onChange }: Props) {
  const dayNumbers = Array.from({ length: days }, (_, i) => i + 1); // 例如 [1, 2, 3]

  return (
    <div className="flex flex-wrap gap-2">
      {dayNumbers.map((day) => {
        const active = day === activeDay;
        return (
          <button
            key={day}
            type="button"
            onClick={() => onChange(day)}
            aria-pressed={active}
            // 顏色是算出來的，Tailwind 的 class 要寫死的字串才有用，所以用 style
            style={{ borderColor: active ? lineColor(day) : "transparent" }}
            className={`flex items-center gap-2 rounded-full border-2 py-1 pr-4 pl-1 text-sm ${
              active
                ? "bg-board font-bold text-ink"
                : "text-ink-2 hover:bg-board"
            }`}
          >
            <span
              style={{ backgroundColor: lineColor(day) }}
              className="flex h-7 w-7 items-center justify-center rounded-full font-num text-base font-bold text-white"
            >
              {day}
            </span>
            第 {day} 天
            <span className="font-num text-ink-2">
              {dayDate(startDate, day)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
```

`aria-pressed`：告訴螢幕閱讀器「這個按鈕現在是按下去的」（選中的那一天）。

#### 步驟 4：編輯頁 `app/trips/[tripId]/page.tsx` 改四個地方

**① import**：刪掉 `import { dayDate } from "@/app/lib/dayDate";` 那一行（日期改在 `DayTabs` 裡算了），然後 `ShareBox` 那行的**上面**加：

```tsx
import DayTabs from "@/app/components/DayTabs";
```

**② 刪掉**這一行（天數的陣列也搬進 `DayTabs` 了）：

```tsx
  const dayNumbers = Array.from({ length: trip.days }, (_, i) => i + 1); // 例如 [1, 2, 3]
```

**③ 「右邊：每日行程」下面的分頁**：從 `<div className="mb-4 flex flex-wrap gap-2">` 到它的 `</div>` 為止，換成：

```tsx
          <div className="mb-4">
            <DayTabs
              days={trip.days}
              startDate={trip.start_date}
              activeDay={activeDay}
              onChange={changeDay}
            />
          </div>
```

`onChange={changeDay}`：換天時一樣走原本的 `changeDay`，有草稿就會先問你要不要放棄。

#### 步驟 5：分享頁 `app/share/[token]/page.tsx` 改三個地方

**① import**：`TripMap`、`getSharedTrip`、`dayDate` 這三行 import 換成：

```tsx
import DayTabs from "@/app/components/DayTabs";
import TripMap from "@/app/components/TripMap";
import { getSharedTrip } from "@/app/lib/api";
```

**② 刪掉** `const dayNumbers = ...` 那一行。

**③ 分頁**：從 `<div className="mb-4 flex flex-wrap gap-2">` 到它的 `</div>` 為止，換成：

```tsx
      <div className="mb-4">
        <DayTabs
          days={trip.days}
          startDate={trip.start_date}
          activeDay={activeDay}
          onChange={setActiveDay}
        />
      </div>
```

#### 步驟 6：`app/components/AuthCorner.tsx` 整個換掉

導覽列變成深藍色，登入、登出的字要改成白色：

```tsx
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { logout } from "@/app/lib/api";
import { useMe } from "@/app/lib/useMe";

// 導覽列右邊：沒登入顯示「登入／註冊」，登入了顯示名字和「登出」（放在深藍色的站牌上）
export default function AuthCorner() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me, isPending } = useMe();

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // 小白板上的資料可能是上一個人的（例如他的行程）：全部清回空白，畫面上正在用的會重新抓
      queryClient.resetQueries();
      router.push("/");
    },
  });

  // 還不知道有沒有登入：先什麼都不顯示，免得「登入」閃一下又變成名字
  if (isPending) return null;

  if (!me) {
    return (
      <Link
        href="/login"
        className="rounded-full border border-white/60 px-4 py-1 text-white hover:bg-white hover:text-ink"
      >
        登入／註冊
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-white/80">哈囉，{me.name}</span>
      <button
        type="button"
        onClick={() => logoutMutation.mutate()}
        disabled={logoutMutation.isPending}
        className="rounded-full border border-white/60 px-4 py-1 text-sm text-white hover:bg-white hover:text-ink disabled:opacity-50"
      >
        登出
      </button>
    </div>
  );
}
```

只改了樣式（`className`），邏輯跟第 8 課一樣。

#### 步驟 7：新增 `app/components/NavBar.tsx`

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import AuthCorner from "@/app/components/AuthCorner";

const LINKS = [
  { href: "/", label: "搜尋景點" },
  { href: "/trips", label: "我的行程" },
];

// 網站的標誌：三個車站連成一條線，顏色是第 1、2、3 天的路線色
function RouteMark() {
  return (
    <svg width="44" height="14" viewBox="0 0 44 14" aria-hidden="true">
      <line x1="7" y1="7" x2="37" y2="7" stroke="white" strokeWidth="3" />
      <circle cx="7" cy="7" r="5" fill="#E5302F" stroke="white" strokeWidth="2" />
      <circle cx="22" cy="7" r="5" fill="#0072BC" stroke="white" strokeWidth="2" />
      <circle cx="37" cy="7" r="5" fill="#009B4E" stroke="white" strokeWidth="2" />
    </svg>
  );
}

// 每一頁最上面的導覽列：深藍色的站牌。畫面窄的時候（手機），連結收進「選單」
export default function NavBar() {
  const pathname = usePathname(); // 現在在哪一頁，用來標出「你在這裡」
  const [open, setOpen] = useState(false); // 手機版的選單有沒有打開

  // 「我的行程」底下的編輯頁（/trips/1）也算在「我的行程」
  function isCurrent(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  const links = LINKS.map((link) => (
    <Link
      key={link.href}
      href={link.href}
      onClick={() => setOpen(false)} // 點了就換頁，選單也收起來
      aria-current={isCurrent(link.href) ? "page" : undefined}
      // w-fit：寬度跟著字，手機版直排的時候，底線才不會拉滿整行
      className={`w-fit border-b-4 py-1 ${
        isCurrent(link.href)
          ? "border-white text-white"
          : "border-transparent text-white/70 hover:text-white"
      }`}
    >
      {link.label}
    </Link>
  ));

  return (
    <nav className="bg-ink text-white">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 font-black">
          <RouteMark />
          Easy Travel Scheduler
        </Link>

        {/* 桌機：連結和登入都排在同一行 */}
        <div className="hidden flex-1 items-center gap-6 md:flex">
          {links}
          <div className="ml-auto">
            <AuthCorner />
          </div>
        </div>

        {/* 手機：只有一個「選單」按鈕 */}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="ml-auto rounded-full border border-white/60 px-4 py-1 text-sm md:hidden"
        >
          {open ? "關閉" : "選單"}
        </button>
      </div>

      {/* 手機版打開的選單：連結一行一個，最下面是登入 */}
      {open && (
        <div
          id="mobile-menu"
          className="flex flex-col gap-3 border-t border-white/20 px-4 py-4 md:hidden"
        >
          {links}
          <div className="pt-2">
            <AuthCorner />
          </div>
        </div>
      )}
    </nav>
  );
}
```

- `RouteMark`：網站的標誌，用 SVG 畫三個車站連成一條線。`aria-hidden`：這只是裝飾，螢幕閱讀器跳過它，旁邊的網站名稱就夠了。
- `links` 先做好一份，桌機和手機版選單都用它。
- `w-fit`：手機版的連結是一行一個，不加的話，連結會撐滿整行，底線就拉得很長。
- 為什麼要獨立一個 `NavBar`？`usePathname`、`useState` 只能在 `"use client"` 的元件裡用，`layout.tsx` 不是。

#### 步驟 8：`app/layout.tsx` 整個換掉

```tsx
import type { Metadata } from "next";
import { Barlow_Semi_Condensed, Noto_Sans_TC } from "next/font/google";

import NavBar from "@/app/components/NavBar";
import Providers from "@/app/providers";
import "./globals.css";

// 中文：Noto Sans TC。要用到最粗的 900（站名、標題），像車站站牌的粗黑體
const notoSansTC = Noto_Sans_TC({
  weight: ["400", "700", "900"],
  subsets: ["latin"],
  variable: "--font-noto-sans-tc", // globals.css 用這個名字接上
});

// 時間、數字：Barlow Semi Condensed，參考道路和交通號誌設計的字型
const barlow = Barlow_Semi_Condensed({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--font-barlow",
});

export const metadata: Metadata = {
  title: "Easy Travel Scheduler",
  description: "輸入城市，AI 幫你找景點",
};

// 每一頁的外框：<html>、<body> 只寫在這裡，children 就是各頁的內容
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-Hant" className={`${notoSansTC.variable} ${barlow.variable}`}>
      <body className="min-h-screen bg-platform font-sans text-ink">
        <Providers>
          <NavBar />
          {children}
        </Providers>
      </body>
    </html>
  );
}
```

- `<html className=...>`：把兩個字型的變數掛上去，`globals.css` 才接得到。
- `<body>`：`bg-platform`、`text-ink`、`font-sans` 都是步驟 1 自己定義的。
- 原本寫在這裡的 `<nav>` 搬進 `NavBar` 了，`Link`、`AuthCorner` 的 import 也跟著拿掉。

#### 步驟 9：測試

`npm run dev` 開著的話，存檔就會更新（第一次會花幾秒下載字型）。打開 http://localhost:3000 。

**① 字和顏色**

1. 底色變成淡淡的灰藍色，字是深藍色。
2. 最上面是深藍色的導覽列：左邊紅、藍、綠三個圓點連成一線，旁邊是粗黑體的「Easy Travel Scheduler」。
3. `Cmd + Option + I` → **Elements**，點 `<html>`：`class` 裡有兩個名字，一個 `noto_sans_tc_` 開頭、一個 `barlow_semi_condensed_` 開頭，就是兩個字型。點右邊的 **Computed**，搜尋 `font-family` → `"Noto Sans TC"`。

**② 你在這裡**

1. 首頁：「搜尋景點」下面有白色底線。
2. 點「我的行程」→ 底線移到「我的行程」。
3. 點進京都三日遊（`/trips/1`）→ 還是「我的行程」有底線。

**③ 路線分頁**

1. 編輯頁右邊上面：「① 第 1 天 12/20」紅色圓圈，外面一圈紅框。
2. 點第 2 天 → 藍色那顆有框；第 3 天 → 綠色。數字和日期是比較窄的 Barlow 字。
3. 有草稿（拖拉過、還沒儲存）的時候換天，一樣會先問你。

**④ 手機版**

1. 開發者工具開著，按 `Cmd + Shift + M`（切換裝置模式），上面選一支手機（例如 iPhone 12 Pro）。
2. 導覽列只剩標誌、名稱和「選單」。
3. 按「選單」→ 展開：搜尋景點、我的行程（目前這頁有底線，只在字下面）、哈囉小明和登出。按鈕變成「關閉」。
4. 點「搜尋景點」→ 換頁，選單自己收起來。
5. 再按一次 `Cmd + Shift + M` 回到桌機。

**⑤ 鍵盤**

在任何一頁按幾下 `Tab` → 目前所在的連結、按鈕外面有藍框。

還是藍色的按鈕、編號（例如「建立行程」、編輯頁的 ①②③④），是第 2、4 段要換的，這一段先不動。

### 3. 這一段結束後的資料夾

```
frontend/app/
├── components/
│   ├── AuthCorner.tsx     ← 改：白字，放在深藍色的導覽列上
│   ├── DayTabs.tsx        ← 新增：每一天的路線分頁
│   └── NavBar.tsx         ← 新增：站牌導覽列 ＋ 手機版選單
├── globals.css            ← 改：路線圖的顏色、字型
├── layout.tsx             ← 改：載入字型、換成 NavBar
├── lib/
│   └── lineColors.ts      ← 新增：第幾天是什麼顏色
├── share/[token]/
│   └── page.tsx           ← 改：分頁換成 DayTabs
└── trips/[tripId]/
    └── page.tsx           ← 改：分頁換成 DayTabs
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 底色 | 淡紫白 `#f9f9ff` | 月台灰 `#ECEFF3` |
| 主要顏色 | 藍色（`blue-600`） | 站名藍 `#13294B`；鮮豔的顏色只用來代表「第幾天」 |
| 字型 | `next/font` 載了 Geist，`globals.css` 卻寫 Plus Jakarta Sans（這個字型其實沒有載入） | Noto Sans TC（標題用 900）＋ Barlow Semi Condensed（數字） |
| 導覽列 | 白底，手機版是漢堡按鈕 ＋ 下拉清單動畫 | 深藍站牌，手機版是「選單」按鈕，展開後一行一個 |
| 第幾天的分頁 | 一般的按鈕 | 路線徽章：圓圈裡是天數，顏色是那一天的路線色 |
| 顏色寫在哪 | 到處直接寫 Tailwind 的顏色 | `@theme` 定義自己的名字（`ink`、`platform`……） |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 導覽列不是深藍色、整頁是白底，網站名稱看不見（白字在白底上）；分頁的紅藍圓圈卻正常（2026-11-22 你實際遇到的） | `globals.css` 沒寫錯，是開發伺服器的快取（`.next` 資料夾）還在用**舊版** `globals.css` 的編譯結果，新加的 `@theme` 沒進去。分頁的圓圈是用 `style` 寫的顏色，不經過 Tailwind，所以不受影響 | `npm run dev` 按 `Ctrl + C` 停掉，在 `frontend` 執行 `rm -rf .next`，再 `npm run dev`。`.next` 只有自動產生的暫存檔，刪掉會自己重建 |
| 字型沒變，還是系統的字 | `layout.tsx` 的 `<html>` 沒有掛 `className`，或 `globals.css` 的變數名稱跟 `variable` 對不起來 | `--font-noto-sans-tc`、`--font-barlow` 兩邊要一模一樣 |
| `npm run dev` 出現 `Failed to download ... from Google Fonts` | 第一次要連網路下載字型 | 確認有網路，重開 `npm run dev` |
| `text-ink`、`bg-platform` 沒效果 | `@theme` 裡的名字打錯，要是 `--color-ink`、`--color-platform` | 對照步驟 1 |
| 分頁的圓圈沒有顏色 | 用了 `` className={`bg-[${color}]`} `` 這種拼起來的 class | 用 `style={{ backgroundColor: ... }}`（觀念「算出來的顏色，用 style」） |
| lint 說 `'dayNumbers' is assigned a value but never used` | 編輯頁、分享頁的 `dayNumbers` 沒刪 | 步驟 4 ②、步驟 5 ② |
| 手機版選單的底線拉滿整行 | 連結少了 `w-fit` | 對照步驟 7 |
| 左下角有一個「N」的小圓圈、右下角一棵棕櫚樹 | Next.js 和 TanStack Query 的開發工具 | 只在 `npm run dev` 出現，上線不會有 |

### 📌 這一段的 3 個重點

1. **顏色、字型定義在一個地方**：`@theme` 裡寫 `--color-ink`，就能到處用 `text-ink`；要換顏色只改一行。
2. **算出來的值用 `style`**：Tailwind 只認得寫死的 class，「第幾天是什麼顏色」這種執行時才知道的，用 `style`。
3. **一樣的東西做成元件**：兩頁都有的分頁做成 `DayTabs`，導覽列做成 `NavBar`，改一次全部跟著變。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼要在 `@theme` 定義 `--color-ink`，不直接在每個地方寫 `text-[#13294b]`？
2. `DayTabs` 的圓圈為什麼用 `style={{ backgroundColor: lineColor(day) }}`，不用 `` className={`bg-[${lineColor(day)}]`} ``？
3. 字型為什麼用 `next/font` 下載下來，不在 `globals.css` 寫 `@import url("https://fonts.googleapis.com/...")`？
4. 為什麼導覽列要獨立成 `NavBar`，不直接寫在 `layout.tsx` 裡？

<details>
<summary>點開看解答</summary>

1. 同一個顏色會用在幾十個地方。直接寫色碼的話，要換顏色就得一個一個找出來改，漏一個就顏色不一致；而且 `#13294b` 看不出是什麼意思。定義成 `ink`，名字就說明了用途，換顏色只改 `@theme` 一行。
2. Tailwind 是在建置的時候掃程式碼，看到完整的 class 名字才產生那個樣式。拼起來的字串它掃不到，就不會產生，圓圈就沒有顏色。執行時才算出來的值，用 `style` 直接給瀏覽器。
3. 用 `@import` 的話，使用者的瀏覽器要先去連 Google 才拿得到字型：多一次連線比較慢，字型到之前會先用別的字型顯示，到了再換，畫面會跳一下。`next/font` 在建置時就下載好，跟網站一起送出去。
4. 導覽列要知道「現在在哪一頁」（`usePathname`）和「手機選單有沒有打開」（`useState`），這兩個都只能在 `"use client"` 的元件裡用。`layout.tsx` 是每一頁的外框，不適合整個變成 client 元件，所以把需要的部分獨立出來。

</details>

#### 你的實作紀錄（2026-11-22）

- 打完之後畫面顏色怪怪的：導覽列不是深藍色、整頁白底，只看得到三個圓點和分頁的紅藍圓圈。查了你的 3000 實際送出來的 CSS，裡面那段 `globals.css` 是**舊版**的（只有 `@import "tailwindcss";`），沒有 `--color-ink`、`bg-platform`。程式碼是對的，是 `.next` 快取（從 10/29 開始累積了 215 MB）沒有更新到。`rm -rf .next` 再重開就好了，已經加進上面的常見踩雷，根目錄的 README 也加了一行。
- 清掉快取之後，前端 8 個檔案都正確：`globals.css`、`AuthCorner.tsx` 跟教材一模一樣；其他只差編輯器自動排版，`lineColors.ts` 多了你自己寫的 `%` 說明。型別檢查、lint 都通過。
- 用 Chrome 開一個沒有 cookie 的視窗看你的 3000（只看不改）：底色 `rgb(236, 239, 243)`（月台灰）、導覽列 `rgb(19, 41, 75)`（站名藍）、字型 Noto Sans TC，「我的行程」下面有白色底線。主控台沒有錯誤。

---

## 第 2 段：首頁（路線圖大圖 ＋ 熱門城市 ＋ 景點卡片）

### 開始前的測試結果（2026-11-22）

我先在另一份複製的前後端測過，用 Chrome 截圖（桌機 1280 寬、手機 390 寬）：

| 測試 | 結果 |
|---|---|
| 打開首頁 | 大字「想去哪裡？」、一行說明、深藍框的大搜尋框和深藍「搜尋」按鈕 |
| 下面的路線 | 一條紅線從左往右畫出來（1.4 秒），畫到哪一站，那一站的圓圈就冒出來：札幌、名古屋、京都、大阪、廣島、福岡 |
| 點「京都」那一站 | 輸入框變成「京都」，下面出現「京都 26 個景點」 |
| 結果的標題列 | 左邊「京都 26 個景點」，右邊「加入到 [選一個行程]」，下面一條深藍粗線 |
| 選「京都三日遊」 | 已經在景點池的卡片顯示「✓ 已加入」，其他是白底深藍框的「加入＋」 |
| 景點卡片 | 白底細框，站名用最粗的字，下面一行是地區，再下面是介紹 |
| 手機寬度 | 路線縮成一排六站，沒有橫向捲軸 |
| 開啟「減少動態效果」 | 一打開路線就是完整的，車站直接顯示，不播動畫 |
| 主控台 | 沒有錯誤 |

截圖之後我自己檢查過：一開始路線只佔畫面左邊 6 成，右邊空一大塊，當首頁大圖不夠有份量，所以改成撐滿整個寬度、線再粗一點、車站再大一點。

### 1. 學到的觀念

#### 首頁的大圖，就是一條路線

原專案的首頁是好幾張風景照輪流淡入淡出。我們的首頁大圖是**一條路線**：這個網站做的事就是把景點排成路線，打開網站第一眼就看到。

線上的車站就是**熱門城市**，點了直接搜尋。這 6 個城市是從你的資料庫裡挑的：都已經搜過、資料庫裡有景點，點了馬上出結果，不會再派 AI 去找，也不會花 Gemini 的額度。由北往南排（札幌 → 福岡），剛好像一條日本的縱貫線。

#### 線怎麼「畫」出來：虛線的偏移

```tsx
<line pathLength="1" className="route-draw" />
```

```css
.route-draw {
  stroke-dasharray: 1;   /* 虛線：畫 1、空 1、畫 1、空 1…… */
  stroke-dashoffset: 1;  /* 整個往後推 1 */
  animation: draw-line ...;  /* 偏移從 1 慢慢變成 0 */
}
```

- `pathLength="1"`：不管這條線實際多長，都把它的長度**當成 1**。
- `stroke-dasharray: 1`：把線變成虛線，每一段「畫的部分」長 1、「空的部分」也長 1。整條線長度是 1，所以剛好是「整條都畫」，後面接一段空的。
- `stroke-dashoffset: 1`：把虛線往後推 1，畫的那一段被推到線外面，看起來就是**一條線都沒有**。
- 動畫把偏移從 1 慢慢變成 0，畫的那一段就從左邊一點一點推進來，看起來像有人在畫線。

#### 線畫到哪，車站就冒到哪

```tsx
animationDelay: `${(DRAW_SECONDS * i) / (CITIES.length - 1)}s`
```

線花 1.4 秒畫完，第 `i` 站在整條線的 `i / 5` 的位置（0、1/5、2/5……），所以它的動畫延遲 `1.4 × i / 5` 秒才開始。`DRAW_SECONDS` 只寫在元件裡一個地方，線的時間（`animationDuration`）和車站的延遲都用它，改一個數字兩邊一起變。

#### 線放在哪裡：疊在車站下面

```
┌──────┬──────┬──────┬──────┬──────┬──────┐
│  ●   │  ●   │  ●   │  ●   │  ●   │  ●   │   ← 6 個車站，每個佔 1/6 寬
└──────┴──────┴──────┴──────┴──────┴──────┘
   ├────────────────────────────────┤          ← 線：從第一站的圓心到最後一站的圓心
```

每一站佔 1/6 寬，圓心在那一格的正中間，所以第一站的圓心離左邊 `1/12`（`50% / 6`），最後一站離右邊也是。線用 `absolute` 疊在車站後面，`left`、`right` 都設成這個距離。

#### 只有這一個地方會自己動

整個網站只有這條線會自己播動畫（設計規劃的原則 3）。而且有些人會在系統設定裡開「減少動態效果」（看到動畫會頭暈），`@media (prefers-reduced-motion: reduce)` 就是給他們的：不播動畫，直接顯示畫好的樣子。

#### 狀態放在誰那裡

`HomeHero` 只管「長什麼樣子」，搜尋的狀態（`keyword`、`searched`）還是放在首頁 `page.tsx`：

```tsx
<HomeHero
  keyword={keyword}
  onKeywordChange={setKeyword}
  onSearch={startSearch}
  searching={isFetching}
/>
```

因為搜尋結果、SSE 等待都在首頁，狀態放在用得到它的那一層，再把值和「改的方法」傳下去。點熱門城市時，`HomeHero` 呼叫 `onKeywordChange(city)` 把輸入框填上，再呼叫 `onSearch(city)`，跟按「搜尋」走同一條路（`startSearch`）。

#### Tailwind 的 `group`

```tsx
<button className="group ...">
  <span className="... group-hover:bg-[#E5302F]" />   ← 圓圈
  <span className="... group-hover:underline">京都</span>
</button>
```

在外層加 `group`，裡面就能用 `group-hover:`：**滑鼠移到整顆按鈕上**時，圓圈變實心、字加底線，不用一個一個移上去。

### 2. 實作步驟

這一段**只改前端**。

#### 步驟 10：`app/globals.css` 最下面加上

```css
/* 首頁的路線：從左畫到右。線加了 pathLength="1"，整條線的長度就當成 1 */
@keyframes draw-line {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
.route-draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: draw-line linear forwards; /* 要畫多久，在元件裡用 style 給 */
}

/* 線畫到哪一站，那一站就冒出來 */
@keyframes station-in {
  from {
    opacity: 0;
    transform: scale(0.3);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
.station-in {
  animation: station-in 0.3s ease-out both;
}

/* 系統設定了「減少動態效果」的人：不播動畫，直接顯示畫好的樣子 */
@media (prefers-reduced-motion: reduce) {
  .route-draw,
  .station-in {
    animation: none;
    stroke-dashoffset: 0;
  }
}
```

#### 步驟 11：新增 `app/components/HomeHero.tsx`

```tsx
"use client";

// 熱門城市：都是資料庫裡已經有景點的城市，點了馬上有結果。從北到南排，像一條縱貫線
const CITIES = ["札幌", "名古屋", "京都", "大阪", "廣島", "福岡"];
const LINE = "#E5302F"; // 第 1 號線的紅色
const DRAW_SECONDS = 1.4; // 路線從頭畫到尾要幾秒

type Props = {
  keyword: string;
  onKeywordChange: (value: string) => void;
  onSearch: (location: string) => void;
  searching: boolean;
};

// 首頁最上面：大標題、搜尋框、一條會自己畫出來的路線（熱門城市是線上的車站）
export default function HomeHero({
  keyword,
  onKeywordChange,
  onSearch,
  searching,
}: Props) {
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // 表單送出時，瀏覽器預設會重新整理頁面，把它擋掉
    onSearch(keyword.trim());
  }

  function pickCity(city: string) {
    onKeywordChange(city); // 輸入框也填上這個城市
    onSearch(city);
  }

  // 第一站、最後一站的圓心，離左右兩邊多遠：每一站佔 1/6 寬，圓心在正中間
  const edge = `${50 / CITIES.length}%`;

  return (
    <section className="py-10 sm:py-16">
      <h1 className="text-4xl leading-tight font-black sm:text-6xl">
        想去哪裡？
      </h1>
      <p className="mt-3 max-w-xl text-ink-2">
        輸入城市，AI 幫你找景點；再把每一天排成一條路線。
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex max-w-2xl gap-2">
        <input
          value={keyword}
          onChange={(e) => onKeywordChange(e.target.value)}
          placeholder="例如：京都"
          aria-label="想去的城市"
          className="min-w-0 flex-1 rounded-md border-2 border-ink bg-board px-4 py-3 text-xl font-bold placeholder:font-normal placeholder:text-ink-2"
        />
        <button
          type="submit"
          disabled={searching}
          className="rounded-md bg-ink px-6 py-3 text-lg font-bold text-white hover:bg-ink/85 disabled:opacity-50"
        >
          {searching ? "搜尋中…" : "搜尋"}
        </button>
      </form>

      <div className="mt-12">
        <p className="mb-4 text-sm text-ink-2">或是從這條路線上挑一站：</p>
        <div className="relative">
          {/* 路線：從第一站的圓心，畫到最後一站的圓心 */}
          <div
            className="absolute top-[10px] h-2"
            style={{ left: edge, right: edge }}
            aria-hidden="true"
          >
            <svg
              className="block h-full w-full"
              viewBox="0 0 100 8"
              preserveAspectRatio="none"
            >
              <line
                x1="0"
                y1="4"
                x2="100"
                y2="4"
                stroke={LINE}
                strokeWidth="8"
                pathLength="1"
                className="route-draw"
                style={{ animationDuration: `${DRAW_SECONDS}s` }}
              />
            </svg>
          </div>

          {/* 車站：線畫到哪一站，那一站就冒出來 */}
          <ol className="relative flex">
            {CITIES.map((city, i) => (
              <li key={city} className="flex-1">
                <button
                  type="button"
                  onClick={() => pickCity(city)}
                  disabled={searching}
                  className="group flex w-full flex-col items-center gap-2"
                >
                  <span
                    className="station-in h-7 w-7 rounded-full border-[6px] border-[#E5302F] bg-board group-hover:bg-[#E5302F]"
                    style={{
                      animationDelay: `${(DRAW_SECONDS * i) / (CITIES.length - 1)}s`,
                    }}
                  />
                  <span className="text-sm font-bold group-hover:underline sm:text-lg">
                    {city}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
```

- `CITIES`：熱門城市。如果之後搜了別的城市，想放上來，直接改這個陣列就好（最好是資料庫已經有景點的）。
- `border-[#E5302F]`、`group-hover:bg-[#E5302F]`：顏色寫在 class 裡也可以，只要是**寫死的完整字串**，Tailwind 就掃得到（第 1 段說的是「拼起來的字串」不行）。
- `aria-hidden="true"`：路線只是裝飾，螢幕閱讀器跳過它；真正能按的是下面的車站按鈕。

#### 步驟 12：`app/components/AttractionCard.tsx` 整個換掉

```tsx
import type { Destination } from "@/app/lib/types";

type Props = {
  destination: Destination;
  children?: React.ReactNode; // 卡片最下面要放的東西（例如「加入＋」），可以不放
};

// 一個景點：像車站的站牌，白底細框，站名用最粗的字
export default function AttractionCard({ destination, children }: Props) {
  return (
    <article className="flex flex-col rounded-md border border-rule bg-board">
      <div className="flex-1 p-4">
        <h3 className="text-lg leading-snug font-black">
          {destination.place_name}
        </h3>
        <p className="mt-1 text-sm text-ink-2">
          {destination.geo_tags ?? destination.city_name}
        </p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed">
          {destination.description}
        </p>
      </div>
      {/* 有按鈕才多一條底下的區塊 */}
      {children && (
        <div className="flex justify-end border-t border-rule px-4 py-2">
          {children}
        </div>
      )}
    </article>
  );
}
```

`{children && (...)}`：沒選行程時，首頁傳進來的是 `null`（`addButton` 回 `null`），就不畫最下面那條，卡片比較乾淨。

#### 步驟 13：首頁 `app/page.tsx` 改四個地方

**① import** 多一行（`AttractionCard` 那行的下面）：

```tsx
import HomeHero from "@/app/components/HomeHero";
```

**② `addButton` 裡面的兩個 `return`**：從 `if (inPool.has(destinationId)) {` 到最後的 `);` 為止，換成（只換了樣式）：

```tsx
    if (inPool.has(destinationId)) {
      return <span className="text-sm font-bold text-ink-2">✓ 已加入</span>;
    }
    return (
      <button
        type="button"
        onClick={() => addPlace.mutate(destinationId)}
        disabled={addPlace.isPending}
        className="rounded-full border-2 border-ink px-4 py-1 text-sm font-bold hover:bg-ink hover:text-white disabled:opacity-50"
      >
        加入＋
      </button>
    );
```

**③ `handleSubmit`** 整個換成 `startSearch`（表單搬進 `HomeHero` 了，這裡只要「開始搜尋」這件事）：

```tsx
  // 開始搜尋：在輸入框按「搜尋」、或點了路線上的城市，都走這裡
  function startSearch(location: string) {
    if (!location) return; // 什麼都沒打，就不搜
    setSearched(location);
    setTaskFailed(false);
  }
```

**④ 最後的 `return (...)`** 整段換掉（從 `return (` 到函式最後的 `);`）：

```tsx
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
      <HomeHero
        keyword={keyword}
        onKeywordChange={setKeyword}
        onSearch={startSearch}
        searching={isFetching}
      />

      {isError && (
        <p className="mb-4 rounded-md border-l-4 border-[#E5302F] bg-board p-3">
          搜尋失敗：請確認後端（uvicorn）有在跑
        </p>
      )}

      {taskFailed && (
        <p className="mb-4 rounded-md border-l-4 border-[#E5302F] bg-board p-3">
          AI 找景點失敗了，請重新整理頁面後再搜一次
        </p>
      )}

      {/* AI 在背景找的時候：像車站的電子看板，深藍底白字 */}
      {data?.status === "processing" && !taskFailed && (
        <p className="mb-4 rounded-md bg-ink p-4 text-white">
          資料庫裡「{data.location}」的景點還不夠，AI 正在背景幫你找，大約 1
          分鐘。找到會自動顯示，不用重新整理。
        </p>
      )}

      {data && (
        <section>
          {/* 結果的標題列：左邊是城市和景點數，右邊是「加入到」哪個行程 */}
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
            <h2 className="text-2xl font-black">
              {data.location}
              <span className="ml-2 font-num text-lg font-bold text-ink-2">
                {data.destinations.length} 個景點
              </span>
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <label htmlFor="trip-select" className="text-ink-2">
                加入到
              </label>
              <select
                id="trip-select"
                value={selectedTrip?.id ?? ""}
                onChange={(e) =>
                  setTripId(e.target.value ? Number(e.target.value) : null)
                }
                className="rounded-md border border-rule bg-board px-3 py-1.5 font-bold"
              >
                <option value="">選一個行程</option>
                {trips?.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {trip.title}
                  </option>
                ))}
              </select>
              {trips?.length === 0 && (
                <Link href="/trips" className="font-bold underline">
                  先去建立一個行程
                </Link>
              )}
            </div>
          </div>

          {addPlace.isError && (
            <p className="mb-4 rounded-md border-l-4 border-[#E5302F] bg-board p-3 text-sm">
              {addPlace.error.message}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.destinations.map((d) => (
              <AttractionCard key={d.id} destination={d}>
                {addButton(d.id)}
              </AttractionCard>
            ))}
          </div>
        </section>
      )}
    </main>
  );
```

- 原本的 `<h1>`、`<form>` 都換成 `<HomeHero ... />`。
- 「加入到」的選單搬進結果的標題列：搜尋之前用不到，就不出現。
- AI 在背景找的時候，那段提示改成深藍底白字，像車站的電子看板。
- `<label htmlFor="trip-select">` 對上 `<select id="trip-select">`：點「加入到」這幾個字，選單也會被選到；螢幕閱讀器也知道這個選單是做什麼的。

#### 步驟 14：測試

確認前後端都在跑，打開 http://localhost:3000 。

**① 路線畫出來**

1. 一打開，紅線從札幌往福岡畫過去，每一站依序冒出來。
2. 按 `F5` 再看一次。
3. 滑鼠移到「京都」上 → 圓圈變實心紅色、字有底線。

**② 點城市搜尋**

1. 點「京都」→ 輸入框自己變成「京都」，下面出現「京都 26 個景點」和景點卡片。
2. 右邊「加入到」選「京都三日遊」→ 已經在景點池的顯示「✓ 已加入」，其他是「加入＋」。按一個「加入＋」→ 變成「✓ 已加入」。
3. 在輸入框打「大阪」按搜尋 → 一樣的流程。

**③ 手機寬度**

`Cmd + Option + I` → `Cmd + Shift + M` 選一支手機 → 路線縮成一排，六站都看得到，畫面不能左右捲。

**④ 減少動態效果**

1. 開發者工具開著，按 `Cmd + Shift + P`，打 `reduced`，選 **Emulate CSS prefers-reduced-motion: reduce**。
2. 按 `F5` → 路線一打開就是完整的，沒有畫的過程。
3. 再按一次 `Cmd + Shift + P`，打 `reduced`，選 **Do not emulate CSS prefers-reduced-motion** 恢復。

### 3. 這一段結束後的資料夾

```
frontend/app/
├── components/
│   ├── AttractionCard.tsx ← 改：站牌樣式
│   └── HomeHero.tsx       ← 新增：大標題、搜尋框、熱門城市的路線
├── globals.css            ← 改：路線畫出來、車站冒出來的動畫
└── page.tsx               ← 改：用 HomeHero、結果標題列、新樣式
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 首頁大圖 | 11 張風景照，一張一張淡入淡出 | 一條會自己畫出來的路線 |
| 熱門搜尋 | 一排按鈕 | 路線上的車站，從北到南排 |
| 搜尋結果在哪 | 另一頁 `/search` | 同一頁，搜尋框下面 |
| 景點卡片 | 圓角、陰影、照片 | 站牌：白底細框、粗黑體站名（照片第 3 段加） |
| 動畫 | `framer-motion`，很多地方都有 | 這一段只有首頁的路線；其他動畫第 5 段才加，而且只回應你的動作 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 路線沒有動畫，或一條線都沒有 | `globals.css` 改了卻沒生效（第 1 段遇過的 `.next` 快取） | 停掉 `npm run dev`，`rm -rf .next`，再開 |
| 線沒有對準車站的圓心 | 線的 `top` 和車站大小對不上：圓圈 28px（`h-7`），圓心在 14px；線 8px（`h-2`），所以 `top` 是 14 − 4 = 10px | 對照步驟 11 |
| 車站一開始就全部出現，沒有跟著線 | `station-in` 的動畫少了 `both`，延遲的時間裡沒有先藏起來 | 對照步驟 10 |
| 點熱門城市沒反應 | 首頁沒有把 `startSearch` 傳進 `onSearch` | 對照步驟 13 ④ |
| lint 說 `'handleSubmit' is assigned a value but never used` | 步驟 13 ③ 新增了 `startSearch`，但舊的 `handleSubmit` 沒刪 | 刪掉 `handleSubmit` |

### 📌 這一段的 3 個重點

1. **首頁大圖說明這個網站在做什麼**：一條路線，車站就是熱門城市，點了就搜尋。
2. **線是用虛線的偏移「推」出來的**：`pathLength="1"` 讓長度變成 1，`stroke-dashoffset` 從 1 動到 0；車站的延遲跟著線的時間算。
3. **只有一個地方自己動，而且尊重「減少動態效果」**：`prefers-reduced-motion` 的人直接看到畫好的路線。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼熱門城市只挑資料庫裡已經有景點的城市？
2. 如果拿掉 `pathLength="1"`，`stroke-dasharray: 1` 會變成什麼樣子？
3. 為什麼要寫 `@media (prefers-reduced-motion: reduce)`？
4. 搜尋的狀態（`keyword`、`searched`）為什麼放在首頁，不放在 `HomeHero` 裡？

<details>
<summary>點開看解答</summary>

1. 點了就要馬上有結果。如果放一個沒搜過的城市，點下去就會派 worker、叫 AI 去找，要等一分鐘，還會花 Gemini 的額度；而且 worker 沒開的話就一直等不到。挑資料庫已經有的，點了直接從資料庫拿。
2. 沒有 `pathLength` 的話，`1` 就是真的 1 個單位（大約 1 像素），整條線會變成「畫 1 點、空 1 點」的細點點虛線，偏移從 1 動到 0 也只是點點挪動一下，看不到「畫出來」的效果。`pathLength="1"` 讓「1」等於整條線的長度。
3. 有些人看到大範圍的動畫會頭暈、不舒服，所以在系統設定裡開了「減少動態效果」。網站應該照著這個設定，不要硬播動畫；我們就直接顯示畫好的路線，資訊一樣完整。
4. 搜尋的結果、等 AI 的 SSE、「加入到」的選單都在首頁，它們都要用到「現在搜的是哪個城市」。狀態放在 `HomeHero` 裡的話，首頁拿不到；放在首頁，再把值和改的方法（`onKeywordChange`、`onSearch`）傳給 `HomeHero`，兩邊都用得到。

</details>

#### 你的實作紀錄（2026-11-22）

- 4 個檔案都正確：`globals.css`、`HomeHero.tsx`、`AttractionCard.tsx` 跟教材一模一樣。`page.tsx` 只差一個地方：`import HomeHero from "./components/HomeHero";` 用的是相對路徑，教材是 `"@/app/components/HomeHero"`。兩種都找得到同一個檔案，功能一樣；只是同一個檔案裡其他 import 都用 `@/`，統一比較好讀，要不要改都可以。
- 型別檢查、lint 都通過。3000 送出來的 CSS 裡有 `route-draw`、`station-in`、`border-[#E5302F]`，這次沒有遇到 `.next` 快取的問題。
- 用 Chrome 開一個沒有 cookie 的視窗看你的 3000（只看不改），步驟 14 的四項都對：
  - ① 線畫到一半時，札幌到大阪已經冒出來，廣島、福岡還沒；畫完之後，線的兩端剛好在札幌和福岡的圓心上（差不到 0.1 像素），上下也對準圓心。
  - ② 點「京都」→ 輸入框變成「京都」，出現「京都 26 個景點」和 26 張卡片。
  - ③ 手機寬度（390）六站排成一排，畫面沒有左右捲。
  - ④ 開「減少動態效果」→ 線一打開就是畫好的，沒有動畫。
  - 主控台沒有錯誤。

---

## 第 3 段：景點照片

### 開始前的測試結果（2026-11-22）

在 scratchpad 複製了一份你的專案，後端開在 8100、前端開在 3100。資料庫用的是同一個，但這一段只讀資料庫，不會寫入。照片是用你後端的 key 實際去拿的：

- **金閣寺**：
  - 第 1 步問「有哪些照片」花 0.35 秒，回來 10 張。
  - 第 2 步拿網址花 0.15 秒，拿到 `lh3.googleusercontent.com` 的網址和拍照的人。
  - 同一個金閣寺問兩次，兩次拿到的**照片名字不一樣**。所以 Google 才說名字不能存。
- **出錯的情況**：
  - 不存在的景點 `999999`：回 404「找不到這個景點」。
  - key 打錯：Google 回 400，我們回 502。
- **搜「京都」**：
  - 26 張卡片裡，一打開只拿了畫面附近的 9 張。
  - 直接跳到最下面時，中間沒經過的卡片都沒有拿。
  - 「花見小路」Google 沒有照片，卡片上顯示「沒有照片」。
- **搜「大阪」再點回「京都」**：京都的照片沒有再拿一次。
- 手機寬度不會左右捲，主控台沒有錯誤。
- 測試總共用掉大約 90 次照片額度（每月 1,000 次免費）。
- **測試時抓到一個問題**：前端剛開、還在編譯的那一次，第三排的照片一直出不來。原因和改法寫在下面「瀏覽器有時一次通知好幾筆」。

> **跟原本的計畫不一樣的地方**
> 1. 原本要把照片網址存進 Redis。查了 Google 的規定，照片不准存，所以拿掉了。
> 2. 原本要用 `next/image`，也因為同一個原因改用一般的 `<img>`。
> 3. 景點池的照片延到第 4 段。景點池一列很窄，放不下照片下面規定要標的「拍照的人」。第 4 段重做編輯頁時再一起放。

### 1. 學到的觀念

#### 拿一張照片要兩步

Google 的照片沒辦法用地點 id 直接拿，要分兩步：

1. 先問「這個地點有哪些照片」。Google 會回一串照片，每張都有一個很長的名字（`places/…/photos/…`）。
2. 再拿其中一張的名字，去換「照片網址」。

| 步驟 | 問 Google 什麼 | 收費 |
|---|---|---|
| 1 | 這個地點有哪些照片（Place Details，只要 `photos` 一個欄位） | **不限次數免費** |
| 2 | 這張照片的網址（Place Photos） | 每月前 1,000 次免費，之後每 1,000 次 7 美元 |

第 1 步只要 `photos` 一個欄位，Google 把它算在最便宜的一級（IDs Only），不收錢。這就是第 3 課說的 Field Mask：要的欄位越少越便宜。

要錢的是第 2 步。一張 0.007 美元聽起來很少，但搜一次京都就有 26 張卡片。每月免費的 1,000 次，大約夠你把 38 個城市的結果從頭捲到尾。

#### Google 不准存照片

原本打算把照片網址存進 Redis（第 4 課的小白板），同一個景點就不用一直去問 Google。查了 Google 的規定以後，發現不能這樣做：

- **照片的名字不能存**，而且會過期。每次都要用第 1 步重新拿。上面測到的「同一個金閣寺，兩次名字不一樣」就是這個原因。
- **照片網址只是暫時的**，過一陣子就失效。
- Google 的內容只能照它允許的方式存。地點 id 可以一直存（我們的 `google_place_id` 就是），照片不在允許的名單裡。

所以後端每次都重新問 Google，資料庫和 Redis 都不放照片。

前端的 TanStack Query 會把網址記在記憶體裡。這是頁面開著時「正在用」，重新整理就沒了，不算存起來。

> 用餐廳來比喻：Google 的照片就像向別家借來的菜單照片。可以拿給客人看，但不能影印一份收進自己的檔案櫃。每次要給客人看，都要再借一次。

#### 看到才拿：`IntersectionObserver`

既然每張照片都要算錢，就不要一搜尋就把 26 張全部拿下來。捲到附近才拿，沒看到的就不拿。Google 的說明文件也建議這樣做。

`IntersectionObserver` 是瀏覽器內建的「盯梢員」。你告訴它要盯哪個東西，那個東西一進到畫面，它就會通知你：

```tsx
const observer = new IntersectionObserver(
  (entries) => { ... }, // 有變化時，瀏覽器會呼叫這個函式
  { rootMargin: "200px" }, // 把畫面往外多算 200px：快捲到了就先開始拿
);
observer.observe(box); // 開始盯這個框
observer.disconnect(); // 不盯了
```

看到之後，把 `nearScreen` 改成 `true`。`useQuery` 寫了 `enabled: nearScreen`，這時就會開始拿照片。`enabled` 在第 7 課的編輯頁用過。

**為什麼不直接用 `<img loading="lazy">`？** 它只是讓「圖片」晚一點下載。但我們得先打後端拿網址，錢在拿網址的時候就已經花掉了。要省錢，就要在拿網址之前先判斷卡片有沒有被看到。

#### 瀏覽器有時一次通知好幾筆

`entries` 是一個陣列。平常每次只有一筆，但瀏覽器很忙的時候（例如前端剛開、還在編譯），可能會把「還沒進畫面」和「進畫面了」兩筆一起送來。

這時如果只看第一筆，就會以為還沒進畫面，而且之後不會再通知。所以要用 `entries.some(...)`，只要其中有一筆說「進來了」就算。

這是測試時真的遇到的。一開始寫的是 `([entry]) => ...`，只看第一筆。結果前端剛開的那一次，第三排的照片一直出不來。

#### 先佔好位置

照片的框用 `aspect-[16/10]`：寬度跟著卡片，高度固定是寬度的 10/16。

照片還沒到的時候，灰色的框已經在那裡了。照片到了就直接填進框裡，卡片不會突然變高，也不會把下面的東西往下推。

#### 為什麼不用 `next/image`

Next.js 的 `<Image>` 會先把照片抓到我們的伺服器，縮成適合的大小、存起來，再送給瀏覽器。一般的照片這樣做很好，但這裡有兩個問題：

- Google 不准存照片。
- 第 2 步已經用 `maxWidthPx` 請 Google 縮好大小了，不需要再縮。

所以這裡用一般的 `<img>`。

ESLint 看到 `<img>` 會提醒「建議用 `<Image>`」。所以在它上面加一行 `eslint-disable-next-line`，意思是「下一行我知道，是故意的」。

#### 一定要標出處

Google 規定了三件事：

- 照片有拍照的人（`authorAttributions`）時，顯示照片的地方就要寫出來，而且最好連到他的頁面。
- 在 Google 地圖以外的地方顯示 Google 的內容，要標「Google Maps」，這幾個字不能改。
- 使用者要能點進 Google 地圖，看到那張照片（`googleMapsUri`）。

所以照片下面有一行「照片：作者」和「Google Maps」，點照片會打開 Google 地圖。

#### 沒有照片時，回 `null` 不回 404

有些景點 Google 就是沒有照片，例如測試時的「花見小路」。這不是錯誤，所以後端回 `200` 和 `null`，前端顯示「沒有照片」。

如果回 404，每張沒有照片的卡片都會在瀏覽器的主控台印一行紅字，看起來像壞掉了。錯誤碼只留給真的出錯的情況：景點不存在回 404，Google 出問題回 502。

`response_model=PhotoOut | None` 的意思是告訴 FastAPI：這支 API 可能回照片，也可能回 `null`。

### 2. 實作步驟

這一段**前後端都要改**。

#### 步驟 15：後端 `services/places.py` 加上 `place_photo`

加在檔案最下面 `if __name__ == "__main__":` 的**上面**，前後各空兩行：

```python
# 只要 photos 一個欄位：屬於 Place Details Essentials (IDs Only)，不限次數免費
PHOTOS_FIELD_MASK = "photos"
PHOTO_WIDTH = 640  # 照片要多寬（像素）。卡片大約 320 寬，手機和 Mac 的螢幕要兩倍才清楚


def place_photo(google_place_id: str) -> dict | None:
    """一個地點的第一張照片。Google 不准存照片，所以每次都重新問"""
    # 第 1 步：問這個地點有哪些照片（免費）
    resp = requests.get(
        DETAILS_URL + google_place_id,
        headers={"X-Goog-Api-Key": MAPS_API_KEY,
                 "X-Goog-FieldMask": PHOTOS_FIELD_MASK},
        timeout=10,
    )
    resp.raise_for_status()
    photos = resp.json().get("photos", [])
    if not photos:
        return None  # 這個地點沒有照片

    photo = photos[0]  # 只拿第一張
    # 第 2 步：拿這張照片的網址（要錢：每月前 1,000 次免費，之後每 1,000 次 7 美元）
    media = requests.get(
        f"https://places.googleapis.com/v1/{photo['name']}/media",
        headers={"X-Goog-Api-Key": MAPS_API_KEY},
        # skipHttpRedirect：回給我們網址就好，不要直接回整張圖片
        params={"maxWidthPx": PHOTO_WIDTH, "skipHttpRedirect": "true"},
        timeout=10,
    )
    media.raise_for_status()

    # 拍照的人：Google 規定一定要標出來。通常只有一位，就拿第一位
    authors = photo.get("authorAttributions", [])
    author = authors[0] if authors else {}
    return {
        "url": media.json()["photoUri"],
        "author_name": author.get("displayName"),
        "author_uri": author.get("uri"),
        "maps_uri": photo.get("googleMapsUri"),
    }
```

- `DETAILS_URL` 是第 7 課就有的 `https://places.googleapis.com/v1/places/`，這裡直接拿來用。
- `photos[0]`：Google 最多回 10 張，第一張通常最有代表性，我們只拿這一張。
- `skipHttpRedirect`：如果不加，Google 會直接把整張圖片傳回來。加了，只回一小段 JSON，裡面有照片網址 `photoUri`，我們把這個網址交給瀏覽器去下載。
- `.get("photos", [])`、`.get("displayName")`：Google 沒給這個欄位的時候不會出錯，會拿到空的陣列或 `None`。

#### 步驟 16：`schemas/destination.py` 最下面加上

```python
# 景點的照片。Google 給的網址過一陣子就會失效，所以不存，每次都重新拿
class PhotoOut(BaseModel):
    url: str  # 照片網址
    author_name: str | None  # 拍照的人
    author_uri: str | None  # 拍照的人在 Google 地圖上的頁面
    maps_uri: str | None  # 這張照片在 Google 地圖上的頁面
```

#### 步驟 17：`router/destinations.py` 改三個地方

**① 最上面**多一行（`from fastapi ...` 那行的上面）：

```python
import requests
```

**② import** 那兩行改成：

```python
from schemas.destination import DestinationCreate, DestinationOut, PhotoOut
from services.places import place_photo
```

（第一行只是在最後多了 `PhotoOut`，第二行是新加的。）

**③ 檔案最下面**加上：

```python
@router.get(
    "/api/destinations/{destination_id}/photo", response_model=PhotoOut | None
)
def destination_photo(destination_id: int, db: Session = Depends(get_db)):
    destination = db.get(Destination, destination_id)
    if destination is None:
        raise HTTPException(status_code=404, detail="找不到這個景點")
    if not destination.google_place_id:
        return None  # 沒有 Google 的地點 id，就沒辦法問照片
    try:
        return place_photo(destination.google_place_id)
    except requests.RequestException:
        raise HTTPException(status_code=502, detail="Google 照片拿不到，請稍後再試")
```

- 寫法跟第 7 課的 `/api/places/autocomplete` 一樣：Google 出錯就回 502，表示「是我們後面的服務壞了，不是你的請求有問題」。
- 這支 API 沒有檢查登入。景點本來就是大家都能搜尋的，照片也一樣。

#### 步驟 18：先測後端

uvicorn 有開 `--reload`，存檔之後會自己重開。在另一個終端機輸入：

```bash
curl -s http://127.0.0.1:8000/api/destinations/7/photo
```

7 號是金閣寺。會看到類似這樣的結果：

```
{"url":"https://lh3.googleusercontent.com/...","author_name":"...","author_uri":"https://maps.google.com/maps/contrib/...","maps_uri":"https://www.google.com/maps/place/..."}
```

把 `url` 引號裡的網址貼到瀏覽器，可以看到照片。

再試一個不存在的景點：

```bash
curl -s http://127.0.0.1:8000/api/destinations/999999/photo
```

會看到 `{"detail":"找不到這個景點"}`。

每打一次 7 號都會用掉一次照片額度，測一兩次就好。

#### 步驟 19：`app/lib/types.ts` 加上（放在 `Destination` 的下面）

```ts
// 後端 GET /api/destinations/{id}/photo 回傳的樣子（沒有照片時，後端回 null）
export type DestinationPhoto = {
  url: string; // 照片網址
  author_name: string | null; // 拍照的人
  author_uri: string | null; // 拍照的人在 Google 地圖上的頁面
  maps_uri: string | null; // 這張照片在 Google 地圖上的頁面
};
```

#### 步驟 20：`app/lib/api.ts` 改兩個地方

**① 最上面的 import** 在 `Destination,` 下面多一行：

```ts
  DestinationPhoto,
```

**② 在 `searchGooglePlaces` 的下面、`// ---------- 行程 ----------` 的上面**加上：

```ts
// 景點的照片：後端再去問 Google。這個景點沒有照片，會拿到 null
export function getDestinationPhoto(destinationId: number) {
  return apiFetch<DestinationPhoto | null>(
    `/api/destinations/${destinationId}/photo`,
  );
}
```

#### 步驟 21：新增 `app/components/PlacePhoto.tsx`

```tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { getDestinationPhoto } from "@/app/lib/api";

type Props = {
  destinationId: number;
  name: string; // 景點名稱：圖片載不出來、或用螢幕閱讀器的人，會看到（聽到）這個
};

// 景點照片：捲到畫面附近才去拿（每拿一張都算 Google 的額度），下面標出拍照的人
export default function PlacePhoto({ destinationId, name }: Props) {
  const boxRef = useRef<HTMLDivElement>(null); // 照片的框，等一下請瀏覽器盯著它
  const [nearScreen, setNearScreen] = useState(false); // 框有沒有捲到畫面附近過

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    // 請瀏覽器幫忙盯著這個框：進到畫面、或離畫面不到 200px，就通知我們
    const observer = new IntersectionObserver(
      // 瀏覽器有時會一次送好幾筆（例如很快就捲過去），只要有一筆說「進來了」就算
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearScreen(true);
          observer.disconnect(); // 看到一次就夠了，不用再盯
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(box);
    // 收拾：卡片不見了（例如換搜別的城市），也不用再盯
    return () => observer.disconnect();
  }, []);

  const { data: photo, isError } = useQuery({
    queryKey: ["photo", destinationId],
    queryFn: () => getDestinationPhoto(destinationId),
    enabled: nearScreen, // 還沒捲到附近，就先不要拿
    staleTime: Infinity, // 這一頁開著的時候，同一個景點不要拿第二次（又算一次額度）
    retry: false,
  });

  return (
    <figure>
      {/* 框的比例先固定好：照片還沒到也先佔好位置，卡片才不會突然變高 */}
      <div ref={boxRef} className="aspect-[16/10] bg-platform">
        {photo && (
          // 點照片：到 Google 地圖看這張照片的大圖
          <a href={photo.maps_uri ?? undefined} target="_blank" rel="noreferrer">
            {/* 不用 next/image：它會把照片抓到我們的伺服器、縮小後存起來，Google 不准存照片 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={name}
              className="h-full w-full object-cover"
            />
          </a>
        )}
        {(photo === null || isError) && (
          <p className="flex h-full items-center justify-center text-sm text-ink-2">
            {isError ? "照片載入失敗" : "沒有照片"}
          </p>
        )}
      </div>

      {/* Google 規定：照片要標出拍照的人，在地圖以外的地方還要寫 Google Maps */}
      {photo && (
        <figcaption className="flex justify-between gap-3 px-4 pt-2 text-xs text-ink-2">
          {photo.author_name && (
            <span className="truncate">
              照片：
              <a
                href={photo.author_uri ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="font-bold hover:underline"
              >
                {photo.author_name}
              </a>
            </span>
          )}
          <span className="ml-auto shrink-0">Google Maps</span>
        </figcaption>
      )}
    </figure>
  );
}
```

- `useRef` 第 7 課用過。這裡拿來指著照片的框，`IntersectionObserver` 才知道要盯哪一個。
- `useEffect(..., [])`：最後的 `[]` 表示只在卡片第一次出現時開始盯。`return () => observer.disconnect()` 是收拾，跟第 5 課 SSE 的 `es.close()` 一樣。
- `staleTime: Infinity`：只要頁面開著，同一個景點的照片就不會再拿第二次。搜大阪再回到京都，京都的照片直接從記憶體拿。
- `photo` 有三種情況：
  - `undefined`：還沒拿，或正在拿。只顯示灰色的框。
  - `null`：後端說這個景點沒有照片。顯示「沒有照片」。
  - 有值：顯示照片。

  所以這裡要寫 `photo === null`，不能寫 `!photo`。寫 `!photo` 的話，還在拿的時候也會跳出「沒有照片」。
- `href={photo.maps_uri ?? undefined}`：萬一 Google 沒給連結，`href` 就是空的，連結點了也不會跑到奇怪的地方。
- `target="_blank" rel="noreferrer"`：在新分頁打開，而且不告訴新分頁是從哪裡點過來的。
- `truncate`：作者名字太長的時候，切掉並加「…」，不會擠到「Google Maps」。

#### 步驟 22：`app/components/AttractionCard.tsx` 改兩個地方

**① 最上面**多一行（`import type { Destination } ...` 的上面）：

```tsx
import PlacePhoto from "@/app/components/PlacePhoto";
```

**② `<article ...>` 那一行**換成下面這段（`className` 多了 `overflow-hidden`，下面多了 `<PlacePhoto />`）：

```tsx
    <article className="flex flex-col overflow-hidden rounded-md border border-rule bg-board">
      <PlacePhoto
        destinationId={destination.id}
        name={destination.place_name}
      />
```

`overflow-hidden`：照片是方角的。卡片有圓角，超出圓角的部分要切掉，照片的角才會跟著卡片變圓。

只換 `<article ...>` 這**一行**；下面的 `<div className="flex-1 p-4">`（站名、地區、介紹）**不要動**。改完的 `return` 長這樣，可以對照：

```tsx
  return (
    <article className="flex flex-col overflow-hidden rounded-md border border-rule bg-board">
      <PlacePhoto
        destinationId={destination.id}
        name={destination.place_name}
      />
      <div className="flex-1 p-4">
        <h3 className="text-lg leading-snug font-black">
          {destination.place_name}
        </h3>
        <p className="mt-1 text-sm text-ink-2">
          {destination.geo_tags ?? destination.city_name}
        </p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed">
          {destination.description}
        </p>
      </div>
      {/* 有按鈕才多一條底下的區塊 */}
      {children && (
        <div className="flex justify-end border-t border-rule px-4 py-2">
          {children}
        </div>
      )}
    </article>
  );
```

#### 步驟 23：測試

確認前後端都在跑，打開 http://localhost:3000 。

**① 照片出現**

1. 點路線上的「京都」→ 卡片最上面出現照片，照片下面有「照片：（作者）」和「Google Maps」。
2. 找到「花見小路」→ 顯示「沒有照片」。

**② 看到才拿**

1. `Cmd + Option + I` 打開開發者工具 → **Network** → 上面的篩選框打 `photo`。
2. 按 `F5`，再點「京都」→ 只出現畫面附近那幾張卡片的請求（大約 6～9 筆，看你的螢幕多大）。
3. 慢慢往下捲 → 每捲到新的一排，就多出幾筆（一排有幾張卡片，就多幾筆）。

**③ 不會重拿**

1. 篩選框保持 `photo`，在 Network 按左上角的 🚫 把清單清空。
2. 點「大阪」→ 出現大阪的請求。
3. 再點「京都」→ 剛才看過的那幾張不會再出現在清單上。

**④ 出處的連結**

1. 點一張照片 → 新分頁打開 Google 地圖上的那張照片。
2. 點作者的名字 → 新分頁打開作者在 Google 地圖上的頁面。

**⑤ 手機寬度**

`Cmd + Shift + M` 選一支手機 → 卡片排成一欄，照片佔滿卡片的寬度，畫面不能左右捲。

### 3. 這一段結束後的資料夾

```
backend/
├── router/destinations.py   ← 改：GET /api/destinations/{id}/photo
├── schemas/destination.py   ← 改：PhotoOut
└── services/places.py       ← 改：place_photo（問 Google 拿照片）

frontend/app/
├── components/
│   ├── AttractionCard.tsx   ← 改：最上面放照片
│   └── PlacePhoto.tsx       ← 新增：捲到附近才拿照片、標出拍照的人
└── lib/
    ├── api.ts               ← 改：getDestinationPhoto
    └── types.ts             ← 改：DestinationPhoto
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 誰去問 Google | 瀏覽器用 Maps JS 的 `Place`（瀏覽器的 key） | 後端（後端的 key，瀏覽器看不到） |
| 什麼時候拿 | 卡片一出現就拿 | 捲到畫面附近才拿 |
| 拿到的網址 | 存進瀏覽器的 `sessionStorage`，重新整理也還在，關掉分頁才清掉 | 不存，只在頁面開著的時候記在記憶體，重新整理就沒了 |
| 拍照的人 | 有拿到，但沒有顯示 | 照片下面顯示，可以點 |
| 沒有照片 | 換成一張預設圖 | 灰色的框寫「沒有照片」 |
| 其他地方的照片 | 「我的行程」的卡片、首頁的「探索」、編輯頁地圖點開的小視窗也有 | 這一段只有搜尋結果；景點池第 4 段再加 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 每張都是「照片載入失敗」 | 後端回 502：Google 拒絕了（key 打錯、Places API 沒開） | 看 uvicorn 的終端機有沒有錯誤；用步驟 18 的 `curl` 單獨測後端 |
| 照片都沒出來，Network 也沒有任何 `photo` 請求 | `nearScreen` 一直是 `false`：`ref={boxRef}` 沒有放到框的 `<div>` 上 | 對照步驟 21 |
| 一打開 Network 就出現 26 筆 `photo` | 少了 `enabled: nearScreen`，每張卡片一出現就拿 | 對照步驟 21 |
| 前端剛開的第一次，有一排照片一直出不來 | 用 `([entry]) => ...` 只看第一筆通知 | 改用 `entries.some(...)` |
| 還在拿的時候就閃過「沒有照片」 | 寫成 `!photo`，把「還沒拿到」也當成「沒有照片」 | 寫 `photo === null` |
| 後端回 500，終端機出現 `ResponseValidationError` | `place_photo` 回傳的名字跟 `PhotoOut` 的欄位對不上（例如打成 `author`） | 對照步驟 15、16 |
| 卡片只剩照片和按鈕，沒有站名和介紹 | 步驟 22 ② 換 `<article>` 那一行時，連下面的 `<div className="flex-1 p-4">…</div>` 一起刪掉了 | 把那一塊放回 `<PlacePhoto />` 下面，對照步驟 22 改完的樣子 |
| 照片的上面兩個角是方的，跟卡片的圓角對不上 | `<article>` 少了 `overflow-hidden` | 對照步驟 22 |
| lint 說 `Using <img> could result in slower LCP` | 少了 `eslint-disable-next-line` 那一行 | 對照步驟 21 |

### 📌 這一段的 3 個重點

1. **拿照片分兩步**：先問「有哪些照片」（免費），再拿網址（每月 1,000 次免費）。Google 不准存照片，所以每次都重新問。
2. **看到才拿**：`IntersectionObserver` 盯著照片的框，捲到附近才把 `enabled` 打開；同一頁不重拿。
3. **一定要標出處**：拍照的人加上「Google Maps」，點照片可以到 Google 地圖。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 第 1 步的 Field Mask 只寫了 `photos`。如果順手多加一個 `displayName`，會發生什麼事？
2. 為什麼不把照片網址存進 Redis？存了明明比較省錢。
3. 如果拿掉 `enabled: nearScreen`，搜一次京都會怎樣？
4. 照片的框為什麼要先用 `aspect-[16/10]` 固定比例？

<details>
<summary>點開看解答</summary>

1. Google 會照「要的欄位裡最貴的那一級」收錢。`displayName` 屬於 Place Details Pro，每月只免費 5,000 次，超過就要收錢。本來免費的第 1 步會變成要錢，而且每張照片都要多付這一次。
2. Google 規定照片的名字不能存，網址也只是暫時的。存起來一來違反規定，二來網址過一陣子就失效，卡片上會變成破圖。地點 id 可以存，所以我們存 `google_place_id`，照片每次都用它重新問。
3. 26 張卡片一出現就同時拿 26 張照片，連沒捲到、根本沒看到的也算錢。每月免費的 1,000 次會用得快很多。
4. 照片是後來才到的。框的高度沒有先定好的話，照片一到，卡片會突然變高，把下面的卡片往下推。使用者正在讀的字會跳走，正要按的按鈕也可能移開。

</details>

#### 你的實作紀錄（2026-11-23）

- 後端 3 個檔都正確：`schemas/destination.py` 跟教材一模一樣；`services/places.py` 的空行比教材更標準（`if __name__` 上面空兩行）；`router/destinations.py` 只多了一個空行。用 `curl` 打 7 號拿到照片和作者，打 999999 回 404。
- 前端 `types.ts`、`api.ts`、`PlacePhoto.tsx` 正確，`PlacePhoto.tsx` 只差編輯器自動換行。
- **真的遇到的問題**：`AttractionCard.tsx` 換 `<article>` 那一行時，連下面的 `<div className="flex-1 p-4">`（站名、地區、介紹）一起刪掉了，卡片上只剩照片。型別檢查和 lint 都抓不到，因為少一塊畫面在語法上還是對的，要用眼睛看才發現。放回去之後跟教材一模一樣。步驟 22 已經補上改完的完整樣子，常見踩雷也加了這一條。
- 用 Chrome 開一個沒有 cookie 的視窗看你的 3000（只看不改）：照片、「照片：作者」、「Google Maps」都有；花見小路顯示「沒有照片」；一打開只拿了畫面附近的 9 張，直接跳到最下面時中間的不拿；搜大阪再回京都，京都的照片不重拿；手機寬度不會左右捲；主控台沒有錯誤。
- **順便發現的舊問題**（跟這一段無關）：11/22 晚上搜了東京之後，搜「京都」會跑出 37 個景點，混進 11 個東京的。原因是 `services/ingest.py` 的 `find_existing` 用 `geo_tags.contains("京都")`，「日本,東京都,台東區」裡的「東京都」剛好包含「京都」兩個字。第 3 課就有的寫法，之後再單獨修。

---

## 插曲：搜「京都」跑出東京的景點

第 3 段檢查的時候發現的舊問題。這是第 3 課就留下來的寫法，跟畫面美化無關，在第 4 段之前先修掉。

### 發生了什麼

1. 11/22 晚上你搜了「東京」，AI 找到 11 個東京的景點，存進資料庫。它們的 `geo_tags` 像這樣：`日本,東京都,台東區,淺草`。
2. 之後再搜「京都」，原本是 26 個景點，變成 **37 個**，多出來的 11 個是淺草寺、東京晴空塔、澀谷十字路口這些東京的景點。
3. 原因在 `services/ingest.py` 的 `find_existing`。它用 `.contains("京都")` 來比對，翻成 SQL 就是 `LIKE '%京都%'`，意思是「字串裡**任何地方**有『京都』就算」。
4. 「東京都」這三個字拆開是「東」加上「京都」，所以東京的景點也被抓了進來。

原專案也有一樣的問題，它寫的是 `geo_tags LIKE '%京都%'`。

### 開始前的測試結果（2026-11-23）

把新、舊兩種比對方法拿到你的資料庫跑了 20 個地名（只讀，不寫入）：

| 搜尋 | 舊的 | 新的 |
|---|---|---|
| 京都 | 37（多了 11 個東京的） | **26** |
| 東京、大阪、札幌、名古屋、廣島、福岡、神戶 | 11、30、20、12、9、15、13 | 一樣 |
| 九州、北九州、北海道 | 24、1、20 | 一樣 |
| 京都府、京都市、東京都、日本 | 26、26、11、159 | 一樣 |
| 新宿、淺草、台東、中區、宮島 | 2、1、2、6、2 | 一樣 |

**只有「京都」變了，其他都跟以前一樣。**

另外，Redis 小白板上的 `search:京都` 存的還是舊的 37 筆，還要大約 1 小時才會自動擦掉。所以改完程式之後，要手動把它擦掉（步驟 25）。

### 1. 學到的觀念

#### `contains` 和 `startswith`

| SQLAlchemy | 翻成 SQL | 意思 | 搜「京都」時，「東京都」算不算 |
|---|---|---|---|
| `.contains("京都")` | `LIKE '%京都%'` | 任何地方有就算 | 算（錯了） |
| `.startswith("京都")` | `LIKE '京都%'` | **開頭**是才算 | 不算 |

`%` 在 `LIKE` 裡代表「這裡可以是任何字，幾個字都可以，也可以沒有」。

- 前後都有 `%`：前面、後面都可以有別的字，所以中間出現就算。
- 只有後面有 `%`：前面不能有別的字，所以開頭一定要是「京都」。

#### `geo_tags` 要看「每一段的開頭」

`geo_tags` 是好幾個地名用逗號串起來的，例如 `日本,京都府,京都市`。

我們要的是：**其中有一段的開頭是「京都」**。「京都府」「京都市」都是以「京都」開頭，算；「東京都」的開頭是「東」，不算。

一段的開頭只有兩種位置：

1. 整串的最前面：第一段 → 用 `.startswith("京都")`
2. 逗號的後面：第二段以後 → 找有沒有 `",京都"`，用 `.contains("," + "京都")`

| `geo_tags` | 開頭是「京都」嗎 | 有 `,京都` 嗎 | 結果 |
|---|---|---|---|
| `日本,京都府,京都市` | 不是（開頭是日本） | 有（`,京都府`） | ✅ 找到 |
| `日本,東京都,台東區,淺草` | 不是 | 沒有（只有 `,東京都`，逗號後面是「東」） | ❌ 不算 |

**為什麼不用「完全一樣」？** 你搜的是「京都」，但 `geo_tags` 裡寫的是「京都府」「京都市」，沒有剛好叫「京都」的那一段。要求完全一樣的話，一個都找不到。

`city_name` 也一起改成 `startswith`。`city_name` 是「京都」「大阪市」這種單一個名字，看開頭就夠了。

#### 改了規則，小白板上的舊答案還在

第 4 課的 Cache-Aside：先看小白板，沒有才去查資料庫，查完寫回小白板，1 小時後自動擦掉。

程式改了，小白板上 `search:京都` 存的還是**舊規則算出來的 37 筆**。小白板不知道規則改了，會繼續把這 37 筆交出去，直到 1 小時後過期。所以要自己擦掉。

規則是：**資料或規則改了，存著舊答案的地方要自己清掉**。前端的 TanStack Query 也一樣，它會記 5 分鐘，所以測試前要重新整理頁面。

#### 改查詢規則之前，先把新、舊的結果拿來比

查詢規則一改，影響的不只是你正在修的「京都」，**每一個地名**都會跟著變。

所以這次改之前，先拿 20 個地名把新、舊兩種寫法都跑一遍，確認只有京都變了，其他都一樣（上面的表）。如果只測京都，改壞了別的城市也不會知道。

### 2. 實作步驟

#### 步驟 24：`services/ingest.py` 的 `find_existing`

`or_(...)` 裡面的三行，換成下面這樣（`input_region` 那行不變）：

```python
            or_(
                Destination.input_region == location,
                # 「開頭是」，不是「包含」：不然搜「京都」會找到「東京都」
                Destination.city_name.startswith(location),
                # geo_tags 像「日本,京都府,京都市」，用逗號分成好幾段，要其中一段的開頭是 location。
                # 第一段：看整串的開頭；後面幾段：每一段前面都有逗號，所以找「,京都」
                Destination.geo_tags.startswith(location),
                Destination.geo_tags.contains("," + location),
            )
```

uvicorn 有 `--reload`，存檔後會自己重開。這裡**不用重開 worker**：worker 存景點的時候不會用到 `find_existing`。

#### 步驟 25：擦掉小白板上的舊答案

在 `travel-scheduler` 資料夾（`docker-compose.yml` 所在的地方）輸入：

```bash
docker compose exec redis redis-cli DEL "search:京都"
```

- 看到 `(integer) 1`：擦掉了。
- 看到 `(integer) 0`：本來就沒有了，可能已經過了 1 小時自動擦掉，也沒關係。

#### 步驟 26：測試

**① 先直接問 `find_existing`（不會派 worker）**

在 `backend` 資料夾輸入：

```bash
uv run python -c "from core.database import SessionLocal; from services.ingest import find_existing; db = SessionLocal(); print('京都', len(find_existing(db, '京都')), '京都府', len(find_existing(db, '京都府')), '東京', len(find_existing(db, '東京')))"
```

前面會印出很多行 SQL，這是 `core/database.py` 的 `echo=True`，第 2 課開的。看最後一行：

```
京都 26 京都府 26 東京 11
```

- **京都 26**：東京的景點不見了。
- **京都府 26**：這一個只能靠 `geo_tags` 的那兩行才找得到。如果是 0，就是那兩行寫錯了。
  - 京都的景點 `input_region` 本來就是「京都」，所以光測「京都」看不出 `geo_tags` 有沒有寫錯。
- **東京 11**：東京自己的景點還找得到。

往上捲一點，可以看到 SQLAlchemy 翻出來的 SQL：`city_name LIKE ... || '%%'`（開頭是）和 `geo_tags LIKE '%%' || ... || '%%'`（包含 `,東京`）。`%%` 就是 `%`：資料庫套件用 `%(名字)s` 當「這裡填值」的記號，所以真正的 `%` 要寫兩個。

**為什麼不直接在網頁搜「京都府」？** 萬一程式寫錯，資料庫一筆都找不到，就會派 worker 去叫 AI 找「京都府」，既花錢，又會多存一批重複的京都景點。直接問 `find_existing` 只查資料庫，比較安全。

**② 網頁上**

1. 打開 http://localhost:3000 ，按 `F5` 重新整理（把前端記的 5 分鐘清掉）。
2. 點路線上的「京都」→ 標題寫「京都 26 個景點」，往下捲不會看到淺草寺、東京晴空塔。
3. uvicorn 的終端機會出現 `📝 寫入快取：search:京都（26 筆）`：小白板換成新答案了。

### 3. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| `geo_tags`、`city_name` 怎麼比 | `LIKE '%京都%'`：任何地方有就算，搜「京都」也會找到「東京都」 | `geo_tags` 要其中一段的開頭是；`city_name` 要開頭是 |

### 4. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 程式改了，網頁上還是 37 個 | 小白板上的 `search:京都` 還是舊的；或前端記的 5 分鐘還沒過 | 步驟 25 擦掉；網頁按 `F5` |
| 京都 26，但「京都府」是 0 | `geo_tags` 那兩行寫錯，例如寫成 `startswith("," + location)` | 對照步驟 24 |
| 京都還是 37 | `geo_tags` 還留著舊的 `.contains(location)`（沒有 `"," +`） | 對照步驟 24 |
| 終端機只看到一堆 SQL，找不到數字 | 數字在最後一行 | 往下捲到底 |

### 📌 這一段的 3 個重點

1. **`contains` 是「任何地方有」，`startswith` 是「開頭是」**：搜「京都」不能找到「東京都」，所以要看開頭。
2. **用逗號串起來的欄位，要看「每一段的開頭」**：第一段看 `startswith`，其他段找 `"," + 地名`。
3. **規則改了，舊答案要自己擦**：Redis 小白板的 `search:京都` 要 `DEL`，前端要重新整理。

### 5. 小測驗

1. 如果把 `geo_tags` 改成 `geo_tags == location`（完全一樣才算），搜「京都」會怎樣？
2. 如果只寫 `Destination.geo_tags.contains("," + location)`，沒有 `startswith` 那一行，會漏掉什麼？
3. 為什麼改完程式還要 `DEL "search:京都"`？不擦會怎樣？
4. 為什麼這次要把 20 個地名都跑一遍，不是只測京都？

<details>
<summary>點開看解答</summary>

1. `geo_tags` 是一整串 `日本,京都府,京都市`，不會剛好等於「京都」，所以靠 `geo_tags` 一個都找不到。京都的景點還是會因為 `input_region == "京都"` 被找到，但搜「京都府」「北海道」這種不是 `input_region` 的地名，就全部找不到了。
2. 漏掉第一段剛好是這個地名的景點。例如有一筆 `geo_tags` 是 `京都府,京都市`（前面沒有「日本」），第一段「京都府」前面沒有逗號，找 `,京都` 找不到。我們現在的資料第一段都是「日本」，所以暫時看不出來，但 AI 不保證每次都這樣寫。
3. 小白板不知道規則改了，會繼續把舊規則算出來的 37 筆交出去，最多 1 小時。這段時間搜京都還是會看到東京的景點，你會以為程式沒改好。
4. 查詢規則一改，每一個地名的結果都可能跟著變。只測京都，就算把大阪、九州改壞了也不會發現。新、舊兩種一起跑，才能確定「只有該變的變了」。

</details>

#### 你的實作紀錄（2026-11-23）

- `services/ingest.py` 跟教材一模一樣。
- `find_existing` 直接問：`京都 26 京都府 26 東京 11`，三個都對。「京都府」是 26，表示 `geo_tags` 那兩行寫對了。
- 小白板：舊的 37 筆已經擦掉，22:41 重新寫進去的 `search:京都` 是 26 筆，裡面沒有東京的景點。
- 搜尋 API：京都 26（沒有淺草寺）、東京 11（淺草寺在這裡）、大阪 30，都是 `completed`，沒有派 worker。
- 第 2 段、第 3 段、插曲的小測驗：你自己對過答案了（2026-11-23）。

---

## 第 4 段：編輯頁變成路線圖

第 4 段的東西比原本估的多很多，拆成三小段。每一小段做完都看得到成果：

| 小段 | 做什麼 |
|---|---|
| **上** | 每日行程變成路線：車站圓圈、兩站之間的線用樣子代表交通方式、地圖換成路線色；分享頁一起改 |
| 中 | 編輯頁其他部分換成站牌樣式（標題、景點池、草稿提示、分享區、Google 搜尋框），加上「我的行程」頁和登入頁 |
| 下 | 自己做的時間選單（取代瀏覽器內建的），景點池加照片 |

---

## 第 4 段上：每日行程變成路線

### 開始前的測試結果（2026-11-23）

這次要測拖拉、改交通方式，會寫入資料，所以：

- 從你的資料庫另外複製了一份 `pretest14`，Redis 用 1 號。所有測試都寫在這一份，**你的資料一筆都沒動**。
- 測試站開在 3100。你的瀏覽器 key 只允許 3000，所以 scratch 的地圖是「開發模式」：深色、上面寫 For development purposes only。你自己的 3000 會是正常的地圖。

用「京都三日遊」測：

- **第 1 天的 4 站**：
  - 清水寺 → 伏見稻荷是大眾運輸：粗紅線。
  - 伏見稻荷 → 花見小路還沒選：灰色虛線。
  - 花見小路 → 銀閣寺是走路：紅色點點。
- **第 2 站改成開車**：線變成細紅線，旁邊顯示「約 21 分 6.1 公里」，上面出現「有變更還沒儲存」。
- **拖拉**：拖著的那一站有白底和陰影，浮在其他站上面；放開後順序改了，線跟著那一站一起走。
- **換到第 2 天**：車站圓圈、地圖圖釘都變成藍色。
- **分享頁**：用沒登入的視窗打開，路線跟編輯頁一樣，交通方式寫在線的旁邊。
- 手機寬度都不會左右捲。型別檢查、lint 都通過。

### 1. 學到的觀念

#### 一天就是一條路線

| 路線圖上的東西 | 代表什麼 |
|---|---|
| 圓圈 | 一站（一個景點），圈裡的數字是第幾站 |
| 兩個圓圈中間的線 | 從這一站到下一站 |
| 線的**顏色** | 哪一天：第 1 天紅、第 2 天藍……（第 1 段做的 `lineColor`） |
| 線的**樣子** | 怎麼去：大眾運輸粗實線、開車細實線、走路點點、還沒選灰色虛線 |

這就是第 9 課開頭說的「路線就是資料」：線不是裝飾，看一眼就知道這一段怎麼去。原專案是畫一樣的線，再在線上放 🚘👟🚌 的表情符號。

#### 用框線畫一條直線

CSS 沒有「畫線」的語法，但可以借用框線：一個寬度是 0 的東西，只留左邊的框線，看起來就是一條直線。

```
border-left: 6px solid #E5302F   → 6px 寬、實線、紅色
border-left: 4px dotted #E5302F  → 4px 寬、點點、紅色
```

一站的版面長這樣：

```
<li>（左右排）
├── RouteRail（左邊那一條）
│     ┌───┐
│     │ 1 │  ← 圓圈
│     └───┘
│       ┃    ← 線：flex-1 把剩下的高度佔滿
│       ┃
└── 內容（右邊）
      音羽山清水寺          ⠿ ✕
      11:00 – 12:00
      [大眾運輸] 約 20 分 4.0 公里
      （pb-8：下面留空間，線才有長度）
```

- `self-stretch`：讓左邊那一條跟右邊的內容一樣高。
- `flex-1`：線把圓圈下面剩下的高度全部佔滿，一路畫到這一站的底部。
- 下一站的圓圈緊接在下面，看起來就是一條連起來的線。所以 `<ol>` **不能有 `gap`**，有間距線就會斷掉。

#### 顏色是算出來的，用 `style`

第 1 段說過：Tailwind 只認得寫死的完整 class。路線色是 `lineColor(day)` 算出來的，所以要用 `style` 給：

```tsx
<span style={{ borderColor: color }} ... />            // 圓圈的顏色
<span style={{ borderLeft: legLine(mode, color) }} ... /> // 線的粗細、樣子、顏色
```

#### `Record`：每一種交通方式都要有

```ts
const LEG_LINES: Record<TravelMode, string> = {
  TRANSIT: "6px solid",
  DRIVE: "2px solid",
  WALK: "4px dotted",
};
```

`Record<TravelMode, string>` 的意思是：`TravelMode` 的**每一種**（`WALK`、`DRIVE`、`TRANSIT`）都要對到一個字串。

少寫一種，TypeScript 會馬上報錯。以後如果多了一種交通方式（例如腳踏車），忘了決定它的線長怎樣，存檔就會被提醒。

#### 一樣的東西，放在一個地方

本來 `LegInfo.tsx` 和分享頁各有一份 `MODE_LABELS`（走路、開車、大眾運輸），一模一樣。這次搬到 `lib/travelModes.ts`，兩邊都從這裡拿。

線怎麼畫也一樣：做成 `RouteRail` 元件，編輯頁和分享頁都用它，兩邊的路線保證長得一樣。

#### 地圖也用路線色

`TripMap` 的圖釘和連線，本來寫死藍色，改成 `lineColor(day)`。

`RouteLine` 的 `useEffect` 用到了 `color`，所以最後的陣列也要加上：`[map, path, color]`。規則是：**`useEffect` 裡用到的東西，都要寫進最後的陣列**，它才知道這些東西變了要重跑。

少寫的話，lint 會提醒你：`React Hook useEffect has a missing dependency: 'color'`。

### 2. 實作步驟

這一段**只改前端**。

#### 步驟 27：新增 `app/lib/travelModes.ts`

```ts
import type { TravelMode } from "@/app/lib/types";

// 交通方式的中文名字：編輯頁的選單、分享頁都用這一份
export const MODE_LABELS: Record<TravelMode, string> = {
  WALK: "走路",
  DRIVE: "開車",
  TRANSIT: "大眾運輸",
};

// 兩站之間的線怎麼畫：粗細和樣式就代表交通方式
// 大眾運輸是粗實線（像鐵路）、開車是細實線、走路是一點一點
const LEG_LINES: Record<TravelMode, string> = {
  TRANSIT: "6px solid",
  DRIVE: "2px solid",
  WALK: "4px dotted",
};

// 給 CSS 的 border-left 用，例如 "6px solid #E5302F"
// 還沒選交通方式：灰色虛線，表示「這一段還沒決定怎麼去」
export function legLine(mode: TravelMode | null, color: string) {
  return mode ? `${LEG_LINES[mode]} ${color}` : "2px dashed var(--color-ink-2)";
}
```

`var(--color-ink-2)`：第 1 段在 `@theme` 定義的「次要字」顏色。Tailwind 會把它變成一個 CSS 變數，這裡直接拿來用。

#### 步驟 28：新增 `app/components/RouteRail.tsx`

```tsx
import { legLine } from "@/app/lib/travelModes";
import type { TravelMode } from "@/app/lib/types";

type Props = {
  number: number; // 第幾站
  color: string; // 這一天的路線色
  mode: TravelMode | null; // 到下一站的交通方式
  hasNext: boolean; // 後面還有沒有站：最後一站不用畫往下的線
};

// 路線圖左邊那一條：車站的圓圈，加上往下一站的線
export default function RouteRail({ number, color, mode, hasNext }: Props) {
  return (
    // self-stretch：跟右邊的內容一樣高，線才能一路畫到下一站
    <div className="flex w-9 shrink-0 flex-col items-center self-stretch">
      <span
        style={{ borderColor: color }}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[5px] bg-board font-num text-base font-bold"
      >
        {number}
      </span>
      {hasNext && (
        // 寬度 0，只靠左邊框畫出一條直線；flex-1 把剩下的高度都佔滿
        <span style={{ borderLeft: legLine(mode, color) }} className="w-0 flex-1" />
      )}
    </div>
  );
}
```

- 這個元件沒有 `"use client"`：它不用 `useState`、不處理點擊，只負責畫出來。編輯頁、分享頁本身已經是 client 元件，放在裡面一樣能用。
- `border-[5px] bg-board`：白色的圓、粗的彩色外框，像捷運路線圖上的車站。

#### 步驟 29：`app/components/SortableStop.tsx` 整個換掉

```tsx
"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import LegInfo from "@/app/components/LegInfo";
import RouteRail from "@/app/components/RouteRail";
import type { ItineraryItem, TimeField, TravelMode } from "@/app/lib/types";

type Props = {
  item: ItineraryItem;
  index: number; // 在畫面上排第幾個（從 0 開始）。編號用它，不用 position（可能跳號）
  next: ItineraryItem | undefined; // 下一站；最後一站沒有
  color: string; // 這一天的路線色
  onTimeChange: (field: TimeField, value: string | null) => void;
  onModeChange: (mode: TravelMode | null) => void;
  onRemove: () => void;
  removeDisabled: boolean;
};

// 後端回 "09:00:00"，時間輸入框要的是 "09:00"
function toInputValue(time: string | null) {
  return time?.slice(0, 5) ?? "";
}

// 每日行程裡的一站：左邊是路線（車站＋往下一站的線），右邊是站名、時間、交通方式
export default function SortableStop({
  item,
  index,
  next,
  color,
  onTimeChange,
  onModeChange,
  onRemove,
  removeDisabled,
}: Props) {
  // 跟 dnd-kit 說「這一列可以拖」，名字用這一站的 id
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  return (
    <li
      ref={setNodeRef} // 被拖著走的是這個 <li>
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex gap-3 ${
        isDragging ? "relative z-10 rounded-md bg-board shadow-lg" : ""
      }`}
    >
      <RouteRail
        number={index + 1}
        color={color}
        mode={item.travel_mode}
        hasNext={next !== undefined}
      />

      {/* pb-8：留空間給往下一站的線，交通方式就放在這段線的旁邊 */}
      <div className={`min-w-0 flex-1 ${next ? "pb-8" : ""}`}>
        <div className="flex items-start gap-1">
          <p className="min-w-0 flex-1 pt-1 text-lg leading-snug font-black">
            {item.destination.place_name}
          </p>
          {/* 把手：只有按住這裡才能拖，時間框和 ✕ 才點得到 */}
          <button
            type="button"
            {...attributes}
            {...listeners}
            title="按住拖拉排序"
            className="cursor-grab touch-none px-1 text-xl text-ink-2 active:cursor-grabbing"
          >
            ⠿
          </button>
          <button
            type="button"
            onClick={onRemove}
            disabled={removeDisabled}
            title="刪掉這一站"
            className="px-1 text-ink-2 hover:text-[#E5302F] disabled:opacity-30 disabled:hover:text-ink-2"
          >
            ✕
          </button>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-1 font-num">
          <input
            type="time"
            value={toInputValue(item.arrival_time)}
            onChange={(e) => onTimeChange("arrival_time", e.target.value || null)}
            aria-label="抵達時間"
            className="rounded border border-rule bg-board px-1"
          />
          –
          <input
            type="time"
            value={toInputValue(item.departure_time)}
            onChange={(e) =>
              onTimeChange("departure_time", e.target.value || null)
            }
            aria-label="離開時間"
            className="rounded border border-rule bg-board px-1"
          />
        </div>

        {next && <LegInfo from={item} to={next} onModeChange={onModeChange} />}
      </div>
    </li>
  );
}
```

跟原本比，邏輯完全沒變（拖拉、改時間、刪除都一樣），只換了樣子：

- Props 多了 `color`：這一天的路線色，從編輯頁傳進來。
- 左邊的藍色數字圓圈，換成 `<RouteRail />`。
- 把手 `⠿` 從最左邊搬到右上角，跟 ✕ 放在一起。
- 拖著走的時候才加白底和陰影（`isDragging`）。平常沒有底色，路線才看得清楚。
- 時間框暫時還是瀏覽器內建的，第 4 段下會換成自己做的。

#### 步驟 30：`app/components/LegInfo.tsx` 改兩個地方

**① 最上面**：刪掉 `const MODE_LABELS` 那一整段（從 `const MODE_LABELS` 到 `};`，共 5 行，連同下面的空行），再在 `import { estimateLeg } ...` 下面多一行：

```tsx
import { MODE_LABELS } from "@/app/lib/travelModes";
```

**② 最後的 `return (...)`** 整段換掉（從 `return (` 到函式最後的 `);`）：

```tsx
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-2">
      <select
        value={mode ?? ""}
        onChange={(e) =>
          onModeChange((e.target.value || null) as TravelMode | null)
        }
        aria-label="到下一站的交通方式"
        className="rounded-full border border-rule bg-board px-2 py-0.5 font-bold text-ink"
      >
        <option value="">怎麼去下一站？</option>
        <option value="WALK">{MODE_LABELS.WALK}</option>
        <option value="DRIVE">{MODE_LABELS.DRIVE}</option>
        <option value="TRANSIT">{MODE_LABELS.TRANSIT}</option>
      </select>
      {ready && legQuery.isPending && <span>計算中…</span>}
      {legQuery.isError && (
        <span className="text-[#E5302F]">{legQuery.error.message}</span>
      )}
      {ready && legQuery.data && (
        <span className="font-num">
          約 {formatMinutes(legQuery.data.duration_minutes)}
          <span className="ml-2">
            {formatDistance(legQuery.data.distance_meters)}
          </span>
          {legQuery.data.estimated && "（直線估算）"}
        </span>
      )}
    </div>
  );
```

- 拿掉「↓ 到下一站」：線本身已經往下指了，選單的第一個選項也改成「怎麼去下一站？」。
- 「約 20 分・4.0 公里」的 `・` 拿掉，改成兩塊中間留一點空（`ml-2`）。這是第 9 課開頭說的「不用 `・` 串起來」。

#### 步驟 31：`app/components/TripMap.tsx` 改五個地方

**① import** 多一行（`import type { ItineraryItem } ...` 的上面）：

```tsx
import { lineColor } from "@/app/lib/lineColors";
```

**② `const path = ...` 那一行的下面**多一行：

```tsx
  const color = lineColor(day); // 圖釘和線都用這一天的路線色
```

**③ `<Pin ... />` 的兩個顏色**改成：

```tsx
            <Pin
              background={color}
              borderColor="#13294B"
              glyphColor="#ffffff"
              glyph={String(stop.number)}
            />
```

**④ `<RouteLine path={path} />`** 改成：

```tsx
        <RouteLine path={path} color={color} />
```

**⑤ `function RouteLine`** 那個函式，改三處（第一行、線的顏色、最後的陣列）：

```tsx
function RouteLine({ path, color }: { path: LatLng[]; color: string }) {
  const map = useMap(); // 外面那張地圖；還沒載入好的時候是 null

  useEffect(() => {
    if (!map || path.length < 2) return;
    const line = new google.maps.Polyline({
      map,
      path,
      strokeColor: color,
      strokeOpacity: 0.9,
      strokeWeight: 5,
    });
    return () => line.setMap(null); // 下次重畫之前、或離開頁面時，先把舊的線擦掉
  }, [map, path, color]);

  return null; // 線畫在地圖上，這個元件本身不用畫任何 HTML
}
```

#### 步驟 32：編輯頁 `app/trips/[tripId]/page.tsx` 改三個地方

**① import** 多一行（`} from "@/app/lib/api";` 的下面）：

```tsx
import { lineColor } from "@/app/lib/lineColors";
```

**② `<ol className="flex flex-col gap-2">`** 改成（拿掉 `gap`，線才不會斷）：

```tsx
              <ol>
```

**③ `<SortableStop ...>`** 在 `next={dayItems[index + 1]}` 下面多一行：

```tsx
                    color={lineColor(activeDay)}
```

#### 步驟 33：分享頁 `app/share/[token]/page.tsx` 整個換掉

```tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";

import DayTabs from "@/app/components/DayTabs";
import RouteRail from "@/app/components/RouteRail";
import TripMap from "@/app/components/TripMap";
import { getSharedTrip } from "@/app/lib/api";
import { lineColor } from "@/app/lib/lineColors";
import { MODE_LABELS } from "@/app/lib/travelModes";

// "09:00:00" → "09:00"
function hhmm(time: string | null) {
  return time?.slice(0, 5) ?? "";
}

// 分享頁：拿到連結的人都能看，但只能看，不能改
export default function SharePage() {
  // 網址 /share/xxxx 裡的「xxxx」。資料夾叫 [token]，所以這裡就叫 token
  const { token } = useParams<{ token: string }>();
  const [activeDay, setActiveDay] = useState(1);

  const shareQuery = useQuery({
    queryKey: ["share", token],
    queryFn: () => getSharedTrip(token),
    retry: false, // 連結錯了、或已經停止分享（404），就直接顯示
  });

  if (shareQuery.isError) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p className="rounded-md border-l-4 border-[#E5302F] bg-board p-3">
          {shareQuery.error.message}
        </p>
      </main>
    );
  }

  const trip = shareQuery.data;
  if (!trip) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 text-ink-2 sm:px-6">
        載入中…
      </main>
    );
  }

  const dayItems = trip.items.filter((item) => item.day_index === activeDay);
  const color = lineColor(activeDay); // 這一天的路線色

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* 像車站的電子看板：深藍底白字 */}
      <p className="mb-4 rounded-md bg-ink px-4 py-2 text-sm text-white">
        別人分享給你的行程：只能看，不能改
      </p>
      <h1 className="text-3xl font-black sm:text-4xl">{trip.title}</h1>
      {/* 天數、出發日分成兩塊，用間距隔開，不用「・」串在一起 */}
      <p className="mt-2 flex flex-wrap gap-x-4 text-ink-2">
        <span>
          <span className="mr-1 font-num font-bold text-ink">{trip.days}</span>
          天
        </span>
        {trip.start_date && (
          <span>
            <span className="mr-1 font-num font-bold text-ink">
              {trip.start_date}
            </span>
            出發
          </span>
        )}
      </p>

      <div className="mt-6 mb-4">
        <DayTabs
          days={trip.days}
          startDate={trip.start_date}
          activeDay={activeDay}
          onChange={setActiveDay}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-md border border-rule bg-board p-5">
          {dayItems.length === 0 && (
            <p className="text-ink-2">這一天還沒有排景點</p>
          )}
          <ol>
            {dayItems.map((item, index) => {
              const hasNext = index < dayItems.length - 1; // 後面還有站嗎
              return (
                <li key={item.id} className="flex gap-3">
                  <RouteRail
                    number={index + 1}
                    color={color}
                    mode={item.travel_mode}
                    hasNext={hasNext}
                  />
                  <div className={`min-w-0 flex-1 ${hasNext ? "pb-8" : ""}`}>
                    <p className="pt-1 text-lg leading-snug font-black">
                      {item.destination.place_name}
                    </p>
                    {(item.arrival_time || item.departure_time) && (
                      <p className="mt-1 font-num text-ink-2">
                        {hhmm(item.arrival_time)} – {hhmm(item.departure_time)}
                      </p>
                    )}
                    {/* 有選交通方式、而且不是最後一站，才寫出來 */}
                    {item.travel_mode && hasNext && (
                      <p className="mt-3 text-sm font-bold text-ink-2">
                        {MODE_LABELS[item.travel_mode]}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
        <TripMap day={activeDay} items={dayItems} />
      </div>
    </main>
  );
}
```

- 跟編輯頁用同一個 `RouteRail`，路線長得一模一樣；只是沒有拖拉、沒有選單。
- `MODE_LABELS` 改成從 `lib/travelModes.ts` 拿，原本檔案裡自己那一份刪掉了。
- 「別人分享給你的行程」改成最上面一條深藍色的看板，跟首頁「AI 正在找」的提示一樣。
- `{dayItems.map((item, index) => { ... return (...); })}`：這次 `map` 裡面用大括號，因為要先算出 `hasNext`，再 `return` 畫面。之前都是直接 `=> (...)`，不用先算東西。

#### 步驟 34：測試

確認前後端都在跑，打開 http://localhost:3000/trips ，點進一個有排景點的行程（例如京都三日遊）。

**① 路線**

1. 每一站左邊是彩色外框的圓圈，裡面是第幾站。
2. 兩站之間有線。照你選的交通方式：大眾運輸粗線、開車細線、走路點點、還沒選灰色虛線。
3. 把某一段改成別的交通方式 → 線馬上變樣子，上面出現「有變更還沒儲存」。按「取消」就變回來。

**② 拖拉**

1. 按住右上角的 `⠿` 往下拖 → 那一站有白底和陰影，浮在其他站上面。
2. 放開 → 順序改了，編號重新排。按「取消」變回原本的順序。

**③ 換天**

1. 點「第 2 天」→ 圓圈和線變成藍色，地圖的圖釘和連線也變藍。
2. 點回「第 1 天」→ 變回紅色。（有草稿的話會先問你要不要放棄。）

**④ 分享頁**

1. 如果還沒分享：在編輯頁按「產生分享連結」。
2. 按「打開看看」→ 分享頁也是一樣的路線，交通方式寫在線的旁邊。

**⑤ 手機寬度**

`Cmd + Option + I` → `Cmd + Shift + M` 選一支手機 → 編輯頁和分享頁都不能左右捲。

### 3. 這一段結束後的資料夾

```
frontend/app/
├── components/
│   ├── LegInfo.tsx        ← 改：MODE_LABELS 改從 travelModes 拿、新樣式
│   ├── RouteRail.tsx      ← 新增：車站圓圈 ＋ 往下一站的線
│   ├── SortableStop.tsx   ← 改：用 RouteRail、把手搬到右上角
│   └── TripMap.tsx        ← 改：圖釘和線用這一天的路線色
├── lib/
│   └── travelModes.ts     ← 新增：交通方式的名字、線怎麼畫
├── share/[token]/page.tsx ← 改：用 RouteRail、新樣式
└── trips/[tripId]/page.tsx ← 改：<ol> 拿掉 gap、傳 color 給每一站
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 兩站之間 | 一條一樣的線，線上放 🚘👟🚌 表情符號 | 線本身的粗細和樣子就是交通方式 |
| 每一站 | 左邊一張照片縮圖 | 彩色外框的圓圈，裡面是第幾站（照片第 4 段下放在景點池） |
| 地圖的圖釘 | 每一天一個顏色 | 一樣，用 `lineColor` 的路線色；連線也換成同一個顏色 |
| 分享頁的行程 | — | 跟編輯頁用同一個 `RouteRail` |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 線一段一段斷開，圓圈之間有空白 | `<ol>` 還留著 `gap-2` | 步驟 32 ②：改成 `<ol>` |
| 圓圈下面完全沒有線 | `RouteRail` 外層少了 `self-stretch`，或線的 `<span>` 少了 `flex-1`，高度是 0 | 對照步驟 28 |
| 最後一站下面多一截線 | `hasNext` 傳錯，例如寫成 `next === undefined` | 是 `next !== undefined` |
| 型別錯誤 `Property 'color' is missing` | `SortableStop` 多了 `color`，編輯頁沒傳 | 步驟 32 ③ |
| `Cannot find name 'MODE_LABELS'` | `LegInfo.tsx` 刪了舊的那段，但沒加 import | 步驟 30 ① |
| `Import declaration conflicts with local declaration of 'MODE_LABELS'` | 加了 import，但舊的 `const MODE_LABELS` 沒刪 | 步驟 30 ①：刪掉舊的那段 |
| 地圖的圖釘還是藍色 | `<Pin>` 的 `background` 沒改成 `{color}` | 步驟 31 ③ |

### 📌 這一段的 3 個重點

1. **路線就是資料**：圓圈是一站、線的顏色是哪一天、線的樣子是怎麼去。
2. **用框線畫線**：寬度 0 的東西只留左框線，`flex-1` 佔滿高度；`<ol>` 不能有 `gap`，線才連得起來。
3. **一樣的東西放一個地方**：`MODE_LABELS`、線怎麼畫放在 `travelModes.ts`，路線做成 `RouteRail`，編輯頁和分享頁共用。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼 `<ol>` 要拿掉 `gap-2`？
2. 線的顏色為什麼用 `style={{ borderLeft: ... }}`，不寫成 `className={`border-[${color}]`}`？
3. `LEG_LINES` 宣告成 `Record<TravelMode, string>`。如果少寫了 `WALK` 那一行，會發生什麼事？
4. `RouteLine` 的 `useEffect` 最後的陣列，為什麼要多加 `color`？

<details>
<summary>點開看解答</summary>

1. 每一站的線只畫到那一站自己的底部，下一站的圓圈接著畫。`<ol>` 有 `gap` 的話，兩站之間多了 8px 的空白，線在那裡就斷了，看起來是一截一截的。
2. Tailwind 是在建置的時候掃程式碼，看到完整的 class 名字才產生樣式。`border-[${color}]` 是執行時才拼出來的，Tailwind 掃不到，就不會產生，線沒有顏色。`style` 是直接交給瀏覽器，算出來的值也可以用。
3. TypeScript 會報錯，說少了 `WALK`。`Record<TravelMode, string>` 規定每一種交通方式都要有。如果沒有這個規定，選了「走路」時 `LEG_LINES["WALK"]` 會是 `undefined`，線就變成 `undefined #E5302F`，瀏覽器看不懂，那一段線就不見了。
4. `useEffect` 只在陣列裡的東西變了才重跑。沒加 `color` 的話，如果只有顏色變、其他都沒變，地圖上的線就不會重畫，還是舊的顏色。

   我們現在剛好看不出差別：`path` 每次畫面更新都是新算出來的陣列，`useEffect` 每次都會重跑。但這是碰巧，不能靠它。lint 也會提醒：`React Hook useEffect has a missing dependency: 'color'`。

   規則是：`useEffect` 裡面用到的東西，都要寫進陣列。

</details>

#### 你的實作紀錄（2026-11-24）

- 7 個檔都正確：`travelModes.ts`、`LegInfo.tsx`、分享頁跟教材一模一樣；`RouteRail.tsx`、`SortableStop.tsx` 只差編輯器自動換行；編輯頁多一個空行。型別檢查、lint 都通過。
- 你的資料庫裡沒有分享中的行程，沒辦法不登入就看你的 3000，所以把你的 7 個檔複製到 scratch，接上測試用的 `pretest14` 開起來看：
  - 第 1 天：大眾運輸粗紅線、還沒選灰色虛線、走路紅點點；第 2 站改成開車 → 細紅線，「有變更還沒儲存」出現。
  - 拖拉：把清水寺拖到最後，順序改成伏見稻荷、花見小路、銀閣寺、清水寺。
  - 第 2 天：車站圓圈是藍色。
  - 分享頁（沒登入的視窗）：深藍看板、路線、交通方式都正確。
  - 手機寬度不會左右捲，沒有錯誤。

---

## 第 4 段中：其他地方換成站牌樣式

4 上把每日行程變成了路線。這一段把剩下還是藍色按鈕、灰色陰影卡片的地方都換掉：

- 編輯頁：標題、分享區、景點池、草稿提示。
- 「我的行程」頁。
- 登入頁。

做完以後，整個網站就只剩時間選單和景點池照片還沒做（第 4 段下）。

### 開始前的測試結果（2026-11-24）

一樣在 scratch 用 `pretest14` 測，不會動到你的資料：

- **編輯頁**：
  - 景點池一列一個景點，中間用細線隔開。已經排的景點右邊是那一天的路線標誌，例如紅色的 1、藍色的 2。
  - 改了交通方式之後，深藍色的草稿看板出現。這時「排到第 1 天」按鈕會變淡、按不下去。
  - 在 Google 搜尋框打「金閣」，出現 5 個建議。
- **「我的行程」**：
  - 沒登入：上方有一個深藍左框的提醒。
  - 有登入：行程卡片寫著「3 天　2026-12-20 出發」。
- **登入頁**：白色站牌上放表單，按鈕是深藍色。
- **手機寬度**：三頁都不會左右捲，主控台沒有錯誤。
- **測試時抓到的問題**：手機上分享區的網址框被擠到只剩「http://loca」。
  - 改法：網址框加一個最小寬度 `min-w-48`，空間不夠時，後面的按鈕會自己換到下一行。

### 1. 學到的觀念

#### 用到第三次，就抽出來

這一段做了兩個很小的元件：

| 元件 | 長什麼樣子 | 用在哪 |
|---|---|---|
| `DayBadge` | 彩色圓圈裡寫第幾天（路線標誌） | 每一天的分頁、景點池「排在第幾天」 |
| `TripMeta` | 「3 天　2026-12-20 出發」 | 編輯頁、分享頁、「我的行程」 |

`TripMeta` 那一段，4 上已經在分享頁寫過一次。這次編輯頁和「我的行程」也要用，一共三個地方。三個地方各寫一份的話，之後想改樣子要改三次，漏一個就長得不一樣。

一個常用的判斷方法：**同樣的東西寫到第三次，就抽成一個元件**。只用一次的不用急著抽，抽太早反而要跳來跳去看程式。

#### Tailwind 的 `@utility`：一串 class 取一個名字

表單的輸入框，在「我的行程」、登入頁、景點池搜尋框一共有 7 個，每個都要寫：

```
rounded-md border-2 border-rule bg-board px-3 py-2
```

在 `globals.css` 用 `@utility` 幫這一串取一個名字：

```css
@utility field {
  @apply rounded-md border-2 border-rule bg-board px-3 py-2;
}
```

之後寫 `className="field"` 就有這一整串的效果，還可以再加別的 class，例如 `className="field w-full text-sm"`。

- `@utility 名字 { ... }`：做一個自己的 class。
- `@apply ...`：裡面直接寫平常用的 Tailwind class。

**什麼時候用 `@utility`，什麼時候做元件？** 只是一串樣式（輸入框長什麼樣子）用 `@utility`；有內容、有邏輯（例如 `TripMeta` 要判斷有沒有出發日）就做元件。

#### 同一種意思，用同一種樣子

到這一段，整個網站的樣子已經有固定的規則：

| 意思 | 樣子 | 例子 |
|---|---|---|
| 網站在跟你說事情（處理中、有東西還沒存） | 深藍底白字的「電子看板」 | 首頁「AI 正在找」、編輯頁「有變更還沒儲存」、分享頁「只能看」 |
| 出錯了 | 白底、左邊紅色粗線 | 搜尋失敗、找不到行程 |
| 提醒 | 白底、左邊深藍粗線 | 「我的行程」的「你還沒登入」 |
| 主要的按鈕 | 深藍底白字 | 搜尋、建立行程、登入 |
| 次要的按鈕 | 深藍外框的膠囊 | 加入＋、排到第 1 天、產生分享連結 |
| 哪一天 | 路線色 | 分頁、路線、景點池的路線標誌、地圖 |

「你還沒登入」的提醒，原本是橘色底。但橘色是第 4 天的路線色，第 9 課開頭說過**路線色只用在「哪一天」**，所以改成深藍左框。

#### 景點池像站名表

景點池原本是一張張有框的小卡片，現在改成一列一個，中間用細線隔開，像車站裡的站名表：

```tsx
<li className="... border-b border-rule py-3 last:border-b-0">
```

`last:border-b-0`：`last:` 是「最後一個」的意思，最後一列就不畫底線，跟 `hover:`、`sm:` 一樣是 Tailwind 的條件。

#### 空間不夠就換行，不一定要寫 `sm:`

分享區的網址框：

```tsx
className="min-w-48 flex-1 ..."
```

- `flex-1`：空間夠的時候，把剩下的寬度都佔滿。
- `min-w-48`：最少也要 12rem（192px）寬。
- 外層有 `flex-wrap`，所以一行放不下的時候，後面的按鈕會換到下一行，網址框不會被擠扁。

不用寫「手機的時候怎樣、電腦的時候怎樣」，排版會自己決定。

### 2. 實作步驟

這一段**只改前端**，共 10 個檔：2 個新檔、8 個修改。大部分只是換 `className`，程式的邏輯都沒變。

#### 步驟 35：`app/globals.css` 最下面加上

```css
/* 表單的輸入框：「我的行程」、登入頁、景點池的搜尋框都長這樣。
   取一個名字，寫 className="field" 就好，不用每次都抄一長串 */
@utility field {
  @apply rounded-md border-2 border-rule bg-board px-3 py-2;
}
```

#### 步驟 36：新增 `app/components/DayBadge.tsx`

```tsx
import { lineColor } from "@/app/lib/lineColors";

// 路線標誌：第幾天就是第幾號線，圓圈填這一天的路線色
// 每一天的分頁、景點池「排在第幾天」都用這個
export default function DayBadge({ day }: { day: number }) {
  return (
    <span
      // 顏色是算出來的，Tailwind 的 class 要寫死的字串才有用，所以用 style
      style={{ backgroundColor: lineColor(day) }}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-num text-base font-bold text-white"
    >
      {day}
    </span>
  );
}
```

`{ day }: { day: number }`：只有一個 prop，型別直接寫在參數後面，不另外寫 `type Props`。

#### 步驟 37：`app/components/DayTabs.tsx` 改兩個地方

**① import** 多一行（`import { dayDate } ...` 的上面）：

```tsx
import DayBadge from "@/app/components/DayBadge";
```

**② 按鈕裡面的圓圈**：把這一段

```tsx
            <span
              style={{ backgroundColor: lineColor(day) }}
              className="flex h-7 w-7 items-center justify-center rounded-full font-num text-base font-bold text-white"
            >
              {day}
            </span>
```

換成一行：

```tsx
            <DayBadge day={day} />
```

`import { lineColor } ...` **不要刪**：按鈕的外框（`borderColor`）還在用。

#### 步驟 38：新增 `app/components/TripMeta.tsx`

```tsx
type Props = {
  days: number;
  startDate: string | null;
};

// 行程的天數和出發日，例如「3 天　2026-12-20 出發」
// 分成兩塊、用間距隔開，不用「・」串在一起。編輯頁、分享頁、我的行程都用這個
export default function TripMeta({ days, startDate }: Props) {
  return (
    <p className="flex flex-wrap gap-x-4 text-ink-2">
      <span>
        <span className="mr-1 font-num font-bold text-ink">{days}</span>天
      </span>
      {startDate && (
        <span>
          <span className="mr-1 font-num font-bold text-ink">{startDate}</span>
          出發
        </span>
      )}
    </p>
  );
}
```

這個元件外面沒有留空白（沒有 `mt-2`）。要離上面多遠，由用它的地方決定，所以三個地方都是包一層 `<div className="mt-...">`。

#### 步驟 39：分享頁 `app/share/[token]/page.tsx` 改兩個地方

**① import** 多一行（`import TripMap ...` 的下面）：

```tsx
import TripMeta from "@/app/components/TripMeta";
```

**② 標題下面**，從 `{/* 天數、出發日分成兩塊……*/}` 這行註解，到下面的 `</p>` 為止，換成：

```tsx
      <div className="mt-2">
        <TripMeta days={trip.days} startDate={trip.start_date} />
      </div>
```

#### 步驟 40：`app/components/ShareBox.tsx` 整個換掉

```tsx
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { shareTrip, stopSharing } from "@/app/lib/api";
import type { Trip } from "@/app/lib/types";

// 編輯頁上面的分享區：產生連結、複製、停止分享
export default function ShareBox({ trip }: { trip: Trip }) {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);

  // 分享的狀態改了：讓這個行程作廢重抓，trip.share_token 才會是新的
  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["trip", trip.id] });
  }
  const share = useMutation({
    mutationFn: () => shareTrip(trip.id),
    onSuccess: refresh,
  });
  const stop = useMutation({
    mutationFn: () => stopSharing(trip.id),
    onSuccess: refresh,
  });

  if (!trip.share_token) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          onClick={() => share.mutate()}
          disabled={share.isPending}
          className="rounded-full border-2 border-ink px-4 py-1 font-bold hover:bg-ink hover:text-white disabled:opacity-50"
        >
          {share.isPending ? "產生中…" : "產生分享連結"}
        </button>
        {share.isError && (
          <span className="text-[#E5302F]">{share.error.message}</span>
        )}
      </div>
    );
  }

  // 行程資料是瀏覽器自己去拿的，這個元件只會在瀏覽器裡畫，所以可以用 window
  const url = `${window.location.origin}/share/${trip.share_token}`;

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000); // 2 秒後變回「複製」
  }

  function handleStop() {
    if (confirm("停止分享之後，傳出去的連結就打不開了。確定嗎？")) {
      stop.mutate();
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-rule bg-board p-3 text-sm">
      <span className="font-bold">分享中</span>
      <input
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
        aria-label="分享連結"
        className="min-w-48 flex-1 rounded-md border border-rule bg-platform px-2 py-1 font-num text-ink-2"
      />
      <button
        type="button"
        onClick={copy}
        className="rounded-full bg-ink px-3 py-1 font-bold text-white hover:bg-ink/85"
      >
        {copied ? "已複製 ✓" : "複製"}
      </button>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="font-bold hover:underline"
      >
        打開看看
      </a>
      <button
        type="button"
        onClick={handleStop}
        disabled={stop.isPending}
        className="px-2 text-ink-2 hover:text-[#E5302F] disabled:opacity-50"
      >
        停止分享
      </button>
    </div>
  );
}
```

跟原本比，只有 `className` 換了（綠色 → 站牌樣式），「分享中：」的冒號拿掉。邏輯一行都沒動。這個檔案大部分都是 `className`，所以整個換掉比一處一處改不容易漏。

#### 步驟 41：`app/components/GooglePlaceSearch.tsx` 的 `return (...)` 整段換掉

從 `return (` 到函式最後的 `);`：

```tsx
  return (
    <div className="mb-4">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="用 Google 找景點，例如：金閣寺"
        aria-label="用 Google 找景點"
        className="field w-full text-sm"
      />
      {addPlace.isError && (
        <p className="mt-1 text-sm text-[#E5302F]">{addPlace.error.message}</p>
      )}
      {suggestQuery.isError && (
        <p className="mt-1 text-sm text-[#E5302F]">
          {suggestQuery.error.message}
        </p>
      )}
      {keyword.length >= 2 && (
        <ul className="mt-2 flex flex-col rounded-md border border-rule p-1">
          {suggestQuery.isPending && (
            <li className="px-3 py-2 text-sm text-ink-2">搜尋中…</li>
          )}
          {suggestQuery.data?.length === 0 && (
            <li className="px-3 py-2 text-sm text-ink-2">找不到符合的地點</li>
          )}
          {suggestQuery.data?.map((s) => (
            <li key={s.google_place_id}>
              <button
                type="button"
                onClick={() => addPlace.mutate(s.google_place_id)}
                disabled={inPool.has(s.google_place_id) || addPlace.isPending}
                className="w-full rounded-md px-3 py-2 text-left hover:bg-platform disabled:cursor-default disabled:hover:bg-transparent"
              >
                <span className="block text-sm font-bold">{s.name}</span>
                <span className="block text-xs text-ink-2">
                  {inPool.has(s.google_place_id) ? "✓ 已在景點池" : s.detail}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
```

- 輸入框用 `field`（步驟 35），再加上 `w-full text-sm`。
- 多了 `aria-label`：這個輸入框沒有 `<label>`，用螢幕閱讀器的人只聽得到「編輯文字」，不知道要打什麼。

#### 步驟 42：編輯頁 `app/trips/[tripId]/page.tsx` 改四個地方

**① import** 多兩行：

`import DayTabs ...` 的上面：

```tsx
import DayBadge from "@/app/components/DayBadge";
```

`import TripMap ...` 的下面：

```tsx
import TripMeta from "@/app/components/TripMeta";
```

**② 找不到行程的畫面**：`if (tripQuery.isError) {` 裡面的 `return (...)` 換成：

```tsx
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p className="mb-4 rounded-md border-l-4 border-[#E5302F] bg-board p-3">
          {tripQuery.error.message}
        </p>
        <Link href="/trips" className="font-bold hover:underline">
          ← 回我的行程
        </Link>
      </main>
    );
```

**③ 載入中的畫面**：`if (!trip) {` 裡面那一行 `return <main ...>載入中…</main>;` 換成：

```tsx
    return (
      <main className="mx-auto max-w-5xl px-4 py-8 text-ink-2 sm:px-6">
        載入中…
      </main>
    );
```

**④ 最後的 `return (...)`** 整段換掉（從 `return (` 到函式最後的 `);`）：

```tsx
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-black sm:text-4xl">{trip.title}</h1>
      <div className="mt-2">
        <TripMeta days={trip.days} startDate={trip.start_date} />
      </div>

      <div className="mt-4 mb-6">
        <ShareBox trip={trip} />
      </div>

      {error && (
        <p className="mb-4 rounded-md border-l-4 border-[#E5302F] bg-board p-3">
          {error.message}
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
        {/* 左邊：景點池 */}
        <section className="rounded-md border border-rule bg-board p-5">
          <h2 className="mb-3 text-xl font-black">景點池</h2>
          <GooglePlaceSearch tripId={tripId} />
          {placesQuery.isError && (
            <p className="text-sm text-[#E5302F]">
              {placesQuery.error.message}
            </p>
          )}
          {placesQuery.data?.length === 0 && (
            <p className="text-sm text-ink-2">
              還沒有景點，到
              <Link href="/" className="font-bold text-ink hover:underline">
                搜尋頁
              </Link>
              加入吧
            </p>
          )}
          {/* 一列一個景點，中間用細線隔開，像站名表 */}
          <ul>
            {placesQuery.data?.map((place) => {
              const day = scheduledDay.get(place.id); // 排在第幾天；還沒排是 undefined
              return (
                <li
                  key={place.id}
                  className="flex items-center gap-2 border-b border-rule py-3 last:border-b-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug font-bold">{place.place_name}</p>
                    <p className="text-xs text-ink-2">{place.city_name}</p>
                  </div>
                  {day ? (
                    // 已經排了：顯示那一天的路線標誌
                    <span title={`排在第 ${day} 天`}>
                      <DayBadge day={day} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addItem.mutate(place.id)}
                      disabled={dirty || addItem.isPending}
                      className="shrink-0 rounded-full border-2 border-ink px-3 py-0.5 text-xs font-bold hover:bg-ink hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
                    >
                      排到第 {activeDay} 天
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemovePlace(place.id, place.place_name)}
                    disabled={dirty}
                    title="從景點池移除"
                    className="px-1 text-ink-2 hover:text-[#E5302F] disabled:opacity-30 disabled:hover:text-ink-2"
                  >
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 右邊：每日行程 */}
        <section className="rounded-md border border-rule bg-board p-5">
          <div className="mb-5">
            <DayTabs
              days={trip.days}
              startDate={trip.start_date}
              activeDay={activeDay}
              onChange={changeDay}
            />
          </div>

          {/* 有草稿才出現：像車站的電子看板，深藍底白字 */}
          {dirty && (
            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-md bg-ink p-3 text-sm text-white">
              <div className="flex-1">
                <p className="font-bold">第 {activeDay} 天有變更還沒儲存</p>
                <p className="text-xs text-white/70">
                  儲存或取消之後，才能新增、刪除景點
                </p>
              </div>
              <button
                type="button"
                onClick={discardDraft}
                disabled={saveDay.isPending}
                className="rounded-full border border-white/60 px-3 py-1 font-bold hover:bg-white hover:text-ink disabled:opacity-50"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => saveDay.mutate(dayItems)}
                disabled={saveDay.isPending}
                className="rounded-full bg-white px-4 py-1 font-bold text-ink hover:bg-white/85 disabled:opacity-50"
              >
                {saveDay.isPending ? "儲存中…" : "儲存"}
              </button>
            </div>
          )}

          {itineraryQuery.isPending && (
            <p className="text-sm text-ink-2">載入中…</p>
          )}
          {itineraryQuery.isError && (
            <p className="text-sm text-[#E5302F]">
              {itineraryQuery.error.message}
            </p>
          )}
          {itineraryQuery.isSuccess && dayItems.length === 0 && (
            <p className="text-sm text-ink-2">
              這一天還沒有排景點，從左邊的景點池排進來吧
            </p>
          )}
          {/* DndContext：拖拉的範圍，放開時呼叫 handleDragEnd
              SortableContext：這一串可以排序，順序就是 items 裡 id 的順序 */}
          <DndContext
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={dayItems.map((item) => item.id)}
              strategy={verticalListSortingStrategy}
            >
              <ol>
                {dayItems.map((item, index) => (
                  <SortableStop
                    key={item.id}
                    item={item}
                    index={index}
                    next={dayItems[index + 1]}
                    color={lineColor(activeDay)}
                    onTimeChange={(field, value) =>
                      changeTime(item.id, field, value)
                    }
                    onModeChange={(mode) => changeMode(item.id, mode)}
                    onRemove={() => removeItem.mutate(item.id)}
                    removeDisabled={dirty}
                  />
                ))}
              </ol>
            </SortableContext>
          </DndContext>

          {/* 地圖跟清單用同一份 dayItems：拖拉、換天，地圖都會跟著變 */}
          <div className="mt-4">
            <TripMap day={activeDay} items={dayItems} />
          </div>
        </section>
      </div>
    </main>
  );
```

改了哪些：

- 標題下面的「3 天・2026-12-20 出發」換成 `<TripMeta />`。
- 兩個 `<section>` 從「白底、陰影、大圓角」換成站牌：白底、細框線。
- 景點池：
  - 一列一個，中間用細線隔開。
  - 已經排的景點，原本是灰色的「第 1 天」小標籤，換成 `<DayBadge />` 路線標誌；滑鼠移上去會出現「排在第 1 天」（`title`）。
  - `scheduledDay.get(place.id)` 先存成 `day`，所以 `map` 裡面改用大括號，跟 4 上分享頁的寫法一樣。
- 草稿提示從黃色換成深藍色的電子看板。
- 下面的 `<DndContext>` 到地圖都沒有變，只是一起貼上比較不會漏。

#### 步驟 43：「我的行程」`app/trips/page.tsx` 改兩個地方

**① import** 多一行（`import { addAnonTrip, ...` 的上面）：

```tsx
import TripMeta from "@/app/components/TripMeta";
```

**② 最後的 `return (...)`** 整段換掉：

```tsx
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-black sm:text-4xl">我的行程</h1>

      {/* me === null：確定沒登入（還在問的時候是 undefined，不顯示） */}
      {me === null && (
        <p className="mt-4 rounded-md border-l-4 border-ink bg-board p-3 text-sm">
          你還沒
          <Link href="/login" className="font-bold underline">
            登入
          </Link>
          ：行程的鑰匙只存在這台電腦的瀏覽器裡，換電腦或清除瀏覽器資料就打不開了。登入之後，會自動存到你的帳號。
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-6 mb-8 flex flex-wrap items-end gap-3 rounded-md border border-rule bg-board p-5"
      >
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm font-bold">
          行程名稱
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="例如：京都三日遊"
            className="field font-normal"
          />
        </label>
        <label className="flex w-24 flex-col gap-1 text-sm font-bold">
          天數
          <input
            type="number"
            min={1}
            max={60}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="field font-num font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          出發日（可以不填）
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="field font-num font-normal"
          />
        </label>
        <button
          type="submit"
          disabled={create.isPending}
          className="rounded-md bg-ink px-6 py-2.5 font-bold text-white hover:bg-ink/85 disabled:opacity-50"
        >
          {create.isPending ? "建立中…" : "建立行程"}
        </button>
        {create.isError && (
          <p className="w-full text-sm text-[#E5302F]">
            建立失敗：{create.error.message}
          </p>
        )}
      </form>

      {isPending && <p className="text-ink-2">載入中…</p>}
      {isError && (
        <p className="rounded-md border-l-4 border-[#E5302F] bg-board p-3">
          讀取行程失敗：請確認後端（uvicorn）有在跑
        </p>
      )}
      {trips?.length === 0 && (
        <p className="text-ink-2">還沒有行程，先建立一個吧！</p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {trips?.map((trip) => (
          <li
            key={trip.id}
            className="flex items-center justify-between gap-3 rounded-md border border-rule bg-board p-5"
          >
            <Link href={`/trips/${trip.id}`} className="group min-w-0 flex-1">
              <h2 className="text-xl font-black group-hover:underline">
                {trip.title}
              </h2>
              <div className="mt-1 text-sm">
                <TripMeta days={trip.days} startDate={trip.start_date} />
              </div>
            </Link>
            <button
              type="button"
              onClick={() => handleDelete(trip.id, trip.title)}
              className="px-2 text-sm text-ink-2 hover:text-[#E5302F]"
            >
              刪除
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
```

- `<label>` 加 `font-bold`（標籤的字變粗），所以裡面的 `<input>` 要加 `font-normal`，不然打進去的字也會跟著變粗。
- `group` / `group-hover:underline`：第 2 段首頁的車站用過。滑鼠移到整張卡片的連結上，標題就加底線。
- `<div className="mt-1 text-sm">` 包住 `TripMeta`：卡片裡的字小一點，`text-sm` 會傳給裡面。

#### 步驟 44：登入頁 `app/login/page.tsx` 的 `return (...)` 整段換掉

```tsx
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-3xl font-black">{isLogin ? "登入" : "註冊"}</h1>

      <form
        onSubmit={handleSubmit}
        className="mt-6 flex flex-col gap-4 rounded-md border border-rule bg-board p-6"
      >
        {!isLogin && (
          <label className="flex flex-col gap-1 text-sm font-bold">
            名字
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={30}
              className="field font-normal"
            />
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm font-bold">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="field font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          {isLogin ? "密碼" : "密碼（至少 8 個字）"}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={isLogin ? undefined : 8}
            maxLength={128}
            autoComplete={isLogin ? "current-password" : "new-password"}
            className="field font-normal"
          />
        </label>

        {submit.isError && (
          <p className="text-sm text-[#E5302F]">{submit.error.message}</p>
        )}

        <button
          type="submit"
          disabled={submit.isPending}
          className="rounded-md bg-ink px-6 py-2.5 font-bold text-white hover:bg-ink/85 disabled:opacity-50"
        >
          {submit.isPending ? "處理中…" : isLogin ? "登入" : "註冊"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-ink-2">
        {isLogin ? "還沒有帳號？" : "已經有帳號了？"}
        <button
          type="button"
          onClick={switchMode}
          className="font-bold text-ink underline"
        >
          {isLogin ? "註冊" : "登入"}
        </button>
      </p>
    </main>
  );
```

#### 步驟 45：測試

確認前後端都在跑。

**① 編輯頁**（http://localhost:3000/trips → 點一個行程）

1. 標題下面是「3 天　2026-12-20 出發」，中間沒有 `・`。
2. 景點池：一列一個，中間有細線。已經排的景點右邊是路線標誌（第 1 天紅色的 1、第 2 天藍色的 2），滑鼠移上去出現「排在第 N 天」。
3. 改一段交通方式 → 深藍色的「有變更還沒儲存」看板出現，景點池的「排到第 N 天」變淡、按不下去。按「取消」。
4. 景點池的搜尋框打兩個字以上 → 建議清單是白底細框，滑鼠移上去變灰。
5. 分享區：沒分享時是深藍外框的膠囊按鈕；分享中是白色站牌，按「複製」變成「已複製 ✓」。

**② 「我的行程」**

1. 卡片是白底細框，滑鼠移上去標題加底線。
2. 打開一個無痕視窗（`Cmd + Shift + N`）看同一頁 → 上方有深藍左框的「你還沒登入」提醒。

**③ 登入頁**

在無痕視窗點右上角「登入／註冊」→ 白色站牌上的表單、深藍色按鈕；按「註冊」切換，多出「名字」欄位。

**④ 手機寬度**

`Cmd + Shift + M` → 三頁都不能左右捲；編輯頁的分享區，網址在第一行，按鈕換到第二行。

### 3. 這一段結束後的資料夾

```
frontend/app/
├── components/
│   ├── DayBadge.tsx          ← 新增：路線標誌（彩色圓圈 ＋ 第幾天）
│   ├── DayTabs.tsx           ← 改：用 DayBadge
│   ├── GooglePlaceSearch.tsx ← 改：新樣式、用 field
│   ├── ShareBox.tsx          ← 改：站牌樣式
│   └── TripMeta.tsx          ← 新增：「3 天　出發日」
├── globals.css               ← 改：@utility field
├── login/page.tsx            ← 改：新樣式
├── share/[token]/page.tsx    ← 改：用 TripMeta
├── trips/page.tsx            ← 改：新樣式、用 TripMeta
└── trips/[tripId]/page.tsx   ← 改：標題、景點池、草稿看板
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 景點池「排在哪一天」 | 灰色小標籤「Day1」 | 那一天的路線標誌（彩色圓圈） |
| 「我的行程」卡片 | 上面一張大照片（第一個景點） | 白色站牌：行程名稱、天數、出發日 |
| 登入 | 導覽列打開的彈出視窗 | 獨立的 `/login` 頁（第 8 課就決定了），這次換樣式 |
| 重複的樣式 | 每個地方各寫一份 class | 輸入框用 `@utility field`；天數、出發日做成 `TripMeta` |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 輸入框沒有框線，跟沒加樣式一樣 | `globals.css` 沒加 `@utility field`，或沒存檔 | 對照步驟 35；還是沒有的話，用第 1 段的方法：停掉 `npm run dev`，`rm -rf .next`，再開 |
| 輸入框裡打的字是粗體 | `<label>` 有 `font-bold`，`<input>` 少了 `font-normal` | 對照步驟 43、44 |
| `Cannot find name 'lineColor'`（DayTabs） | 步驟 37 把 `import { lineColor } ...` 也刪了 | 加回來：按鈕外框還在用 |
| `Cannot find name 'day'` | 景點池的 `map` 裡少了 `const day = scheduledDay.get(place.id);`，或還是寫 `=> (`，沒有改成大括號再 `return` | 對照步驟 42 ④ |
| 手機上分享區的網址框只剩幾個字 | 網址框還是 `min-w-0` | 改成 `min-w-48` |

### 📌 這一段的 3 個重點

1. **用到第三次就抽出來**：`DayBadge`（路線標誌）、`TripMeta`（天數、出發日）。
2. **一串樣式取一個名字**：`@utility field { @apply ...; }`，之後寫 `className="field"`。
3. **同一種意思用同一種樣子**：深藍看板是「網站在跟你說事情」、紅色左框是出錯、路線色只用在「哪一天」。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 「你還沒登入」的提醒，為什麼不用橘色？
2. `TripMeta` 為什麼不自己加 `mt-2`，而是讓用它的地方包一層 `<div className="mt-2">`？
3. 輸入框的樣式用 `@utility field`，`TripMeta` 卻做成元件。兩個的差別在哪？
4. 分享區的網址框為什麼從 `min-w-0` 改成 `min-w-48`？

<details>
<summary>點開看解答</summary>

1. 橘色是第 4 天的路線色。路線色只用在「哪一天」，提醒也用橘色的話，看的人會以為跟第 4 天有關。提醒改用深藍左框，跟「出錯」的紅色左框是同一個樣子，只是顏色不同。
2. 三個地方要的距離不一樣：編輯頁、分享頁標題下面是 `mt-2`，「我的行程」卡片裡是 `mt-1`。元件自己加死了的話，每個地方都只能是同一個距離。元件只管自己長什麼樣子，放在哪、離別人多遠，由用它的地方決定。
3. `field` 只是一串樣式，沒有內容、沒有邏輯，每個輸入框的 `type`、`value`、`onChange` 都不一樣，用 `className="field"` 最簡單。`TripMeta` 有內容（天數、出發日），還要判斷「沒有出發日就不顯示」，這是邏輯，所以做成元件。
4. `min-w-0` 允許它被擠到 0。手機上一行要放「分享中」、網址、三個按鈕，網址框就被擠到只剩幾個字，看不出是什麼連結。`min-w-48` 規定最少 192px，放不下時，因為外層有 `flex-wrap`，後面的按鈕會換到下一行。

</details>

#### 你的實作紀錄（2026-11-24）

- 10 個檔都正確。`globals.css`、`DayBadge.tsx`、`TripMeta.tsx`、`ShareBox.tsx`、`GooglePlaceSearch.tsx`、分享頁、登入頁跟教材一模一樣；編輯頁只差編輯器自動換行。
- 兩個地方 import 用了相對路徑：`DayTabs.tsx` 的 `"./DayBadge"`、「我的行程」的 `"../components/TripMeta"`。跟第 2 段 `HomeHero` 一樣，找得到同一個檔案，功能相同；同一個檔案裡其他都用 `@/`，統一比較好讀。
- `DayTabs.tsx` 的 `<DayBadge day={day} />第 {day} 天` 寫在同一行：JSX 換行和不換行畫出來一樣，中間的空隙是按鈕的 `gap-2` 給的。
- 型別檢查、lint 都通過。你的 3000 送出來的 CSS 裡有 `.field`，這次沒遇到快取問題。
- 把你的 10 個檔複製到 scratch，接上 `pretest14` 看：編輯頁景點池的路線標誌（紅 1 ×4、藍 2 ×1）、草稿看板、Google 建議清單、分享區；「我的行程」沒登入的深藍左框提醒；登入頁；分享頁。手機寬度三頁都不會左右捲，沒有錯誤。

---

## 第 4 段下：時間選單、景點池照片

這一段做兩件事：

1. **自己做的時間選單**：瀏覽器內建的 `<input type="time">` 在中文介面會顯示「上午 11:00」，每個瀏覽器長得也不一樣。換成自己做的：24 小時制，一格一格點，像車站的時刻表。
2. **景點池加照片**：每個景點左邊一張小照片。

### 開始前的測試結果（2026-11-24）

一樣在 scratch 用 `pretest14` 測，**你的資料一筆都沒動**。

**時間選單**（京都三日遊第 1 天）

- 點第 1 站的「11:00」→ 選單打開，目前的「11」時、「00」分是深藍底。
- 點「14」→ 變成 14:00，選單還開著；再點「30」分 → 變成 14:30，選單自己關起來，上面出現「有變更還沒儲存」。
- 按 `Esc` → 選單關起來，焦點回到時間按鈕上。點選單外面 → 也會關起來。
- 第 3 站按「清除」→ 變成 `--:--`。第 4 站的離開時間點 17、45 → 17:45。
- 按「儲存」→ 出現「第 1 站的離開時間比抵達時間早」。
  - 原因：第 1 站抵達 14:30、離開 12:00，這是第 6 課後端就有的檢查。
- 改成 11:30 再存 → 存進去了。重新整理後，11:30、清掉的時間、17:45 都還在。
- 手機寬度：選單從畫面最下面滑出來，寬度剛好是整個畫面（0～390），沒有左右捲。

**景點池照片**

- 8 個景點有 6 張照片。
- 「花見小路」沒有照片：第 3 段就知道，Google 本來就沒有。
- 「銀閣寺」也沒有照片：這筆是第 7 課用 Google 搜尋框加的，當時點到的是銀閣寺那一帶的**地址**（Google 的類型是 `premise`、`street_address`），不是寺廟本身，地址沒有照片。
  - 要照片的話：在景點池的搜尋框重新搜「銀閣寺」，挑寺廟那一筆加進來，再把舊的移除。
- 型別檢查、lint 都通過，主控台沒有錯誤。

### 1. 學到的觀念

#### 為什麼不用瀏覽器內建的時間框

| | `<input type="time">` | 自己做的 `TimePopover` |
|---|---|---|
| 顯示 | 照電腦的語言：中文是「上午 11:00」 | 一律 `11:00`（24 小時制） |
| 長相 | 每個瀏覽器不一樣，改不太動 | 跟網站其他地方一樣 |
| 選法 | 用鍵盤打、或瀏覽器自己的小選單 | 點「時」、點「分」，像看時刻表 |

代價是要自己處理一些瀏覽器本來幫你做好的事：打開、關起來、點外面要關、按 `Esc` 要關。

#### 點外面就關起來

```tsx
useEffect(() => {
  if (!open) return; // 沒打開就不用聽

  function handlePointerDown(e: PointerEvent) {
    if (!boxRef.current?.contains(e.target as Node)) {
      setOpen(false); // 點到的東西不在外框裡面 → 關起來
    }
  }
  document.addEventListener("pointerdown", handlePointerDown);
  return () => document.removeEventListener("pointerdown", handlePointerDown);
}, [open]);
```

- `document.addEventListener("pointerdown", ...)`：整個頁面任何地方按下去，都會通知我們。`pointerdown` 包含滑鼠和手指。
- `boxRef.current.contains(e.target)`：點到的東西，在不在「按鈕 ＋ 選單」這個外框裡面。不在，就是點到外面了。
- 只在打開的時候聽（`if (!open) return;`），關起來就把耳朵拿掉（`return () => ...remove...`）。這跟第 5 課 SSE 的 `es.close()`、第 3 段的 `observer.disconnect()` 一樣：`useEffect` 開了什麼，收拾的時候就關掉什麼。

一頁有 8 個時間按鈕，如果每個都一直在聽，點一下頁面就要跑 8 次檢查。只在打開的那一個聽，比較省。

#### 按 `Esc` 關掉，焦點要還回去

用鍵盤的人按 `Tab` 走到時間按鈕、按 `Enter` 打開選單。按 `Esc` 關掉之後，如果焦點不見了（回到整頁的最上面），他就要重新 `Tab` 一大段。所以關掉時用 `buttonRef.current?.focus()`，讓焦點回到時間按鈕上。

#### 手機從下面滑出來

```
fixed inset-x-0 bottom-0 ...            ← 手機：貼在畫面最下面，整個寬度
sm:absolute sm:top-full sm:left-0 sm:w-64 ...  ← 電腦：掛在按鈕下面，寬 16rem
```

手機上「離開時間」的按鈕在畫面右半邊。如果選單也掛在按鈕下面、寬 16rem，右邊會超出螢幕，整頁就能左右捲。所以手機改成從最下面滑出來，這種樣式叫 **bottom sheet**，手機 App 很常見。

`sm:` 開頭的是「螢幕寬 640px 以上才用」，沒有 `sm:` 的是手機。外框也一樣：`className="sm:relative"`，只有電腦上才當選單的定位點。

#### 一樣的邏輯，做成自己的 hook

第 3 段的 `PlacePhoto` 裡有一大段：盯著框、捲到附近才拿照片。景點池的小照片要做一模一樣的事，只是畫出來的樣子不同（小方塊、沒有下面那一行）。

| 要共用的是 | 做成 | 例子 |
|---|---|---|
| 畫面（長什麼樣子） | 元件 | `DayBadge`、`TripMeta`、`RouteRail` |
| 邏輯（什麼時候拿、怎麼拿） | hook | `useMe`、`useMyTrips`（第 8 課）、這次的 `usePlacePhoto` |

`usePlacePhoto` 把 `useRef`、`useState`、`useEffect`、`useQuery` 包在一起，最後回傳 `{ boxRef, photo, isError }`。用的人只要把 `boxRef` 放到自己的框上：

```tsx
const { boxRef, photo } = usePlacePhoto(destinationId);
return <div ref={boxRef}>...</div>;
```

`queryKey` 一樣是 `["photo", 景點 id]`。所以搜尋頁看過金閣寺的照片，同一頁開著再進編輯頁，景點池的金閣寺不會再花一次額度。

#### 小照片的出處

第 3 段說過：Google 的照片要標出拍照的人。但景點池的小照片只有 48px，寫不下名字。

Google 的規定允許這種情況：**位置不夠的話可以不寫，但使用者要能點開看大圖和完整的出處。** 所以：

- 點小照片 → 打開 Google 地圖上的那張照片（`maps_uri`），那裡有拍照的人。
- 滑鼠移上去 → 先用 `title` 顯示「照片：作者」。
- 景點池最下面寫一行「照片來自 Google Maps，點照片可以看大圖和拍照的人」。

### 2. 實作步驟

這一段**只改前端**，共 6 個檔：3 個新檔、3 個修改。

#### 步驟 46：新增 `app/lib/usePlacePhoto.ts`

```ts
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { getDestinationPhoto } from "@/app/lib/api";

// 景點照片：框捲到畫面附近才去拿（每拿一張都算 Google 的額度）
// 搜尋結果的卡片（PlacePhoto）和景點池的小照片（PlaceThumb）都用這個
export function usePlacePhoto(destinationId: number) {
  const boxRef = useRef<HTMLDivElement>(null); // 照片的框，等一下請瀏覽器盯著它
  const [nearScreen, setNearScreen] = useState(false); // 框有沒有捲到畫面附近過

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    // 請瀏覽器幫忙盯著這個框：進到畫面、或離畫面不到 200px，就通知我們
    const observer = new IntersectionObserver(
      // 瀏覽器有時會一次送好幾筆（例如很快就捲過去），只要有一筆說「進來了」就算
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearScreen(true);
          observer.disconnect(); // 看到一次就夠了，不用再盯
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(box);
    // 收拾：框不見了（例如換搜別的城市），也不用再盯
    return () => observer.disconnect();
  }, []);

  const { data: photo, isError } = useQuery({
    queryKey: ["photo", destinationId], // 卡片和景點池用同一個 key：同一個景點只拿一次
    queryFn: () => getDestinationPhoto(destinationId),
    enabled: nearScreen, // 還沒捲到附近，就先不要拿
    staleTime: Infinity, // 這一頁開著的時候，同一個景點不要拿第二次（又算一次額度）
    retry: false,
  });

  // boxRef 交給用的人，放到照片的框上
  return { boxRef, photo, isError };
}
```

裡面的程式就是第 3 段 `PlacePhoto` 上半部，整段搬過來，最後多一行 `return`。

#### 步驟 47：`app/components/PlacePhoto.tsx` 改上半部

`"use client";` 的下面，到 `return (` 的上面，**全部**換成：

```tsx
import { usePlacePhoto } from "@/app/lib/usePlacePhoto";

type Props = {
  destinationId: number;
  name: string; // 景點名稱：圖片載不出來、或用螢幕閱讀器的人，會看到（聽到）這個
};

// 搜尋結果卡片上的照片：捲到畫面附近才去拿，下面標出拍照的人
export default function PlacePhoto({ destinationId, name }: Props) {
  // 什麼時候拿、怎麼拿，都在 usePlacePhoto 裡；這裡只管畫出來
  const { boxRef, photo, isError } = usePlacePhoto(destinationId);

```

`return (...)` 那一大段畫面**不用動**。原本上面的 import（`useQuery`、`useEffect`、`useRef`、`useState`、`getDestinationPhoto`）都搬到 hook 裡了，這裡一起刪掉。

#### 步驟 48：新增 `app/components/PlaceThumb.tsx`

```tsx
"use client";

import { usePlacePhoto } from "@/app/lib/usePlacePhoto";

type Props = {
  destinationId: number;
  name: string;
};

// 景點池裡的小照片。位置太小，寫不下拍照的人，
// 所以點照片會打開 Google 地圖，在那裡看大圖和拍照的人（Google 允許這樣做）
export default function PlaceThumb({ destinationId, name }: Props) {
  const { boxRef, photo } = usePlacePhoto(destinationId);

  return (
    <div
      ref={boxRef}
      className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-platform"
    >
      {photo && (
        <a
          href={photo.maps_uri ?? undefined}
          target="_blank"
          rel="noreferrer"
          // 滑鼠移上去，先看到拍照的人
          title={photo.author_name ? `照片：${photo.author_name}` : undefined}
        >
          {/* 不用 next/image 的原因跟 PlacePhoto 一樣：Google 不准存照片 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt={name} className="h-full w-full object-cover" />
        </a>
      )}
    </div>
  );
}
```

- 沒有照片、或拿照片失敗：就是一個灰色小方塊，不另外寫字（太小了寫不下）。
- `shrink-0`：景點名稱很長的時候，照片不會被擠扁。

#### 步驟 49：新增 `app/components/TimePopover.tsx`

```tsx
"use client";

import { useEffect, useRef, useState } from "react";

// 時：00～23。分：每 5 分鐘一格。padStart(2, "0")：補成兩位數，7 → "07"
const HOURS = Array.from({ length: 24 }, (_, h) => String(h).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, "0"),
);

type Props = {
  label: string; // 「抵達」或「離開」
  value: string | null; // 例如 "09:00:00" 或 "09:00"；還沒填是 null
  onChange: (value: string | null) => void;
};

// 時間選單：點按鈕打開，像車站的時刻表一樣一格一格點；24 小時制，不會出現「上午／下午」
export default function TimePopover({ label, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null); // 按鈕 ＋ 面板的外框：在這外面點，就關起來
  const buttonRef = useRef<HTMLButtonElement>(null); // 按 Esc 關掉後，把焦點還給按鈕

  const hour = value?.slice(0, 2) ?? null; // "09:30:00" → "09"
  const minute = value?.slice(3, 5) ?? null; // "09:30:00" → "30"

  // 打開的時候才聽：點到外面、或按 Esc，就關起來
  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: PointerEvent) {
      // contains：點到的東西在不在外框裡面
      if (!boxRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    // 收拾：關起來、或這一站被刪掉時，不要再聽
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // 點了「時」：分鐘沿用原本的，沒有就是 00
  function pickHour(h: string) {
    onChange(`${h}:${minute ?? "00"}`);
  }
  // 點了「分」：時沿用原本的，沒有就是 00；選完分鐘通常就好了，順便關起來
  function pickMinute(m: string) {
    onChange(`${hour ?? "00"}:${m}`);
    setOpen(false);
  }

  return (
    <div ref={boxRef} className="sm:relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={`${label}時間`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="rounded-md border border-rule bg-board px-2 py-0.5 font-num font-bold hover:border-ink"
      >
        {/* 只顯示「時:分」；還沒填就顯示 --:-- */}
        {value ? value.slice(0, 5) : <span className="text-ink-2">--:--</span>}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`選擇${label}時間`}
          // 手機：從畫面最下面滑出來，整個寬度（不會超出螢幕）
          // 電腦（sm 以上）：掛在按鈕下面，寬 16rem
          className="fixed inset-x-0 bottom-0 z-30 rounded-t-md border border-rule bg-board p-4 shadow-lg sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:left-0 sm:mt-1 sm:w-64 sm:rounded-md sm:p-3"
        >
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-bold">{label}時間</p>
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              className="text-sm text-ink-2 hover:text-[#E5302F]"
            >
              清除
            </button>
          </div>

          <p className="mb-1 text-xs text-ink-2">時</p>
          <div className="grid grid-cols-6 gap-1">
            {HOURS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => pickHour(h)}
                aria-pressed={h === hour}
                className={`rounded py-1 font-num text-sm font-bold ${
                  h === hour ? "bg-ink text-white" : "hover:bg-platform"
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          <p className="mt-3 mb-1 text-xs text-ink-2">分</p>
          <div className="grid grid-cols-6 gap-1">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => pickMinute(m)}
                aria-pressed={m === minute}
                className={`rounded py-1 font-num text-sm font-bold ${
                  m === minute ? "bg-ink text-white" : "hover:bg-platform"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
```

- `Array.from({ length: 24 }, (_, h) => ...)`：做一個 24 格的陣列，每一格用 `h`（0～23）算出來。第 1 段 `DayTabs` 的 `dayNumbers` 也是這樣做的。
- `value?.slice(0, 2)`：後端給的是 `"09:30:00"`，自己選的是 `"09:30"`，前兩個字都是「時」、第 4、5 個字都是「分」，所以兩種都能拆。
- `onChange("14:30")`：只送「時:分」，後端兩種寫法都收。
- `aria-pressed`：告訴螢幕閱讀器「這一格是現在選的」，跟 `DayTabs` 一樣。
- `aria-expanded`、`aria-haspopup="dialog"`：告訴螢幕閱讀器「這個按鈕會打開一個小視窗，現在開著／關著」。
- 分鐘是每 5 分鐘一格。原本存的時間如果是 13:07，按鈕上還是顯示 13:07，只是選單裡沒有一格亮起來。

#### 步驟 50：`app/components/SortableStop.tsx` 改三個地方

**① import** 多一行（`import RouteRail ...` 的下面）：

```tsx
import TimePopover from "@/app/components/TimePopover";
```

**② 刪掉 `toInputValue`**：上面這一段整個不用了，刪掉（連同上面那行註解）：

```tsx
// 後端回 "09:00:00"，時間輸入框要的是 "09:00"
function toInputValue(time: string | null) {
  return time?.slice(0, 5) ?? "";
}
```

**③ 兩個時間框**：`<div className="mt-1 flex flex-wrap items-center gap-1 font-num">` 那一整塊（兩個 `<input type="time">`），換成：

```tsx
        <div className="mt-1 flex flex-wrap items-center gap-1 font-num">
          <TimePopover
            label="抵達"
            value={item.arrival_time}
            onChange={(value) => onTimeChange("arrival_time", value)}
          />
          –
          <TimePopover
            label="離開"
            value={item.departure_time}
            onChange={(value) => onTimeChange("departure_time", value)}
          />
        </div>
```

`onTimeChange` 本來就收「時間或 `null`」，`TimePopover` 給的也是，直接接上去。

#### 步驟 51：編輯頁 `app/trips/[tripId]/page.tsx` 改三個地方

**① import** 多一行（`import GooglePlaceSearch ...` 的下面）：

```tsx
import PlaceThumb from "@/app/components/PlaceThumb";
```

**② 景點池的每一列**：`<li ...>` 的 `className` 把 `gap-2` 改成 `gap-3`，裡面最前面多放 `<PlaceThumb />`：

```tsx
                <li
                  key={place.id}
                  className="flex items-center gap-3 border-b border-rule py-3 last:border-b-0"
                >
                  <PlaceThumb
                    destinationId={place.id}
                    name={place.place_name}
                  />
                  <div className="min-w-0 flex-1">
```

（`<div className="min-w-0 flex-1">` 和下面的都不變。）

**③ 景點池的 `</ul>` 下面、`</section>` 上面**多一段：

```tsx
          {/* Google 規定：顯示 Google 的照片要標出處。小照片寫不下拍照的人，點照片就看得到 */}
          {placesQuery.data && placesQuery.data.length > 0 && (
            <p className="mt-3 text-xs text-ink-2">
              照片來自 Google Maps，點照片可以看大圖和拍照的人
            </p>
          )}
```

注意：編輯頁有兩個 `</section>`，這裡是**第一個**（左邊景點池的），不是右邊每日行程的。

#### 步驟 52：測試

確認前後端都在跑，打開一個有排景點的行程。

**① 時間選單**

1. 點某一站的時間 → 選單打開，現在的時、分是深藍底。
2. 點一個「時」→ 時間馬上變，選單還開著；再點一個「分」→ 時間變好，選單自己關起來，上面出現「有變更還沒儲存」。
3. 再打開 → 按 `Esc` 關起來；再打開 → 點選單外面也會關起來。
4. 打開 → 按「清除」→ 變成 `--:--`。
5. 故意把某一站的抵達時間改得比離開時間晚，按「儲存」→ 出現「第 N 站的離開時間比抵達時間早」。改回來再存 → 存得進去，重新整理後時間還在。

**② 鍵盤**

按 `Tab` 走到某個時間按鈕 → `Enter` 打開 → `Tab` 走到選單裡的格子 → `Enter` 選 → 再打開按 `Esc` → 焦點回到時間按鈕上（按鈕外面有藍色的框）。

**③ 景點池照片**

1. 每一列左邊有一張小照片（沒有照片的是灰色方塊，例如花見小路）。
2. 滑鼠移到照片上 → 出現「照片：（拍照的人）」。點照片 → 新分頁打開 Google 地圖上的那張照片。
3. 景點池最下面有一行「照片來自 Google Maps……」。

**④ 手機**

`Cmd + Shift + M` 選一支手機 → 點某一站的「離開」時間 → 選單從畫面最下面滑出來，整頁不能左右捲。

### 3. 這一段結束後的資料夾

```
frontend/app/
├── components/
│   ├── PlacePhoto.tsx     ← 改：上半部換成 usePlacePhoto
│   ├── PlaceThumb.tsx     ← 新增：景點池的小照片
│   ├── SortableStop.tsx   ← 改：時間框換成 TimePopover
│   └── TimePopover.tsx    ← 新增：自己做的時間選單
├── lib/
│   └── usePlacePhoto.ts   ← 新增：捲到附近才拿照片（hook）
└── trips/[tripId]/page.tsx ← 改：景點池加小照片和出處
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 時間選單 | 彈出一個小框，裡面兩個下拉選單（時、分），再按「套用」 | 一格一格點，點了就生效；手機從下面滑出來；`Esc` 可以關 |
| 點外面關起來 | `mousedown` | `pointerdown`（滑鼠和手指都算），只在打開的時候聽 |
| 景點池、每日行程的小照片 | 都有，沒有標出處 | 景點池有；點照片可以看 Google 地圖上的大圖和拍照的人，最下面寫「照片來自 Google Maps」 |
| 拿照片的邏輯 | 每個用到的元件各自呼叫 `fetchPlaceThumb` | 做成 `usePlacePhoto` hook，卡片和小照片共用 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 點選單裡的格子，選單就關了，時間沒變 | `boxRef` 沒有放在包住「按鈕 ＋ 選單」的外層 `<div>` 上，點選單也被當成點外面 | 對照步驟 49：`<div ref={boxRef} ...>` 是最外層 |
| 選單打開後，點外面關不起來 | `useEffect` 最後的陣列少了 `open`，打開之後沒有重新開始聽 | `[open]` |
| 手機上選單跑出畫面右邊、可以左右捲 | 選單的 class 少了沒有 `sm:` 的那一半（`fixed inset-x-0 bottom-0`） | 對照步驟 49 |
| 選單被下面的地圖蓋住 | 少了 `z-30` | 對照步驟 49 |
| `Cannot find name 'toInputValue'` | 步驟 50 刪了函式，但下面的 `<input type="time">` 還沒換掉 | 步驟 50 ③ |
| lint 說 `PlacePhoto.tsx` 的 `'useQuery' is defined but never used` | 上半部換成 hook 了，舊的 import 沒刪 | 步驟 47：舊的 import 一起刪 |
| 「照片來自 Google Maps」那一行跑到右邊每日行程的最下面 | 步驟 51 ③ 貼到第二個 `</section>` 上面了 | 移到第一個 `</section>`（景點池的）上面 |
| 某個景點一直是灰色方塊 | Google 沒有這個地點的照片（例如花見小路），或當初加的是地址不是景點（例如銀閣寺） | 不是程式的問題；需要的話重新用 Google 搜尋框加一次正確的地點 |

### 📌 這一段的 3 個重點

1. **自己做選單，要自己處理打開、關起來**：點外面用 `document` 的 `pointerdown` ＋ `contains`，按 `Esc` 要把焦點還給按鈕；只在打開的時候聽，`useEffect` 收拾時拿掉。
2. **手機和電腦用不同的方式出現**：沒有 `sm:` 是手機（從下面滑出來），`sm:` 是電腦（掛在按鈕下面）。
3. **共用畫面做元件，共用邏輯做 hook**：`usePlacePhoto` 讓卡片和景點池用同一套「捲到附近才拿」，同一個景點只拿一次。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼 `useEffect` 一開始寫 `if (!open) return;`，不管開關都一直聽 `pointerdown` 不行嗎？
2. 判斷「點到外面」時，為什麼是看 `boxRef`（按鈕 ＋ 選單的外框），不是只看選單？
3. 按 `Esc` 關掉時，為什麼要 `buttonRef.current?.focus()`？
4. 景點池的小照片沒有寫拍照的人，為什麼還符合 Google 的規定？

<details>
<summary>點開看解答</summary>

1. 也能動，但浪費：一頁有很多個時間按鈕，每個都一直在聽的話，頁面上任何一次點擊都要每一個都檢查一次。只有打開的那一個需要知道「有沒有點到外面」。而且關著的時候還在聽，一點外面就 `setOpen(false)`，雖然本來就是關的，也會讓 React 多做事。
2. 如果只看選單，點時間按鈕本身也算「外面」：按鈕的 `onClick` 想把選單關起來（`setOpen(!open)`），`pointerdown` 也想關，兩個一起動，可能變成關了又馬上打開。把按鈕和選單包在同一個外框裡，點按鈕就只交給按鈕自己處理。
3. 選單關掉後，焦點原本在選單裡的格子上，格子不見了，焦點就跑回頁面最上面。用鍵盤的人得重新按很多次 `Tab` 才回得來。把焦點還給時間按鈕，他就從剛才的地方繼續。
4. Google 的規定是：位置不夠的時候可以不寫，但使用者要能看到有完整出處的大圖。點小照片會打開 Google 地圖上的那張照片，那裡有拍照的人；滑鼠移上去也會先顯示名字。另外景點池最下面寫了「照片來自 Google Maps」。

</details>

#### 你的實作紀錄（2026-11-25）

- `usePlacePhoto.ts`、`TimePopover.tsx`、`SortableStop.tsx` 跟教材一模一樣；`PlaceThumb.tsx` 只差編輯器自動換行；編輯頁在景點池的 `</ul>` 下面多一個空行。型別檢查、lint 都通過。
- **要補一行**：`PlacePhoto.tsx` 最上面的 `"use client";` 被刪掉了。步驟 47 要換的是 `"use client";` **下面**的內容，這一行要留著。
  - 現在畫面沒壞：`PlacePhoto` 只被首頁用到，首頁本身是 `"use client"`，它跟著一起在瀏覽器跑。
  - 但 `PlacePhoto` 裡用了 hook（`usePlacePhoto` 裡有 `useState`、`useEffect`），只能在瀏覽器跑。以後如果哪個沒有 `"use client"` 的頁面（Server Component）直接用它，Next.js 就會報錯。型別檢查和 lint 都抓不到這種事。
- 把你的 6 個檔複製到 scratch，接上 `pretest14` 看：時間選單（點時、點分、`Esc` 焦點回到按鈕、點外面關、清除、後端擋下「離開比抵達早」、改好再存、重新整理還在）、手機從下面滑出來、景點池 6 張小照片、首頁卡片照片（一打開只拿 9 張）都正確，沒有錯誤。

---

## 第 5 段：回饋

第 5 段拆成兩小段：

| 小段 | 做什麼 | 新套件 |
|---|---|---|
| **上** | 做完一件事的通知（例如「第 1 天已儲存」）、儲存成功時噴這一天路線色的彩帶 | `react-hot-toast`、`canvas-confetti` |
| 下 | 景點加進來、刪掉時的進場、離場動畫 | `motion`（以前叫 `framer-motion`） |

---

## 第 5 段上：通知和彩帶

### 開始前的測試結果（2026-11-25）

一樣在 scratch 用 `pretest14` 測，**你的資料一筆都沒動**。測完把多排進去的那一站刪掉了。

- 「排到第 1 天」→ 下方跳出「已排到第 1 天」。
- 刪掉一站 → **不跳**通知（那一站就在眼前消失，看得到）。
- 把第 1 站的抵達時間改成比離開晚，按「儲存」→ 紅色叉叉的「第 1 站的離開時間比抵達時間早」，沒有彩帶。
- 改回來再存 → 「第 1 天已儲存」，噴出紅色（第 1 天）、深藍、白色的彩帶。
- 開「減少動態效果」再存 → 一樣有通知，但**沒有彩帶**。
- 手機寬度：通知在畫面下方，不會左右捲。主控台沒有錯誤。
- **測試時抓到的問題**：儲存失敗後馬上改好再存，「離開時間比抵達時間早」和「已儲存」兩則通知疊在一起，看起來很矛盾。
  - 改法：兩則通知用同一個 `id`，新的會直接取代舊的（見下面「同一個 id 會互相取代」）。

### 1. 學到的觀念

#### 什麼時候要跳通知

通知（英文叫 toast，像烤好的吐司從下面跳出來）是畫面下方一個小小的看板，幾秒後自己消失。

原專案幾乎每個動作都跳一個。跳太多，使用者就不看了，真正重要的反而被忽略。我們的規則是：

| 情況 | 要不要跳 | 例子 |
|---|---|---|
| 結果在眼前就看得到 | 不用 | 刪掉一站、從景點池移除、首頁「加入＋」變成「✓ 已加入」 |
| 結果可能看不到 | 要 | 手機上按「排到第 1 天」，每日行程在景點池下面，排進去了也看不到 |
| 狀態改了，但畫面變化很小 | 要 | 儲存：只是深藍看板不見了，很容易沒注意到 |
| 出錯 | **一定要** | 錯誤訊息原本在頁面最上面，人在下面操作時根本看不到 |

所以這一段把編輯頁和首頁原本放在上面的紅色錯誤框拿掉，改成跳通知。

#### `<Toaster />`：整個網站放一個

```tsx
<Toaster position="bottom-center" ... />
```

`<Toaster />` 是「通知要出現的地方」。放一個在 `providers.tsx`，任何一頁呼叫 `toast.success("...")`，通知都會出現在這裡。

這跟第 5 課的 `QueryClientProvider` 一樣：放在最外層一次，所有頁面都能用。如果忘了放，`toast.success()` 呼叫了也不會有任何畫面。

#### 在 JavaScript 裡用 CSS 變數

通知的樣式是寫在 JavaScript 物件裡的，不能用 Tailwind 的 class：

```tsx
style: {
  background: "var(--color-ink)",
  color: "var(--color-board)",
}
```

`var(--color-ink)` 就是第 1 段在 `@theme` 定義的站名藍。4 上的灰色虛線也這樣用過。以後要換顏色，只改 `globals.css` 一個地方，通知也會跟著變。

#### `onError`：出錯的時候做什麼

`useMutation` 除了 `onSuccess`（成功了做什麼），還有 `onError`（出錯了做什麼）：

```tsx
const removeItem = useMutation({
  mutationFn: ...,
  onSuccess: refresh,
  onError: showError, // showError(error) → toast.error(error.message)
});
```

`error.message` 就是後端的 `detail`，第 7 課的 `apiFetch` 已經幫我們拿出來了，例如「第 1 站的離開時間比抵達時間早」。

#### 同一個 `id` 會互相取代

```tsx
onError: (error) => toast.error(error.message, { id: "save-day" }),
onSuccess: ... toast.success(`第 ${activeDay} 天已儲存`, { id: "save-day" }),
```

沒有 `id` 的話，每呼叫一次就多一則通知。給同一個 `id`，新的通知會**直接換掉**舊的。所以：

- 儲存失敗 → 改好再存 → 「失敗」那一則直接變成「已儲存」，不會兩則疊在一起。
- 連按兩次儲存都失敗 → 只有一則，不會出現兩則一樣的。

#### 彩帶：路線色、尊重「減少動態效果」

```ts
confetti({
  colors: [lineColor(day), "#13294B", "#FFFFFF"],
  disableForReducedMotion: true,
});
```

- `canvas-confetti` 會在畫面最上層蓋一張透明的畫布（canvas），在上面畫彩帶，噴完自己清掉。
- `colors`：原本是彩虹色，改成這一天的路線色加上站名藍、白色。存第 1 天噴紅色，存第 2 天噴藍色。
- `disableForReducedMotion: true`：系統設定了「減少動態效果」的人就不噴，跟第 2 段首頁路線的 `prefers-reduced-motion` 是同一件事。通知照樣會跳，資訊沒有少。

第 9 課開頭說過：「只有一個地方會自己動（首頁的路線），其他動畫都是回應你的動作」。彩帶只在**你按了儲存、而且成功了**才噴，就是回應你的動作。

### 2. 實作步驟

這一段**只改前端**，共 4 個檔：1 個新檔、3 個修改，加上裝套件。

#### 步驟 53：裝套件

在 `frontend` 資料夾輸入：

```bash
npm install react-hot-toast@2.6.1 canvas-confetti@1.9.4
```

```bash
npm install -D @types/canvas-confetti@1.9.0
```

- 指定版本號（`@2.6.1`）：跟教材測過的一樣，不會裝到剛出、還沒人用過的新版。
- `-D`：只有開發時用得到的套件。`@types/canvas-confetti` 是給 TypeScript 看的說明書（`canvas-confetti` 本身是 JavaScript 寫的），程式跑起來用不到。
- `npm run dev` 不用關。如果之後出現 `Module not found: Can't resolve 'react-hot-toast'`，再 `Ctrl + C` 重開。

#### 步驟 54：`app/providers.tsx` 改三個地方

**① import** 多一行（`import { useState } ...` 的下面）：

```tsx
import { Toaster } from "react-hot-toast";
```

**② 註解**改成（多了「和通知」）：

```tsx
// 把 TanStack Query 的快取（QueryClient）和通知（Toaster）提供給整個網站
```

**③ `{children}` 的下面**、`<ReactQueryDevtools />` 的上面，多一段：

```tsx
      {/* 通知：整個網站只要放一個。像車站的電子看板，深藍底白字，出現在畫面下方 */}
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            background: "var(--color-ink)",
            color: "var(--color-board)",
            borderRadius: "6px",
            fontWeight: 700,
          },
          // 打勾、打叉的小圖示：成功是白色，出錯是紅色
          success: {
            iconTheme: { primary: "var(--color-board)", secondary: "var(--color-ink)" },
          },
          error: {
            iconTheme: { primary: "#E5302F", secondary: "var(--color-board)" },
          },
        }}
      />
```

- `position="bottom-center"`：畫面下方正中間。放在上面的話，深藍的通知會跟深藍的導覽列混在一起。
- `iconTheme`：`primary` 是小圓圈的顏色，`secondary` 是裡面打勾、打叉的顏色。成功不用綠色：綠色是第 3 天的路線色。

#### 步驟 55：新增 `app/lib/confetti.ts`

```ts
import confetti from "canvas-confetti";

import { lineColor } from "@/app/lib/lineColors";

// 存檔成功的彩帶：用這一天的路線色，再加上站名藍和白色
export function celebrateSave(day: number) {
  confetti({
    particleCount: 80, // 幾片彩帶
    spread: 70, // 噴出去的角度有多開
    origin: { y: 0.7 }, // 從哪裡噴：畫面中間、偏下面
    colors: [lineColor(day), "#13294B", "#FFFFFF"],
    disableForReducedMotion: true, // 系統設定了「減少動態效果」的人：不噴
  });
}
```

`origin: { y: 0.7 }`：`x`、`y` 都是 0～1，代表畫面寬、高的幾成。沒寫 `x` 就是正中間（0.5），`y: 0.7` 是從上面往下七成的地方。

#### 步驟 56：編輯頁 `app/trips/[tripId]/page.tsx` 改五個地方

**① import** 多兩行：

`import { useState } from "react";` 的下面：

```tsx
import toast from "react-hot-toast";
```

`import { lineColor } ...` 的上面：

```tsx
import { celebrateSave } from "@/app/lib/confetti";
```

**② 四個 `useMutation`**：從 `const addItem = useMutation({` 到 `saveDay` 那一個的 `});` 為止，整段換成：

```tsx
  // 出錯了：跳通知。錯誤訊息如果放在頁面最上面，人在下面操作時看不到
  function showError(error: Error) {
    toast.error(error.message);
  }

  const addItem = useMutation({
    mutationFn: (destinationId: number) =>
      addToDay(tripId, activeDay, destinationId),
    // item：後端回傳的那一站，裡面有排在第幾天
    onSuccess: (item) => {
      refresh();
      // 手機上每日行程在景點池下面，排進去了也看不到，所以通知一下
      toast.success(`已排到第 ${item.day_index} 天`);
    },
    onError: showError,
  });
  const removeItem = useMutation({
    mutationFn: (itemId: number) => removeItineraryItem(tripId, itemId),
    onSuccess: refresh, // 那一站就在眼前消失，看得到，不用通知
    onError: showError,
  });
  const removePlace = useMutation({
    mutationFn: (destinationId: number) =>
      removeTripPlace(tripId, destinationId),
    onSuccess: refresh, // 資料庫會連帶刪掉排好的那一站（CASCADE），所以每日行程也要重抓
    onError: showError,
  });
  const saveDay = useMutation({
    mutationFn: (items: ItineraryItem[]) =>
      saveDayItinerary(tripId, activeDay, items),
    onSuccess: async () => {
      // 先等新的資料回來，再丟掉草稿；順序反過來的話，畫面會閃一下舊的順序
      await queryClient.invalidateQueries({ queryKey: ["itinerary", tripId] });
      setDraft(null);
      // id 一樣的通知會互相取代：上一次「儲存失敗」的通知，直接換成「已儲存」
      toast.success(`第 ${activeDay} 天已儲存`, { id: "save-day" });
      celebrateSave(activeDay); // 彩帶：這一天的路線色
    },
    onError: (error) => toast.error(error.message, { id: "save-day" }),
  });
```

- `onSuccess: (item) => ...`：`onSuccess` 會拿到後端回傳的資料。`addToDay` 回傳的是排好的那一站，裡面的 `day_index` 就是第幾天。
- `addItem` 原本是 `onSuccess: refresh`，現在除了重抓還要跳通知，所以寫成一個函式，裡面先 `refresh()` 再 `toast.success(...)`。

**③ 刪掉 `const error = ...`**：下面這兩行不用了，刪掉：

```tsx
  const error =
    addItem.error ?? removeItem.error ?? removePlace.error ?? saveDay.error;
```

**④ `discardDraft` 裡面**，刪掉這一行（錯誤已經不顯示在畫面上，不用清了）：

```tsx
    saveDay.reset(); // 上一次儲存失敗的錯誤訊息也一起清掉
```

**⑤ 刪掉畫面上的紅色錯誤框**：`<ShareBox />` 下面的這一段刪掉：

```tsx
      {error && (
        <p className="mb-4 rounded-md border-l-4 border-[#E5302F] bg-board p-3">
          {error.message}
        </p>
      )}
```

（`tripQuery.isError` 那個「找不到行程」的畫面**不要刪**：那是整頁都打不開，不是做某件事失敗。）

#### 步驟 57：首頁 `app/page.tsx` 改三個地方

**① import** 多一行（`import { useEffect, useState } from "react";` 的下面）：

```tsx
import toast from "react-hot-toast";
```

**② `const addPlace = useMutation({ ... })`** 在 `onSuccess` 的下面多兩行：

```tsx
    // 出錯了：跳通知。卡片可能在很下面，標題列旁的錯誤訊息看不到
    onError: (error) => toast.error(error.message),
```

**③ 刪掉** `{addPlace.isError && ( ... )}` 那一段（結果標題列下面的紅色錯誤框）：

```tsx
          {addPlace.isError && (
            <p className="mb-4 rounded-md border-l-4 border-[#E5302F] bg-board p-3 text-sm">
              {addPlace.error.message}
            </p>
          )}
```

（上面「搜尋失敗」「AI 找景點失敗了」兩個紅色框**不要刪**：搜尋失敗時頁面上沒有別的東西，錯誤就在眼前。）

#### 步驟 58：測試

確認前後端都在跑，打開一個有排景點的行程。

**① 看得到的不跳、看不到的才跳**

1. 景點池按「排到第 N 天」→ 下方跳出「已排到第 N 天」，幾秒後消失。
2. 刪掉一站（✕）→ **不跳**通知。

**② 儲存**

1. 改一站的時間，故意讓抵達比離開晚，按「儲存」→ 紅色叉叉的通知，沒有彩帶。
2. 馬上改回來再按「儲存」→ 剛才那則紅色的**直接變成**「第 N 天已儲存」，同時噴出這一天路線色的彩帶。
3. 換到第 2 天，改一個時間再存 → 彩帶是藍色的。

**③ 減少動態效果**

`Cmd + Option + I` → `Cmd + Shift + P` → 打 `reduced` → 選 **Emulate CSS prefers-reduced-motion: reduce** → 改時間、儲存 → 有通知，沒有彩帶。測完記得選 **Do not emulate** 改回來。

**④ 首頁**

首頁的「加入＋」一般不會出錯，看不到錯誤通知是正常的。想看的話：先停掉 uvicorn（`Ctrl + C`），再按「加入＋」→ 跳出紅色通知（例如「後端回應 500」）。測完記得把 uvicorn 開回來。

### 3. 這一段結束後的資料夾

```
frontend/
├── package.json             ← 改：多了 react-hot-toast、canvas-confetti、@types/canvas-confetti
└── app/
    ├── lib/
    │   └── confetti.ts      ← 新增：存檔彩帶（路線色）
    ├── page.tsx             ← 改：加入景點出錯 → 通知
    ├── providers.tsx        ← 改：<Toaster />
    └── trips/[tripId]/page.tsx ← 改：排進去、儲存、出錯 → 通知；儲存成功 → 彩帶
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 什麼時候跳通知 | 幾乎每個動作都跳 | 看得到的不跳；看不到的、出錯的才跳 |
| 通知長相 | 深灰底白字，在上方 | 站名藍底白字，在下方（不跟導覽列混在一起） |
| 彩帶 | 彩虹色，搜尋頁和按鈕上都有 | 只在「儲存成功」噴，用這一天的路線色；減少動態效果的人不噴 |
| 彩帶怎麼載入 | 用 `import("canvas-confetti")` 等用到才載入 | 一般的 `import`（套件很小，而且只有編輯頁用） |
| 錯誤訊息 | 有的跳通知、有的寫在畫面上 | 「做某件事」失敗一律跳通知；「整頁打不開」才寫在畫面上 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 什麼通知都沒有 | `providers.tsx` 沒放 `<Toaster />`，`toast()` 呼叫了卻沒地方顯示 | 步驟 54 ③ |
| `Module not found: Can't resolve 'react-hot-toast'` | 套件沒裝到 `frontend` 資料夾，或 `npm run dev` 還沒發現新套件 | 在 `frontend` 資料夾再裝一次；`Ctrl + C` 重開 |
| `Could not find a declaration file for module 'canvas-confetti'` | 少裝 `@types/canvas-confetti` | 步驟 53 第二行 |
| `Cannot find name 'error'` | 刪了 `const error = ...`，畫面上的 `{error && ...}` 還在 | 步驟 56 ⑤ |
| 儲存失敗和「已儲存」兩則疊在一起 | 少了 `{ id: "save-day" }` | 步驟 56 ②：兩個地方都要加 |
| 通知的圓圈是綠色 | `iconTheme` 沒寫，用了 react-hot-toast 預設的綠色 | 步驟 54 ③ |

### 📌 這一段的 3 個重點

1. **看得到的不用通知，看不到的、出錯的一定通知**。通知太多，使用者就不看了。
2. **`<Toaster />` 放在最外層一次**，各頁用 `toast.success()`、`toast.error()`；同一個 `id` 的通知會互相取代。
3. **彩帶只回應你的動作**：儲存成功才噴，用這一天的路線色，「減少動態效果」的人不噴。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼「刪掉一站」不跳通知，「排到第 N 天」卻要跳？
2. `<Toaster />` 為什麼放在 `providers.tsx`，不放在編輯頁？
3. 儲存的兩則通知為什麼都要加 `{ id: "save-day" }`？
4. 編輯頁上方的紅色錯誤框為什麼拿掉了？「找不到行程」的那個為什麼沒拿掉？

<details>
<summary>點開看解答</summary>

1. 刪掉一站，那一站就在你按的地方消失，結果就在眼前。排到第 N 天，按鈕在左邊的景點池，結果出現在右邊的每日行程；手機上每日行程在景點池下面，根本看不到。看得到的再跳通知是多餘的，通知一多，重要的反而沒人看。
2. 首頁也要用（加入景點出錯）。放在編輯頁的話，首頁呼叫 `toast.error()` 不會出現任何東西。放在最外層的 `providers.tsx`，每一頁都共用同一個，跟 `QueryClientProvider` 一樣。
3. 儲存失敗後馬上改好再存，沒有 `id` 的話，「離開時間比抵達時間早」還沒消失，「已儲存」又跳出來，兩則疊在一起很矛盾。同一個 `id` 的話，新的直接換掉舊的。連按兩次都失敗也只會有一則。
4. 那個框在頁面最上面，你在下面的每日行程按儲存失敗了，錯誤出現在你看不到的地方。改成通知，不管捲到哪都看得到。「找不到行程」是整頁都打不開，畫面上只有那一句，本來就在眼前，不用改。

</details>

#### 你的實作紀錄（2026-11-25）

- 三個套件都裝好了，版本跟教材一樣：`react-hot-toast` 2.6.1、`canvas-confetti` 1.9.4、`@types/canvas-confetti` 1.9.0。
- 4 個檔都正確：`confetti.ts` 跟教材一模一樣；`providers.tsx` 只差編輯器自動換行和一個空行；編輯頁、首頁各少一個空行。型別檢查、lint 都通過。
- 把你的檔案複製到 scratch，接上 `pretest14` 看：「排到第 1 天」跳通知、刪掉一站不跳、儲存失敗紅色通知沒彩帶、改好再存「已儲存」直接取代紅色那則並噴紅色彩帶、減少動態效果時不噴、手機寬度不會左右捲，沒有錯誤。

---

## 第 5 段下：進場、離場動畫

5 上做了「通知」和「彩帶」，這一段讓畫面上的東西**出現、消失時有動畫**，不會一下子跳掉：

| 哪裡 | 什麼時候動 | 怎麼動 |
|---|---|---|
| 景點池的每一列 | 移除一個景點；用 Google 搜尋加進來 | 縮回去／長出來 |
| 「有變更還沒儲存」看板 | 開始改東西；儲存、取消 | 長出來／收起來 |
| 時間選單 | 打開、關起來 | 淡入、往上浮 8px／反過來 |

### 開始前的測試結果（2026-11-25）

一樣在 scratch 用 `pretest14` 測，**你的資料一筆都沒動**。

- **剛打開編輯頁**：景點池每一列一開始就是完整的高度，**沒有**一列一列長出來。動畫只回應你的動作。
- **移除「九份老街」**：那一列的高度 73 → 50 → 34 → 15 → 6px，然後才從畫面上拿掉，大約 0.2 秒。
- **用 Google 搜尋框把「九份老街」加回來**：那一列從 2px 長到 72px。
- **改一個交通方式**：深藍看板從 3px 長到 80px；按「取消」→ 縮回 5px 再拿掉。
- **時間選單**：打開時透明度 0 → 1、位置從下面 8px 浮到 0；按 `Esc` 關掉時反過來，播完才拿掉。
- **開「減少動態效果」**：時間選單只剩淡入，沒有位移。
- 型別檢查、lint 都通過，主控台沒有錯誤。

### 1. 學到的觀念

#### 為什麼 React 自己做不到「消失的動畫」

```tsx
{open && <div>選單</div>}
```

`open` 一變成 `false`，React 就**馬上**把 `<div>` 從畫面上拿掉。CSS 的 `transition` 要元素還在才能動，元素已經不在了，什麼動畫都來不及播。

`motion` 的 `<AnimatePresence>` 解決這件事：裡面的東西要被拿掉時，它先攔下來，播完 `exit` 的動畫，**再**真的拿掉。

```tsx
<AnimatePresence>
  {open && (
    <motion.div
      initial={{ opacity: 0, y: 8 }} // 出現前：透明、在下面 8px
      animate={{ opacity: 1, y: 0 }} // 出現後：看得到、在原位
      exit={{ opacity: 0, y: 8 }} // 拿掉前：變回透明、往下 8px
    >
      選單
    </motion.div>
  )}
</AnimatePresence>
```

- `motion.div`、`motion.li`：會動的 `<div>`、`<li>`，其他用法跟原本一樣，`className`、`role` 都照寫。
- `initial`：剛出現時的樣子。`animate`：要動到的樣子。`exit`：被拿掉之前要動到的樣子。
- 清單（景點池）裡每一個 `motion.li` 都要有 `key`：`AnimatePresence` 靠 `key` 知道「誰不見了」，才知道要對哪一列播 `exit`。

#### `initial={false}`：剛打開頁面時不要播

```tsx
<AnimatePresence initial={false}>
```

沒寫的話，剛打開編輯頁時，景點池 8 列會一起從 0 長出來。第 9 課開頭說過：「只有首頁的路線會自己動，其他動畫都是回應你的動作」。打開頁面不算你對景點池做了什麼，所以第一次不播；之後加入、移除才動。

#### 高度從 0 長到 `"auto"`

```tsx
initial={{ height: 0, opacity: 0 }}
animate={{ height: "auto", opacity: 1 }}
```

CSS 沒辦法從 `height: 0` 動到 `height: auto`（瀏覽器不知道中間要怎麼算）。`motion` 會先量好這一列真正的高度，再一格一格動過去。

兩個要配合的地方：

- `overflow-hidden`：高度還很小的時候，裡面的東西不要露出來。
- **留白放在裡面一層**：`py-3`（上下留白）原本在 `<li>` 上，現在搬到裡面的 `<div>`。留白如果在外層，高度縮成 0 之後還剩 24px 的留白，最後會「跳」一下才消失。草稿看板的 `mb-5` 也是同樣的原因，搬到裡面一層。

#### 每日行程的車站為什麼不做

車站可以拖拉，拖拉的時候 dnd-kit 一直在改那一站的 `transform`（往上、往下移）。`motion` 做動畫也是改 `transform`。兩個套件同時改同一個東西，會互相蓋掉，拖拉時就會亂跳。

要做也不是不行，但要多包一層、小心分工，這一段先不做。**兩個套件搶同一個屬性**是很常見的問題，遇到動畫怪怪的時候，可以先想想是不是這個原因。

#### `MotionConfig`：動畫的總開關

```tsx
<MotionConfig reducedMotion="user">{children}</MotionConfig>
```

放在最外層的 `providers.tsx`，整個網站的 `motion` 動畫都聽它的。`reducedMotion="user"` 的意思是：照使用者系統的「減少動態效果」設定，開了的話，**位移**（`y`、縮放）就不做，只留淡入淡出、高度變化。

到這裡，「減少動態效果」已經在三個地方照顧到了：

| 哪裡 | 怎麼做 |
|---|---|
| 首頁的路線（第 2 段） | CSS 的 `@media (prefers-reduced-motion: reduce)` |
| 存檔彩帶（第 5 段上） | `canvas-confetti` 的 `disableForReducedMotion: true` |
| 進場、離場動畫（這一段） | `motion` 的 `MotionConfig reducedMotion="user"` |

### 2. 實作步驟

這一段**只改前端**，共 3 個檔，加上裝一個套件。

#### 步驟 59：裝 `motion`

在 `frontend` 資料夾輸入：

```bash
npm install motion@14.12.0
```

- `motion` 就是以前的 `framer-motion`，改了名字。原專案裝的是 `framer-motion`，用法幾乎一樣。
- 為什麼不用最新版？`motion` 差不多每兩三天出一版，最新的 14.14.0 才出來 12 天。我們用出來兩週以上的 14.12.0：有問題的話，通常一兩週內就會被發現。

#### 步驟 60：`app/providers.tsx` 改兩個地方

**① import** 多一行（`import { useState } ...` 的上面）：

```tsx
import { MotionConfig } from "motion/react";
```

**② `{children}`** 那一行換成：

```tsx
      {/* 動畫的總開關：系統設定了「減少動態效果」的人，就不做位移的動畫 */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
```

`<Toaster />` 和 `<ReactQueryDevtools />` 不用包進去：它們不是用 `motion` 做動畫。

#### 步驟 61：`app/components/TimePopover.tsx` 改兩個地方

**① import** 多一行（`import { useEffect, useRef, useState } ...` 的上面）：

```tsx
import { AnimatePresence, motion } from "motion/react";
```

**② 最後的 `return (...)`** 整段換掉：

```tsx
  return (
    <div ref={boxRef} className="sm:relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={`${label}時間`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="rounded-md border border-rule bg-board px-2 py-0.5 font-num font-bold hover:border-ink"
      >
        {/* 只顯示「時:分」；還沒填就顯示 --:-- */}
        {value ? value.slice(0, 5) : <span className="text-ink-2">--:--</span>}
      </button>

      {/* AnimatePresence：選單被拿掉（關起來）時，先播完 exit 的動畫再拿掉 */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={`選擇${label}時間`}
            // 打開：從下面 8px、透明，浮上來；關起來：反過來
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            // 手機：從畫面最下面滑出來，整個寬度（不會超出螢幕）
            // 電腦（sm 以上）：掛在按鈕下面，寬 16rem
            className="fixed inset-x-0 bottom-0 z-30 rounded-t-md border border-rule bg-board p-4 shadow-lg sm:absolute sm:inset-x-auto sm:bottom-auto sm:top-full sm:left-0 sm:mt-1 sm:w-64 sm:rounded-md sm:p-3"
          >
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold">{label}時間</p>
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
                className="text-sm text-ink-2 hover:text-[#E5302F]"
              >
                清除
              </button>
            </div>

            <p className="mb-1 text-xs text-ink-2">時</p>
            <div className="grid grid-cols-6 gap-1">
              {HOURS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => pickHour(h)}
                  aria-pressed={h === hour}
                  className={`rounded py-1 font-num text-sm font-bold ${
                    h === hour ? "bg-ink text-white" : "hover:bg-platform"
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>

            <p className="mt-3 mb-1 text-xs text-ink-2">分</p>
            <div className="grid grid-cols-6 gap-1">
              {MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => pickMinute(m)}
                  aria-pressed={m === minute}
                  className={`rounded py-1 font-num text-sm font-bold ${
                    m === minute ? "bg-ink text-white" : "hover:bg-platform"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
```

跟原本比：

- `{open && ( <div ...> )}` 外面多包一層 `<AnimatePresence>`。
- `<div role="dialog" ...>` 換成 `<motion.div ...>`，多了 `initial`、`animate`、`exit`、`transition` 四行。
- 裡面的「時」「分」格子都沒變，只是因為多包了一層，每一行都往右縮排了。

#### 步驟 62：編輯頁 `app/trips/[tripId]/page.tsx` 改三個地方

**① import** 多一行（`import { useState } from "react";` 的上面）：

```tsx
import { AnimatePresence, motion } from "motion/react";
```

**② 景點池的清單**：從 `{/* 一列一個景點，中間用細線隔開，像站名表 */}` 到下面的 `</ul>`，整段換成：

```tsx
          {/* 一列一個景點，中間用細線隔開，像站名表 */}
          <ul>
            {/* initial={false}：剛打開頁面時不播，只有加入、移除景點時才動 */}
            <AnimatePresence initial={false}>
              {placesQuery.data?.map((place) => {
                const day = scheduledDay.get(place.id); // 排在第幾天；還沒排是 undefined
                return (
                  <motion.li
                    key={place.id}
                    // 加進來：從 0 高度長出來；移除：縮回 0 高度、變透明，再拿掉
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden border-b border-rule last:border-b-0"
                  >
                    {/* 上下的留白放在裡面這一層：高度縮成 0 時，留白也一起縮掉 */}
                    <div className="flex items-center gap-3 py-3">
                      <PlaceThumb
                        destinationId={place.id}
                        name={place.place_name}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="leading-snug font-bold">
                          {place.place_name}
                        </p>
                        <p className="text-xs text-ink-2">{place.city_name}</p>
                      </div>
                      {day ? (
                        // 已經排了：顯示那一天的路線標誌
                        <span title={`排在第 ${day} 天`}>
                          <DayBadge day={day} />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addItem.mutate(place.id)}
                          disabled={dirty || addItem.isPending}
                          className="shrink-0 rounded-full border-2 border-ink px-3 py-0.5 text-xs font-bold hover:bg-ink hover:text-white disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
                        >
                          排到第 {activeDay} 天
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleRemovePlace(place.id, place.place_name)
                        }
                        disabled={dirty}
                        title="從景點池移除"
                        className="px-1 text-ink-2 hover:text-[#E5302F] disabled:opacity-30 disabled:hover:text-ink-2"
                      >
                        ✕
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
```

跟原本比：

- `{placesQuery.data?.map(...)}` 外面多包一層 `<AnimatePresence initial={false}>`。
- `<li>` 換成 `<motion.li>`，`className` 只留 `overflow-hidden border-b border-rule last:border-b-0`。
- 原本 `<li>` 上的 `flex items-center gap-3 py-3`，搬到裡面新的一層 `<div>`。
- 照片、名字、路線標誌、按鈕、✕ 都沒變。

**③ 草稿看板**：從 `{/* 有草稿才出現：像車站的電子看板，深藍底白字 */}` 到那一段的 `)}` 為止（下面是 `{itineraryQuery.isPending && (`），整段換成：

```tsx
          {/* 有草稿才出現：像車站的電子看板，深藍底白字。出現時往下長出來，存好或取消時收起來 */}
          <AnimatePresence>
            {dirty && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mb-5 flex flex-wrap items-center gap-3 rounded-md bg-ink p-3 text-sm text-white">
                  <div className="flex-1">
                    <p className="font-bold">第 {activeDay} 天有變更還沒儲存</p>
                    <p className="text-xs text-white/70">
                      儲存或取消之後，才能新增、刪除景點
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={discardDraft}
                    disabled={saveDay.isPending}
                    className="rounded-full border border-white/60 px-3 py-1 font-bold hover:bg-white hover:text-ink disabled:opacity-50"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => saveDay.mutate(dayItems)}
                    disabled={saveDay.isPending}
                    className="rounded-full bg-white px-4 py-1 font-bold text-ink hover:bg-white/85 disabled:opacity-50"
                  >
                    {saveDay.isPending ? "儲存中…" : "儲存"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
```

跟原本比：外面多包 `<AnimatePresence>` 和一層 `<motion.div className="overflow-hidden">`，原本的深藍看板（`mb-5 flex ...`）整個放在裡面，內容沒變。

#### 步驟 63：測試

確認前後端都在跑，打開一個行程的編輯頁。

**① 剛打開不動**

重新整理編輯頁 → 景點池直接是完整的樣子，沒有一列一列長出來。

**② 景點池**

1. 按某一個景點的 ✕ → 那一列縮起來再消失，下面的往上補。（已經排進行程的會先問你確不確定。）
2. 在景點池的搜尋框找回那個景點、點它 → 那一列從 0 長出來。

**③ 草稿看板**

1. 改一個交通方式 → 深藍看板從上面長出來，下面的路線被往下推。
2. 按「取消」→ 看板收起來。
3. 再改一次、按「儲存」→ 看板收起來，同時跳出「已儲存」和彩帶（5 上做的）。

**④ 時間選單**

打開 → 淡入、往上浮一點；按 `Esc` 或點外面 → 淡出。

**⑤ 減少動態效果**

`Cmd + Shift + P` → `reduced` → **Emulate CSS prefers-reduced-motion: reduce** → 打開時間選單 → 只有淡入，沒有往上浮。測完選 **Do not emulate** 改回來。

### 3. 這一段結束後的資料夾

```
frontend/
├── package.json               ← 改：多了 motion
└── app/
    ├── components/
    │   └── TimePopover.tsx    ← 改：打開、關起來有動畫
    ├── providers.tsx          ← 改：<MotionConfig reducedMotion="user">
    └── trips/[tripId]/page.tsx ← 改：景點池、草稿看板有進場離場動畫
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 套件 | `framer-motion` | `motion`（同一個，改名了） |
| 什麼時候動 | 很多地方一打開頁面就動（例如搜尋結果卡片一張一張浮上來，每張多等 0.5 秒） | 只在你加入、移除、打開、關起來的時候動；剛打開頁面不動（`initial={false}`） |
| 減少動態效果 | 沒有處理 | `MotionConfig reducedMotion="user"` |
| 可以拖拉的清單 | — | 不做動畫，避免跟 dnd-kit 搶 `transform` |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `Module not found: Can't resolve 'motion/react'` | 沒裝 `motion`，或裝成 `framer-motion` | 步驟 59；import 要寫 `"motion/react"` |
| 消失的時候沒有動畫，一下子就不見了 | 少了 `<AnimatePresence>`，或 `{open && ...}` 寫在 `AnimatePresence` 外面 | `AnimatePresence` 要包在 `{open && (...)}` 的**外面** |
| 景點池只有加入有動畫，移除沒有 | `motion.li` 少了 `key`，或 `key` 用了 `index` | `key={place.id}`：AnimatePresence 靠 `key` 認出誰不見了 |
| 剛打開頁面，景點池一列一列長出來 | 少了 `initial={false}` | `<AnimatePresence initial={false}>` |
| 縮到最後「跳」一下才消失 | `py-3` 還留在 `motion.li` 上，沒搬到裡面的 `<div>` | 對照步驟 62 ② |
| 縮起來的時候，裡面的字露出來疊在下一列上 | `motion.li` 少了 `overflow-hidden` | 對照步驟 62 ② |

### 📌 這一段的 3 個重點

1. **消失的動畫要靠 `AnimatePresence`**：它先攔下要被拿掉的東西，播完 `exit` 再拿掉；清單裡每一個都要有 `key`。
2. **只回應動作**：`initial={false}` 讓剛打開頁面時不播；`MotionConfig reducedMotion="user"` 照顧「減少動態效果」的人。
3. **兩個套件不要搶同一個屬性**：可以拖拉的車站不做動畫，因為 dnd-kit 和 `motion` 都要改 `transform`。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. `{open && <div>...</div>}` 為什麼沒辦法做「關起來的動畫」？
2. 景點池的 `<AnimatePresence>` 為什麼要加 `initial={false}`？
3. `py-3` 為什麼要從 `motion.li` 搬到裡面的 `<div>`？
4. 每日行程的車站為什麼這一段不做進場、離場動畫？

<details>
<summary>點開看解答</summary>

1. `open` 一變成 `false`，React 馬上把 `<div>` 從畫面拿掉。動畫要東西還在才能播，已經不在了就來不及。`AnimatePresence` 會先攔下來，播完 `exit` 的動畫才真的拿掉。
2. 沒加的話，剛打開編輯頁，景點池每一列都會從 0 長出來。這不是回應你的動作，只是在等畫面動完，看久了會覺得慢、很煩。加了以後，只有你加入、移除景點時才動。
3. `motion` 是把 `motion.li` 的**高度**從真正的高度縮到 0。如果 `py-3` 在 `motion.li` 上，高度變 0 時上下還各有 12px 的留白撐著，最後一刻才突然消失，看起來會「跳」一下。放在裡面那層，留白也在被縮的範圍裡，會一起縮掉。
4. 車站可以拖拉，dnd-kit 拖拉時一直在改那一站的 `transform`；`motion` 做動畫也要改 `transform`。兩個同時改，會互相蓋掉，拖的時候就會亂跳。要做的話得多包一層、分好誰管什麼，這一段先不做。

</details>

#### 你的實作紀錄（2026-11-25）

- `motion` 裝好了，版本 14.12.0。
- 3 個檔都正確：`providers.tsx`、編輯頁跟教材一模一樣；`TimePopover.tsx` 只少了 `"use client";` 下面的空行。型別檢查、lint 都通過。
- 把你的檔案複製到 scratch，接上 `pretest14` 看：
  - 剛打開編輯頁，景點池沒有長出來的動畫。
  - 移除「九份老街」72 → 46 → 13 → 4px 再消失；用 Google 搜尋加回來 0 → 72px。
  - 草稿看板出現 3 → 80px、取消後收回去。
  - 時間選單打開、關掉都有淡入淡出和 8px 的位移；開「減少動態效果」只剩淡入。
  - 5 上的通知、彩帶也還正常。沒有錯誤。

---

## 第 6 段：乘車指南（導覽）

第一次打開編輯頁的人，不知道景點池、分頁、拖拉、分享各在哪裡。這一段做一個**乘車指南**：畫面變暗，一次亮一塊，旁邊的深藍色小看板說明這一塊在做什麼，按「下一站」換下一塊。

| 站 | 亮哪一塊 | 說什麼 |
|---|---|---|
| 1 | 景點池 | 想去的地方先放這裡，按「排到第幾天」排進路線 |
| 2 | 每一天的分頁 | 一天一條路線、一個顏色，地圖的圖釘也是這個顏色 |
| 3 | 這一天的每一站 | 拖拉換順序、選時間、選交通方式，改完按「儲存」 |
| 4 | 分享 | 產生連結，拿到的人只能看 |
| 5 | 「乘車指南」按鈕 | 忘了怎麼用，隨時按這裡再看一次 |

- **只有第一次會自己跳出來**，看過一次就記在瀏覽器裡。
- 標題右邊多一個「乘車指南」按鈕，**隨時可以再看**（原專案看過就沒辦法再看了）。

### 開始前的測試結果（2026-11-25）

一樣在 scratch 用 `pretest14` 測，**你的資料一筆都沒動**。

- **第一次打開編輯頁**：0.3 秒後自己開始，亮的是景點池，下面寫「1 / 5」。畫面上只有一個指南（沒有重複跳兩個）。
- **一站一站按「下一站」**：分頁 → 這一天的每一站 → 分享 → 「乘車指南」按鈕。最後一站的按鈕變成「開始排行程」，按下去就關掉，瀏覽器記下 `seen-edit-tour = yes`。
- **重新整理**：不會再跳。
- **按「乘車指南」**：再出現一次。按鍵盤 `→` 換到下一站；按 `Esc` 關掉。
- **導覽中點「排到第 1 天」**：沒反應，行程沒有多一站（亮起來的那一塊只能看）。
- **還沒排景點的那一天（第 3 天）**：第 3 站亮的是「這一天還沒有排景點」那句話。
- **導覽開著的時候按瀏覽器的「上一頁」**：回到「我的行程」，深藍遮罩跟著消失，按鈕都按得到。
- **手機寬度（390px）**：5 站的看板都在畫面裡面，沒有左右捲動。
- **開「減少動態效果」**：看板直接出現，沒有淡入。
- 型別檢查、lint 都通過，主控台沒有新的錯誤。

另外做了兩個**對照實驗**，證明下面「兩個清理」真的需要：

| 拿掉哪一行 | 做什麼 | 結果 |
|---|---|---|
| 離開頁面時關掉導覽（`tourRef.current?.destroy()`） | 導覽開著時按「上一頁」 | 「我的行程」頁上還蓋著深藍遮罩和第 1 站的看板，**整頁的按鈕都按不到** |
| 取消計時器（`clearTimeout(timer)`） | 從「我的行程」點進編輯頁，0.3 秒內按「上一頁」 | 已經回到「我的行程」了，導覽才跳出來 |

### 1. 學到的觀念

#### driver.js 在做什麼

`driver.js` 做三件事：

1. 整個畫面蓋上一層半透明的**遮罩**。
2. 遮罩在要介紹的那一塊**挖一個洞**，那一塊就像「亮起來」。
3. 洞的旁邊放一個**小看板**（標題、說明、上一站／下一站）。

你只要給它一串「站」：

```ts
driver({
  steps: [
    { element: '[data-tour="pool"]', popover: { title: "景點池…", description: "…" } },
    { element: '[data-tour="days"]', popover: { title: "一天一條路線", description: "…" } },
    // …
  ],
});
```

`element` 是「要亮哪一塊」，寫法跟 CSS 選擇器一樣：`'[data-tour="pool"]'` 就是「有 `data-tour="pool"` 的那個元素」。名字打錯、找不到的話，driver.js 會把看板放在**畫面正中間**，什麼都沒亮（測過）。

#### 為什麼用 `data-tour`，不用 `className` 或 `id`

```tsx
<section className="rounded-md border border-rule bg-board p-5" data-tour="pool">
```

- `className` 是給**樣式**用的。哪天你把 `p-5` 改成 `p-4`，導覽就找不到了，而且你改樣式時根本不會想到導覽。
- `id` 一頁只能有一個，名字也可能跟別的東西撞到。
- `data-` 開頭的屬性是**自己取名的標籤**，瀏覽器不會拿它做任何事。寫 `data-tour`，以後看到的人一眼就知道「這是給導覽用的，不要亂刪」。

#### 只跳一次：記在 localStorage

第 8 課（匿名行程）用過 `localStorage`：存在**這台電腦這個瀏覽器**的小抽屜，重新整理、關掉再開都還在。

```ts
function hasSeenTour() {
  try {
    return localStorage.getItem(SEEN_KEY) === "yes";
  } catch {
    return true; // 抽屜打不開（瀏覽器擋掉了）：當作看過，不要每次都跳出來
  }
}
```

- 為什麼包 `try`：有些瀏覽器設定（例如封鎖網站資料）會讓 `localStorage` 一碰就**丟錯誤**。沒包的話，整個編輯頁會壞掉。第 8 課的 `anonTrips.ts` 也是這樣包的。
- 什麼時候記「看過了」：`onDestroyed: markTourSeen`。導覽**關掉之後** driver.js 會呼叫它，不管是走完、按 ✕、按 `Esc`、還是點旁邊暗掉的地方，都算看過。
- 換一台電腦、換一個瀏覽器，就會再看到一次。導覽不是什麼重要資料，這樣剛好。

#### useEffect 開了東西，就要記得收

```tsx
// 第一次來：等一下下再開始
useEffect(() => {
  if (!ready || hasSeenTour()) return;
  const timer = setTimeout(() => { … }, 300);
  return () => clearTimeout(timer); // 還沒開始就離開：取消
}, [ready]);

// 離開這一頁時，導覽還開著：關掉
useEffect(() => {
  return () => tourRef.current?.destroy();
}, []);
```

`return () => ...` 是 useEffect 的**清理**：元件要從畫面上拿掉（例如換頁）時會執行。這不是新東西，你已經寫過三次了：

| 哪裡 | 開了什麼 | 清理 |
|---|---|---|
| 第 5 課 搜尋頁 | SSE 連線 | `es.close()` |
| 第 9 課第 3 段 照片 | `IntersectionObserver` | `observer.disconnect()` |
| 第 9 課第 4 段下 時間選單 | `document` 上的事件 | `removeEventListener(...)` |
| **這一段** | 計時器、導覽 | `clearTimeout(timer)`、`tour.destroy()` |

為什麼導覽特別需要收：driver.js 的遮罩和看板**不是 React 畫的**，是它自己直接加在網頁最外層的。React 換頁時只會拿掉自己畫的東西，driver.js 的遮罩會留下來，蓋住下一頁（上面的對照實驗）。

#### useRef：記住東西，但不重畫畫面

```tsx
const tourRef = useRef<Driver | null>(null);
```

時間選單（第 4 段下）用 `useRef` 記住**畫面上的元素**（按鈕、外框）。這裡記住的是**正在跑的導覽**。

- 用 `useState` 記的話，每次改都會重畫整個元件，但導覽換站跟畫面要不要重畫一點關係都沒有。
- 用一般的變數（`let tour`）的話，元件每畫一次就重來一次，離開頁面時就找不到「剛剛那一個」了。

`useRef` 剛好介於中間：一直記得，改它也不會重畫。

#### 套件自己的樣式，怎麼蓋過去

driver.js 有自己的 CSS（`driver.js/dist/driver.css`），看板是白底黑字。我們要改成深藍站牌：

1. **給看板取一個自己的名字**：`popoverClass: "route-guide"`，看板就會多一個 `route-guide` class。
2. **選得比它更準**：driver.js 寫 `.driver-popover { background-color: #fff }`，一個 class。我們寫 `.driver-popover.route-guide`，**兩個 class**（同一個元素同時有這兩個），比較「準」，瀏覽器聽我們的。

如果只寫 `.route-guide`，跟 `.driver-popover` 一樣準，那就看誰比較晚載入。測過：driver.js 的 CSS 比 `globals.css` **晚**載入，所以我們會輸，看板還是白的。

`{ }` 裡面還可以再寫規則，只管這個看板**裡面**的東西：

```css
.driver-popover.route-guide {
  @apply bg-ink text-white …;

  .driver-popover-title {
    @apply text-lg font-black;
  }
}
```

裡面那條等於 `.driver-popover.route-guide .driver-popover-title`。`@apply` 跟第 4 段中的 `@utility field` 一樣，直接用 Tailwind 的 class 名字，顏色、字型都跟網站其他地方一致。

#### 小箭頭是用邊框畫的

看板旁邊指向亮起來那一塊的小三角形，其實是一個**寬高 0、四邊都有粗邊框**的方塊。四個邊框裡只有一邊有顏色，其他三邊透明，看起來就是一個三角形。看板在左邊時，箭頭朝右，有顏色的是「左邊框」……所以要把四個方向的那一邊都換成站名藍。

#### 一些小地方

- `disableActiveInteraction: true`：導覽中，亮起來的那一塊**只能看、不能按**。不然在第 1 站順手按了「排到第 1 天」，行程就真的多一站了；景點池沒景點時，裡面還有一個「搜尋頁」連結，按了會換頁。
- `animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches`：開了「減少動態效果」的人不要淡入淡出。這是第 4 個照顧到這件事的地方：

  | 哪裡 | 怎麼做 |
  |---|---|
  | 首頁的路線（第 2 段） | CSS 的 `@media (prefers-reduced-motion: reduce)` |
  | 存檔彩帶（第 5 段上） | `disableForReducedMotion: true` |
  | 進場、離場動畫（第 5 段下） | `MotionConfig reducedMotion="user"` |
  | 乘車指南（這一段） | `animate: false` |

- **鍵盤**：driver.js 自己就會處理：`←` `→` 換站、`Esc` 關掉、`Tab` 只在看板的按鈕之間移動。我們只補了一件事：網站的藍色焦點框在深藍底上看不到，看板裡的按鈕換成**白框**。
- **只放自己寫的字**：driver.js 把 `title`、`description` 當成 HTML 放進去。我們寫死的說明沒問題；但不要把使用者輸入的東西（例如行程名稱）放進去，有人在名稱裡寫 HTML 的話，會被當成網頁的一部分執行。

### 2. 實作步驟

這一段**只改前端**：新增 1 個檔、改 2 個檔，加上裝一個套件。

#### 步驟 64：裝 `driver.js`

在 `frontend` 資料夾輸入：

```bash
npm install driver.js@1.10.2
```

為什麼不用最新版：1.11.0（17 天前）改了很多東西，之後 5 天內又連出 1.12.0、1.12.1、1.13.0、1.14.0，看起來還在修。1.10.2 已經 5 週沒有再改，比較穩。原專案用的是更舊的 1.4，用法一樣。

#### 步驟 65：新增 `app/components/EditTour.tsx`

```tsx
"use client";

import { driver, type Driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useEffect, useRef } from "react";

// 看過導覽了沒，記在瀏覽器的抽屜（localStorage）裡
const SEEN_KEY = "seen-edit-tour";

function hasSeenTour() {
  try {
    return localStorage.getItem(SEEN_KEY) === "yes";
  } catch {
    return true; // 抽屜打不開（瀏覽器擋掉了）：當作看過，不要每次都跳出來
  }
}

function markTourSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "yes");
  } catch {
    // 記不起來就算了，頂多下次再看一次
  }
}

// 乘車指南的每一站。element 用 data-tour 找：編輯頁上寫了 data-tour="pool" 的那一塊，就是第 1 站
function createTour(): Driver {
  return driver({
    steps: [
      {
        element: '[data-tour="pool"]',
        popover: {
          title: "景點池：想去的地方先放這裡",
          description:
            "搜尋頁加進來的景點都在這裡，也可以用上面的框直接找 Google。按「排到第幾天」，就排進那一天的路線。",
        },
      },
      {
        element: '[data-tour="days"]',
        popover: {
          title: "一天一條路線",
          description:
            "每一天有自己的顏色，地圖上的圖釘也是這個顏色。點一下就換到那一天。",
        },
      },
      {
        element: '[data-tour="route"]',
        popover: {
          title: "排順序、填時間",
          description:
            "按住 ⠿ 上下拖，換順序；點「抵達」「離開」選時間；兩站中間選怎麼去。改完會出現深藍色的看板，按「儲存」才算數。",
        },
      },
      {
        element: '[data-tour="share"]',
        popover: {
          title: "分享給旅伴",
          description: "產生一個連結傳給別人，拿到的人只能看、不能改。",
        },
      },
      {
        element: '[data-tour="guide"]',
        popover: {
          title: "忘了怎麼用？",
          description: "隨時按這裡，再看一次乘車指南。",
        },
      },
    ],
    showProgress: true,
    progressText: "{{current}} / {{total}}",
    nextBtnText: "下一站",
    prevBtnText: "上一站",
    doneBtnText: "開始排行程",
    popoverClass: "route-guide", // globals.css 用這個名字換成站牌的樣子
    overlayColor: "#13294B", // 遮罩用站名藍，不用預設的黑色
    overlayOpacity: 0.55,
    stageRadius: 6,
    disableActiveInteraction: true, // 導覽中，亮起來的那一塊只能看，不能按
    // 系統設定了「減少動態效果」：不要淡入淡出
    animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    onDestroyed: markTourSeen, // 走完、按 ✕、按 Esc 都算看過
  });
}

// 編輯頁右上角的「乘車指南」按鈕。第一次來的人，資料都到了就自己開始
export default function EditTour({ ready }: { ready: boolean }) {
  // 正在跑的導覽。用 useRef 記著：改它不會重畫畫面，離開這一頁時才找得到它
  const tourRef = useRef<Driver | null>(null);

  function start() {
    tourRef.current?.destroy(); // 已經有一個在跑，先關掉
    tourRef.current = createTour();
    tourRef.current.drive();
  }

  // 第一次來：等景點池和行程都載入好，再等 0.3 秒讓畫面排好，才開始
  useEffect(() => {
    if (!ready || hasSeenTour()) return;
    const timer = setTimeout(() => {
      tourRef.current = createTour();
      tourRef.current.drive();
    }, 300);
    return () => clearTimeout(timer); // 還沒開始就離開：取消
  }, [ready]);

  // 離開這一頁（例如按瀏覽器的上一頁）時導覽還開著：關掉，不然深藍遮罩會留到下一頁
  useEffect(() => {
    return () => tourRef.current?.destroy();
  }, []);

  return (
    <button
      type="button"
      onClick={start}
      data-tour="guide"
      className="shrink-0 rounded-full border-2 border-ink px-4 py-1 text-sm font-bold hover:bg-ink hover:text-white"
    >
      乘車指南
    </button>
  );
}
```

幾個地方：

- `import { driver, type Driver }`：小寫的 `driver` 是「做一個導覽」的函式；大寫的 `Driver` 是它做出來的東西的**型別**。前面加 `type`，跟編輯頁 `import { ..., type DragEndEvent } from "@dnd-kit/core"` 一樣。
- `import "driver.js/dist/driver.css";`：把 driver.js 的樣式載進來。沒有這行，遮罩和看板會完全沒有樣式、亂掉。
- `createTour`、`hasSeenTour`、`markTourSeen` 寫在元件**外面**：它們不需要 props 或 state，放外面就不會每畫一次重做一次，useEffect 也不用把它們列進 `[ ]`。
- `"{{current}} / {{total}}"`：driver.js 會把 `{{current}}` 換成第幾站、`{{total}}` 換成總共幾站。
- 為什麼按鈕和導覽放在同一個元件：編輯頁已經 400 多行了，導覽的東西全部收在這裡，編輯頁只要放一個 `<EditTour ready={...} />`。

#### 步驟 66：`app/globals.css` 最下面加這一段

```css
/* 乘車指南（driver.js）的對話框：換成深藍站牌的樣子。
   driver.js 有自己的樣式，前面多加 .route-guide，選得比它更準，才蓋得過去。
   寫在 { } 裡面的規則，只管這個對話框裡面的東西 */
.driver-popover.route-guide {
  @apply max-w-80 rounded-md bg-ink font-sans text-white shadow-lg;

  .driver-popover-title {
    @apply pr-6 text-lg leading-snug font-black;
  }
  .driver-popover-description {
    @apply mt-2 leading-relaxed text-white/85;
  }
  .driver-popover-progress-text {
    @apply font-num text-sm font-bold text-white/70;
  }
  .driver-popover-footer-btn {
    @apply rounded-full border border-white/60 bg-transparent px-3 py-1 text-sm font-bold text-white hover:bg-white hover:text-ink;
  }
  .driver-popover-next-btn {
    @apply border-white bg-white text-ink hover:bg-white/85;
  }
  /* 用鍵盤移動時的框：深藍底上看不到藍框，換成白框 */
  button:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 2px;
  }
  .driver-popover-close-btn {
    @apply text-white/60 hover:text-white;
  }

  /* 小箭頭是用邊框畫的：朝哪一邊，那一邊的邊框就是箭頭的顏色 */
  .driver-popover-arrow-side-left {
    border-left-color: var(--color-ink);
  }
  .driver-popover-arrow-side-right {
    border-right-color: var(--color-ink);
  }
  .driver-popover-arrow-side-top {
    border-top-color: var(--color-ink);
  }
  .driver-popover-arrow-side-bottom {
    border-bottom-color: var(--color-ink);
  }
}
```

- 「下一站」是白底深藍字（主要的按鈕），「上一站」是白框（次要的），跟草稿看板的「儲存」「取消」一樣。
- `.driver-popover-title` 這些名字是 driver.js 取的，不是我們取的。要改哪一塊，就是在瀏覽器的開發者工具裡點那一塊，看它的 class 叫什麼。

#### 步驟 67：編輯頁 `app/trips/[tripId]/page.tsx` 改六個地方

都是小地方，大部分只是**加一個 `data-tour`**。

**① import** 多一行（`import DayTabs ...` 的下面）：

```tsx
import EditTour from "@/app/components/EditTour";
```

**② 最上面的標題**：`return (` 下面，這四行：

```tsx
      <h1 className="text-3xl font-black sm:text-4xl">{trip.title}</h1>
      <div className="mt-2">
        <TripMeta days={trip.days} startDate={trip.start_date} />
      </div>
```

換成：

```tsx
      {/* 標題在左，「乘車指南」按鈕在右 */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black sm:text-4xl">{trip.title}</h1>
          <div className="mt-2">
            <TripMeta days={trip.days} startDate={trip.start_date} />
          </div>
        </div>
        <EditTour ready={placesQuery.isSuccess && itineraryQuery.isSuccess} />
      </div>
```

`ready`：景點池和行程**都載入好**才算準備好。還在「載入中…」就開始的話，第 1 站、第 3 站亮的那一塊等一下還會變大小。

**③ 分享**：`<ShareBox trip={trip} />` 外面那一層加 `data-tour="share"`：

```tsx
      <div className="mt-4 mb-6" data-tour="share">
```

**④ 景點池**：`{/* 左邊：景點池 */}` 下面那個 `<section ...>` 加 `data-tour="pool"`：

```tsx
        <section
          className="rounded-md border border-rule bg-board p-5"
          data-tour="pool"
        >
```

注意：`{/* 右邊：每日行程 */}` 下面還有一個長得一模一樣的 `<section ...>`，**那個不要加**。

**⑤ 每一天的分頁**：`<DayTabs` 上面那個 `<div className="mb-5">` 加 `data-tour="days"`：

```tsx
          <div className="mb-5" data-tour="days">
```

**⑥ 這一天的每一站**：加一層 `<div data-tour="route">`，把「載入中／錯誤／還沒排景點」三句話和整個 `DndContext` 包起來。只要**加兩行**：

- 在 `{itineraryQuery.isPending && (` 的**上面**加：

  ```tsx
            {/* 乘車指南的第 3 站：這一天的每一站。還沒排景點時，亮起來的是「還沒有排景點」那句話 */}
            <div data-tour="route">
  ```

- 在 `</DndContext>` 的**下面**加：

  ```tsx
            </div>
  ```

中間那一大段**不用重打**。存檔時編輯器會自己把中間往右縮排；沒有縮排也不影響功能。

為什麼不直接加在 `<ol>` 上：這一天還沒排景點時，`<ol>` 裡面是空的、高度 0，第 3 站就會亮一條看不見的線。包在外面這一層，沒有景點時亮的就是「這一天還沒有排景點」那句話。

改完之後，這一段長這樣（中間 `SortableContext` 那些沒變，省略）：

```tsx
          {/* 乘車指南的第 3 站：這一天的每一站。還沒排景點時，亮起來的是「還沒有排景點」那句話 */}
          <div data-tour="route">
            {itineraryQuery.isPending && (
              <p className="text-sm text-ink-2">載入中…</p>
            )}
            {itineraryQuery.isError && (
              ...
            )}
            {itineraryQuery.isSuccess && dayItems.length === 0 && (
              ...
            )}
            {/* DndContext：... */}
            <DndContext
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              ...
            </DndContext>
          </div>

          {/* 地圖跟清單用同一份 dayItems：拖拉、換天，地圖都會跟著變 */}
          <div className="mt-4">
            <TripMap day={activeDay} items={dayItems} />
          </div>
```

#### 步驟 68：測試

確認前後端都在跑，登入，打開一個行程的編輯頁。

**① 第一次：自己開始**

1. 你可能之前開過編輯頁，但那時候還沒有導覽，瀏覽器沒記過，所以這次打開就會跳出來。
2. 等一下下 → 畫面變暗（帶一點深藍），景點池亮起來，旁邊是深藍色的看板，左下寫「1 / 5」。
3. 一直按「下一站」：分頁 → 這一天的每一站 → 分享 → 「乘車指南」按鈕。最後一站的按鈕是「開始排行程」，按下去就關掉。

**② 記住了**

1. 重新整理 → 不會再跳出來。
2. 打開開發者工具 → 上面的 **Application** → 左邊 **Local Storage** → `http://localhost:3000` → 有一筆 `seen-edit-tour`，值是 `yes`。

**③ 再看一次、用鍵盤**

1. 按標題右邊的「乘車指南」→ 從第 1 站重新開始。
2. 按鍵盤 `→` → 換到第 2 站；`←` → 回到第 1 站。
3. 按 `Esc` → 關掉。

**④ 導覽中按不到底下的東西**

打開乘車指南，在第 1 站點景點池裡的「排到第 N 天」→ 沒反應，行程沒有多一站。按 `Esc` 關掉。

**⑤ 還沒排景點的那一天**

切到一個還沒排景點的天（沒有的話可以跳過）→ 按「乘車指南」→ 按到第 3 站 → 亮的是「這一天還沒有排景點」那句話。

**⑥ 換頁時會收乾淨**

1. 從「我的行程」點進一個行程。
2. 按「乘車指南」，看板出現後，按瀏覽器的「上一頁」。
3. 回到「我的行程」，畫面沒有變暗，按鈕都按得到。

**⑦ 手機寬度**

開發者工具左上角的手機圖示（Toggle device toolbar）→ 選一支手機 → 按「乘車指南」走一遍 → 每一站的看板都在畫面裡面。

**⑧ 想再看一次「第一次」的樣子**

開發者工具 → Application → Local Storage → `http://localhost:3000` → 在 `seen-edit-tour` 上按右鍵 → Delete → 重新整理。

### 3. 這一段結束後的資料夾

```
frontend/
├── package.json               ← 改：多了 driver.js
└── app/
    ├── components/
    │   └── EditTour.tsx       ← 新增：乘車指南（按鈕＋第一次自己開始）
    ├── globals.css            ← 改：最下面加乘車指南的樣式
    └── trips/[tripId]/page.tsx ← 改：標題旁放 EditTour，五個地方加 data-tour
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 版本 | `driver.js` 1.4 | 1.10.2 |
| 找要亮的那一塊 | `id`，電腦版、手機版各一組（`#tour-desktop-save`、`#tour-mobile-save`），程式要判斷螢幕寬度選哪一個 | `data-tour`，手機、電腦同一個畫面，不用判斷 |
| 幾站 | 電腦 6 站、手機 7 站（多一站「展開地圖」），標題有表情符號 | 5 站，順著「放景點 → 排路線 → 分享」 |
| 看過之後 | 沒辦法再看 | 標題旁的「乘車指南」隨時可以再看 |
| 離開頁面 | 沒有關掉導覽；計時器也沒有取消 | `clearTimeout`、`destroy()` 都有收 |
| 導覽中按到底下的按鈕 | 可以按 | 不能按（`disableActiveInteraction`） |
| 看板樣式 | driver.js 預設的白底 | 深藍站牌、站名藍的遮罩 |
| 減少動態效果 | 沒有處理 | `animate: false` |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `Module not found: Can't resolve 'driver.js'` | 沒裝，或在專案最外層裝的 | 在 `frontend` 資料夾執行步驟 64 |
| 看板擠在畫面左下角，沒有箭頭，按鈕疊在一起 | 少了 `import "driver.js/dist/driver.css";`（測過） | 對照步驟 65 第 4 行 |
| 看板是白色的，不是深藍 | `popoverClass` 跟 CSS 的名字對不上（例如一邊寫 `route-guide`、一邊寫 `route_guide`）；或 CSS 只寫了 `.route-guide`，少了前面的 `.driver-popover` | 兩邊都是 `route-guide`；選擇器是 `.driver-popover.route-guide`（中間**沒有空格**） |
| 小箭頭是白色的 | 少了最下面四條箭頭的規則 | 對照步驟 66 |
| 看板出現在畫面正中間，什麼都沒亮 | `data-tour` 的名字跟 `EditTour.tsx` 裡寫的對不上 | 五個名字：`pool`、`days`、`route`、`share`、`guide` |
| 打開編輯頁沒有自己跳出來 | 瀏覽器已經記了 `seen-edit-tour`（測過一次了） | 步驟 68 ⑧ 刪掉再重新整理 |
| 每次重新整理都跳出來 | 少了 `onDestroyed: markTourSeen`，或兩個地方的 `SEEN_KEY` 不一樣 | 對照步驟 65 |
| 按「上一頁」之後，整頁變暗、什麼都按不到 | 少了第二個 `useEffect`（離開時 `destroy()`） | 對照步驟 65；按 `Esc` 可以先關掉（測過） |
| 景點池是空的時候，在第 1 站按了「搜尋頁」連結就換頁了 | 少了 `disableActiveInteraction: true` | 對照步驟 65 |
| 檔案都對（跟教材一樣），看板還是白的 | 開發伺服器的快取沒更新，送出去的還是舊的 CSS（2026-11-27 遇過） | 停掉 `npm run dev` → 刪掉 `frontend/.next` → 再 `npm run dev` |

### 📌 這一段的 3 個重點

1. **driver.js ＝ 遮罩＋亮一塊＋小看板**：每一站用 `data-tour` 找要亮的地方（不跟樣式綁在一起），看過了記在 `localStorage`。
2. **useEffect 開了東西就要收**：計時器 `clearTimeout`、導覽 `destroy()`。跟 SSE 的 `close()`、照片的 `disconnect()`、時間選單的 `removeEventListener` 是同一件事。
3. **蓋過套件的樣式**：給它一個自己的 class 名字（`popoverClass`），再寫得比它更準（`.driver-popover.route-guide` 兩個 class）。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼用 `data-tour="pool"` 找景點池，不用它的 `className`？
2. 第一個 `useEffect` 的 `return () => clearTimeout(timer)` 拿掉的話，會發生什麼事？
3. 第二個 `useEffect`（離開時 `destroy()`）拿掉的話，會發生什麼事？為什麼 React 不會自己收掉？
4. CSS 為什麼要寫 `.driver-popover.route-guide`，只寫 `.route-guide` 不行嗎？

<details>
<summary>點開看解答</summary>

1. `className` 是給樣式用的。哪天把 `p-5` 改成 `p-4`，或整個換風格，導覽就找不到那一塊了，而且改樣式時不會想到導覽。`data-tour` 只給導覽用，看到的人也知道它是做什麼的，不會亂改。
2. 從「我的行程」點進編輯頁，0.3 秒內又按「上一頁」：計時器還是會響，導覽在「我的行程」頁跳出來，要亮的東西都不在那一頁。（對照實驗測過。）
3. 按「上一頁」之後，深藍遮罩和第 1 站的看板會留在「我的行程」頁，整頁的按鈕都按不到。因為遮罩不是 React 畫的，是 driver.js 自己加在網頁最外層的；React 換頁時只收自己畫的東西。
4. `.route-guide` 只有一個 class，跟 driver.js 的 `.driver-popover` 一樣準，這時候誰比較晚載入誰贏。driver.js 的 CSS 比 `globals.css` 晚載入，所以看板還是白的。寫兩個 class 就比它準，不管誰先載入都是我們贏。

</details>

#### 你的實作紀錄（2026-11-27）

- `driver.js` 裝好了，版本 1.10.2。
- `EditTour.tsx`、`globals.css` 新加的那一段，跟教材一字不差。編輯頁六個地方都對：五個 `data-tour`（`share`、`pool`、`days`、`route`、`guide`）名字都跟 `EditTour.tsx` 對得上，`pool` 加在左邊的景點池、沒有加到右邊。只少了 `{/* 乘車指南的第 3 站 ... */}` 上面原本的空行，不影響。型別檢查、lint 都通過。
- **遇到的狀況**：你的開發伺服器（3000）送出來的 CSS 裡，沒有 `.driver-popover.route-guide` 這一段，看板會是白的。檢查過：
  - 你的 `globals.css` 單獨用 Tailwind 編譯，這一段有出來。
  - 把整個前端複製一份，正式編譯（`next build`），產出的 CSS 裡也有。
  - 所以檔案是對的，是開發伺服器的快取沒有更新。解法：停掉 `npm run dev` → 刪掉 `frontend/.next` 資料夾 → 再 `npm run dev`。
- 你清掉 `.next`、重開之後，看板的 CSS 就出來了。
- 用無頭瀏覽器打開**你的** 3000（`/api` 轉到測試用的後端和 `pretest14`，不動你的資料），步驟 68 的 ①～⑦ 全部通過：
  - 看板、小箭頭、遮罩都是站名藍，遮罩透明度 0.55；「下一站」是白底。
  - 5 站依序亮 `pool` → `days` → `route` → `share` → `guide`，最後一站是「開始排行程」。
  - 記住了、重新整理不再跳；`→` `←` `Esc` 都正常。
  - 導覽中點「排到第 N 天」沒反應，行程還是 5 站，也沒有跳通知。
  - 沒排景點的第 3 天，第 3 站亮的是「這一天還沒有排景點」那句。
  - 按「上一頁」回到「我的行程」，沒有遮罩，連結按得到。
  - 手機寬度（390px）5 站的看板都在畫面裡，不會左右捲。
  - 開「減少動態效果」沒有淡入淡出。
- **教材修正**：原本寫「按 `Esc` 關掉後，焦點回到『乘車指南』按鈕」，只有在第 1 站直接按 `Esc` 才會這樣。換過一站（鍵盤、滑鼠都一樣）再關掉，焦點會跑到整頁上。這是 driver.js 本身的做法：每換一站，它就記下「現在焦點在誰身上」，關掉時還給它；換站時看板會重畫，原本有焦點的 ✕ 被拿掉，記到的就變成整頁。已經把前面那兩句改掉了。

---

## 第 7 段：探索

首頁多一區「其他人的路線」：大家**自己決定公開**的行程，點進去就是分享頁（只能看）。

拆成上下：

| | 做什麼 |
|---|---|
| **上** | 後端：行程多一個「公開到探索」的開關（預設不公開），加一支給首頁用的探索 API |
| 下 | 前端：分享區加開關，首頁加「其他人的路線」 |

## 第 7 段上：後端（公開開關、探索 API）

### 開始前的測試結果（2026-11-27）

我先在另一份複製的後端和資料庫（`pretest15`）測過，用 curl 打 API：

| 誰 | 做什麼 | 結果 |
|---|---|---|
| 沒登入 | 看探索（還沒有人公開） | `200`，`[]` |
| 小明 | 還沒分享的行程，打開公開 | `400`「先產生分享連結，才能公開到探索」 |
| 小明 | 已經分享的京都三日遊，打開公開 | `200`，`{"is_public": true}` |
| 沒登入 | 看探索 | 京都三日遊：3 天、12/20 出發、總共 5 站，列出前 4 站的名字和第幾天。**沒有**行程編號、主人 |
| 沒登入 | 改京都三日遊的開關 | `401`「請先登入」 |
| 小明 | 改測試二號的行程 | `403`「這不是你的行程」 |
| 小明 | 送 `{"is_public": "maybe"}` | `422` |
| 小明 | 一站都還沒排的行程，分享＋公開 | `200`，但探索裡**沒有**它 |
| 沒登入 | 匿名行程帶鑰匙：分享、公開、關掉 | 分享 `200`；公開 `403`「登入之後才能公開到探索」；關掉 `200` |
| 小明 | 京都三日遊停止分享 | `204`；`is_public` 跟著變 `false`，探索裡沒有它了 |
| 小明 | 再分享一次 | 新的連結，但 `is_public` 還是 `false`：**不會自己跑回探索** |
| 小明 | 公開 7 個有排景點的行程 | 探索只給 **6** 個，新的在前面；排在第 2 天的站，`day_index` 是 2 |
| 小明 | 看「我的行程」、單一行程 | 每個行程都多了 `is_public` |

**遷移檔**：舊的 4 個行程都自動變成 `false`；`downgrade` 退回、再 `upgrade`，都成功。

**對照實驗**：欄位**不給資料庫預設值**（或只寫 Python 的 `default=False`），`upgrade` 會失敗：`NotNullViolation: column "is_public" of relation "trips" contains null values`。版本還停在上一版，一個欄位都沒加。

### 1. 學到的觀念

#### 分享和公開，是兩件事

用店門口的**布告欄**來想：

| | 分享連結（第 8 課） | 公開到探索（這一段） |
|---|---|---|
| 像什麼 | 把照片**私訊**給朋友 | 把照片**貼到店門口的布告欄** |
| 誰看得到 | 你把連結傳給誰，誰就看得到 | 所有打開首頁的人 |
| 要怎麼看 | 要有連結 | 不用連結，首頁就有 |

原專案把這兩件事綁在一起：`is_public` **預設就是公開**，而且沒有開關。只要按過「產生分享連結」，行程就會出現在首頁；原專案也沒有「停止分享」，所以除了刪掉行程，沒辦法收回來。想傳給旅伴看的行程，就這樣被所有人看到了。

我們分開問：**預設不公開**，要主人自己打開開關，才會貼上布告欄。

#### 貼上布告欄的三道關

| 關卡 | 為什麼 |
|---|---|
| 要先有分享連結 | 探索的卡片點下去是分享頁，沒有連結就點不進去 |
| 要登入 | 放在首頁給所有人看的東西，要有人負責。沒登入建立的行程（第 8 課的匿名行程）不能公開 |
| 至少排了一站 | 空的路線貼上去沒有意義 |

還有一條規則：**停止分享，就一起從布告欄收回來**（`is_public` 改成 `false`）。之後再分享一次，也**不會**自己貼回去，要再打開一次開關。主人當初同意的是那一次，不能替他決定下一次。

#### 已經有資料的表，加「不能空」的欄位

```python
is_public: Mapped[bool] = mapped_column(Boolean, server_default=false())
```

- `Mapped[bool]`（不是 `bool | None`）：這一欄**不能空**，每個行程都要是 `true` 或 `false`。
- `server_default=false()`：告訴**資料庫**「沒說的話，就填 `false`」。加欄位的時候，資料庫就用它把舊的行程全部填好。

沒寫 `server_default` 會怎樣（測過）：資料庫要加一個不能空的欄位，可是舊的 4 個行程不知道要填什麼，**整個 migration 被擋下來**，一個欄位都沒加。資料庫不會「先加上去、舊的留空」。

只寫 `default=False` 也不行：那是 **Python 這邊**建立新行程時才會填的，Alembic 產生的遷移檔裡不會有它，資料庫不知道。

#### 探索 API 的查詢

這是**兩行，各做各的**，不是接在一起的一行：

```python
# 第 1 行：做一張問題卡「這個行程至少有一站嗎？」，取名叫 has_stop。最後是 .exists()
has_stop = select(ItineraryItem.id).where(ItineraryItem.trip_id == Trip.id).exists()

# 第 2 行：另外一行。從 select(Trip) 開始，把行程一個一個拿出來，留下三個條件都成立的
stmt = (
    select(Trip)
    .where(Trip.is_public.is_(True), Trip.share_token.is_not(None), has_stop)
    .order_by(Trip.id.desc())
    .limit(EXPLORE_LIMIT)
)
```

（步驟 73 裡 `.where(...)` 的三個條件是分三行寫，意思一樣。）

**第 1 行**

`exists()`：「`itinerary_items` 裡**找得到**這個行程的任何一列」，就是至少排了一站。SQL 是 `EXISTS (SELECT ...)`。

- `has_stop` **不是** `True`／`False`，是一個**還沒問的問題**（Python 印出來是 `Exists`）。真正去問的是資料庫：它一列一列看 `trips` 時，每個行程都問一次。`ItineraryItem.trip_id == Trip.id` 裡的 `Trip.id`，就是「現在正在看的那個行程」。所以它單獨拿出來沒辦法用，要放進 `select(Trip)` 的 `where` 裡。
- 先取名字、再放進 `where`，只是為了好讀，不是語法規定。直接把整串塞進 `where` 也可以，產生的 SQL 一模一樣（比對過），只是 `where` 裡面又有一個 `where`，比較難看懂。
- `has_stop` 不能在自己那一行裡用自己：Python 先算 `=` 右邊，再放進左邊，右邊用到 `has_stop` 時它還不存在（測過：`UnboundLocalError`，見常見踩雷）。

**第 2 行**

- `where` 裡用逗號隔開，就是「**而且**」：三個都要成立。分開接也一樣：`select(Trip).where(A).where(B).where(has_stop)` 產生的 SQL 一模一樣（比對過）。
- 開頭的 `select(...)` 決定**拿什麼回來**：要的是行程（一張卡片一個行程），所以是 `select(Trip)`。寫成 `select(ItineraryItem.id)`，拿回來的是「站」的編號；如果又把 `ItineraryItem.trip_id == Trip.id` 在外面寫一次，`has_stop` 裡面的兩張表都被當成外面那兩張，SQLAlchemy 直接報錯（測過，見常見踩雷）。
- `.is_(True)` 會變成 SQL 的 `IS true`。不寫成 `== True`，是因為 Python 的檢查工具會說「不要拿東西跟 True 比」。
- `share_token.is_not(None)`：停止分享時已經把 `is_public` 改掉了，這裡**再擋一次**。兩道保險，哪天有人忘了改其中一邊，壞連結也不會出現在首頁。
- `share_token.is_not(None)` 的意思是「`share_token` **不是空的**」，也就是有分享連結。會變成 SQL 的 `IS NOT NULL`。SQL 的「空」（`NULL`）不能用 `=`、`!=` 比：`share_token != NULL` 的結果是「不知道」，一筆都撈不到，所以要寫 `IS NOT NULL`。
- 大寫、小寫不一樣：查詢裡的 `Trip.share_token.is_not(None)`，大寫 `Trip` 是**整張表**，這是一個條件，翻成 SQL 交給資料庫篩；`set_public` 裡的 `trip.share_token is None`，小寫 `trip` 是**已經拿出來的那一個行程**，Python 直接看它是不是空的。

最後 `.order_by(Trip.id.desc()).limit(6)`：新的在前面，最多 6 個。

回給首頁的卡片（`ExploreTripOut`）跟分享頁一樣，**只放需要的**：名字、天數、出發日、總共幾站、前 4 站。沒有行程編號、沒有主人是誰。

### 2. 實作步驟

這一段**只改後端**：改 4 個檔，加上用 Alembic 加一個欄位。

#### 步驟 69：`models.py` 的 `Trip` 加 `is_public`

**① 最上面的 import** 多兩個：`Boolean`（放最前面）、`false`（放在 `func` 上面）：

```python
from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Integer,
    Numeric,
    String,
    Text,
    Time,
    UniqueConstraint,
    false,
    func,
)
```

**② `Trip`**：`share_token` 那三行的**下面**、`created_at` 的**上面**加：

```python
    # 公開到探索：打開之後，首頁「其他人的路線」會出現這個行程。
    # 預設不公開（false），要自己打開；而且要先有分享連結，探索的卡片才連得過去
    is_public: Mapped[bool] = mapped_column(Boolean, server_default=false())
```

`false` 是小寫，是 SQLAlchemy 的函式，產生 SQL 的 `false`。不是 Python 的 `False`。

#### 步驟 70：用 Alembic 加欄位

```
cd ~/Desktop/travel-scheduler/backend
uv run alembic revision --autogenerate -m "add is_public to trips"
```

打開剛產生的遷移檔（`alembic/versions/……_add_is_public_to_trips.py`），確認 `upgrade()` 裡是這一行，**有** `server_default=sa.text('false')`：

```python
    op.add_column('trips', sa.Column('is_public', sa.Boolean(), server_default=sa.text('false'), nullable=False))
```

確認沒問題就套用：

```
uv run alembic upgrade head
```

最後一行應該是 `Running upgrade dc5ba92ae679 -> ……, add is_public to trips`。

#### 步驟 71：`schemas/trip.py` 的 `TripOut` 加一行

`share_token` 那一行的**下面**加上：

```python
    is_public: bool  # 有沒有公開到探索
```

下一段的開關要知道「現在是開還是關」。`TripOut` 只回給主人，`TripCreateOut` 也會跟著多這一欄。

#### 步驟 72：`schemas/share.py` 最下面加三個

```python


# 點餐單＋出餐單：公開到探索的開關。送來要改成什麼，回去就是改好的樣子
class PublicSetting(BaseModel):
    is_public: bool


# 探索卡片上的一站：只要名字，和它在第幾天（決定圓點的路線色）
class ExploreStop(BaseModel):
    day_index: int
    name: str


# 出餐單：首頁「其他人的路線」的一張卡片。
# 跟分享頁一樣，不放行程編號和主人；點卡片用 share_token 打開分享頁
class ExploreTripOut(BaseModel):
    share_token: str
    title: str
    days: int
    start_date: date | None
    stop_count: int  # 總共幾站
    stops: list[ExploreStop]  # 前幾站，照順序
```

`date` 和 `BaseModel` 檔案最上面已經 import 過了，不用再加。

#### 步驟 73：`router/share.py` 整個換掉

```python
import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.database import get_db
from core.dependencies import get_editable_trip
from models import ItineraryItem, Trip
from schemas.share import ExploreTripOut, PublicSetting, SharedTripOut, ShareOut

router = APIRouter()

EXPLORE_LIMIT = 6  # 首頁最多放幾個行程
PREVIEW_STOPS = 4  # 每張卡片最多列幾站


@router.post("/api/trips/{trip_id}/share", response_model=ShareOut)
def share_trip(
    trip: Trip = Depends(get_editable_trip),  # 能編輯這個行程的人才能分享（原專案漏了這一關）
    db: Session = Depends(get_db),
):
    """產生分享連結"""
    if trip.share_token is None:
        trip.share_token = secrets.token_urlsafe(16)
        db.commit()
    # 已經分享過：回同一串，之前傳出去的連結繼續有效
    return {"share_token": trip.share_token}


@router.delete("/api/trips/{trip_id}/share", status_code=204)
def stop_sharing(
    trip: Trip = Depends(get_editable_trip), db: Session = Depends(get_db)
):
    """停止分享：亂碼清掉，傳出去的連結就打不開了"""
    trip.share_token = None
    # 探索的卡片是連到分享頁的，連結沒了，也要從探索收回。
    # 之後再分享，也不會自己又跑回探索：要再打開一次開關
    trip.is_public = False
    db.commit()


@router.put("/api/trips/{trip_id}/public", response_model=PublicSetting)
def set_public(
    payload: PublicSetting,
    trip: Trip = Depends(get_editable_trip),
    db: Session = Depends(get_db),
):
    """公開到探索的開關：打開、關掉都走這裡"""
    if payload.is_public:
        # 探索的卡片要連到分享頁，所以要先有分享連結
        if trip.share_token is None:
            raise HTTPException(status_code=400, detail="先產生分享連結，才能公開到探索")
        # 放在首頁給所有人看的東西，要有人負責：沒登入建立的行程不能公開
        if trip.user_id is None:
            raise HTTPException(status_code=403, detail="登入之後才能公開到探索")
    trip.is_public = payload.is_public
    db.commit()
    return {"is_public": trip.is_public}


@router.get("/api/share/{share_token}", response_model=SharedTripOut)
def get_shared_trip(share_token: str, db: Session = Depends(get_db)):
    """看分享的行程：不用登入、不用鑰匙，有連結就能看，但只能看"""
    trip = db.scalar(select(Trip).where(Trip.share_token == share_token))
    if trip is None:
        raise HTTPException(status_code=404, detail="找不到這個分享，可能已經停止分享了")

    stmt = (
        select(ItineraryItem)
        .where(ItineraryItem.trip_id == trip.id)
        .order_by(ItineraryItem.day_index, ItineraryItem.position)
    )
    return {
        "title": trip.title,
        "days": trip.days,
        "start_date": trip.start_date,
        "items": db.scalars(stmt).all(),
    }


@router.get("/api/explore", response_model=list[ExploreTripOut])
def list_explore(db: Session = Depends(get_db)):
    """首頁「其他人的路線」：不用登入。只拿公開、還在分享、至少排了一站的行程，新的在前面"""
    # 「這個行程至少有一站」：itinerary_items 裡找得到這個行程的任何一列
    has_stop = select(ItineraryItem.id).where(ItineraryItem.trip_id == Trip.id).exists()
    stmt = (
        select(Trip)
        .where(
            Trip.is_public.is_(True),
            Trip.share_token.is_not(None),  # 停止分享時已經收回了，這裡再擋一次
            has_stop,
        )
        .order_by(Trip.id.desc())
        .limit(EXPLORE_LIMIT)
    )

    cards = []
    for trip in db.scalars(stmt).all():
        # 這個行程的每一站，照第幾天、第幾站排好（最多 6 個行程，就是最多再查 6 次）
        items = db.scalars(
            select(ItineraryItem)
            .where(ItineraryItem.trip_id == trip.id)
            .order_by(ItineraryItem.day_index, ItineraryItem.position)
        ).all()
        cards.append(
            {
                "share_token": trip.share_token,
                "title": trip.title,
                "days": trip.days,
                "start_date": trip.start_date,
                "stop_count": len(items),
                "stops": [
                    {"day_index": item.day_index, "name": item.destination.place_name}
                    for item in items[:PREVIEW_STOPS]
                ],
            }
        )
    return cards
```

跟原本比，改了四個地方：

- **import**：`schemas.share` 多拿 `ExploreTripOut`、`PublicSetting`。
- **`stop_sharing`**：多一行 `trip.is_public = False`。
- **新的 `set_public`**（`PUT /api/trips/{id}/public`）：先過 `get_editable_trip`（是不是主人，第 8 課的那一關），要打開時再檢查兩道關。用 `PUT`，意思是「**設定成**這樣」：送 `true` 兩次，結果還是 `true`。
- **新的 `list_explore`**（`GET /api/explore`）：不用登入。
  - `items[:PREVIEW_STOPS]`：只拿前 4 站。`len(items)` 是總共幾站，下一段的卡片會寫「還有 1 站」。
  - 每個行程再查一次它的每一站：6 個行程就多查 6 次。行程很多的話可以一次查完再分，但最多 6 個，這樣寫比較好懂。

存檔之後，uvicorn 會自己重開。

#### 步驟 74：用 `/docs` 測後端

確認網站右上角是「哈囉，小明」，打開 http://localhost:8000/docs ：

1. `GET /api/explore` → `200`，`[]`（還沒有人公開）。
2. `PUT /api/trips/{trip_id}/public`，`trip_id` 填 `1`，Request body 填 `{"is_public": true}` → `400`「先產生分享連結，才能公開到探索」。
3. `POST /api/trips/{trip_id}/share`，`trip_id` 填 `1` → `200`。
4. 再跑一次第 2 點 → `200`，`{"is_public": true}`。
5. `GET /api/explore` → 一張卡片：`title` 是京都三日遊、`stop_count` 是 5、`stops` 有 4 站，每一站有 `day_index` 和 `name`。**沒有** `id`。
6. `GET /api/trips/{trip_id}`，`trip_id` 填 `1` → 最後一欄是 `"is_public": true`。
7. `DELETE /api/trips/{trip_id}/share`，`trip_id` 填 `1` → `204`。再跑一次第 5 點 → `[]`；再跑一次第 6 點 → `share_token` 是 `null`、`is_public` 是 `false`。
8. 再跑一次第 3 點（重新分享），再跑一次第 6 點 → `is_public` **還是 `false`**，不會自己跑回探索。

測完京都三日遊留在「分享中、不公開」就好，下一段會用到。

### 3. 這一段結束後的資料夾

```
backend/
├── models.py                  ← 改：Trip 多了 is_public
├── alembic/versions/
│   └── ……_add_is_public_to_trips.py  ← 新增（Alembic 產生的）
├── schemas/
│   ├── trip.py                ← 改：TripOut 多了 is_public
│   └── share.py               ← 改：多了 PublicSetting、ExploreStop、ExploreTripOut
└── router/
    └── share.py               ← 整個換掉：停止分享一起收回、公開開關、探索
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 預設 | `is_public` 預設 `1`（公開），**沒有開關** | 預設不公開，主人自己打開 |
| 什麼時候出現在首頁 | 按過「產生分享連結」就會 | 有分享連結、有登入、至少一站，**而且**主人打開開關 |
| 收回來 | 沒有「停止分享」，只能刪掉行程 | 關掉開關；或停止分享，一起收回 |
| 再分享一次 | （沒有停止分享） | 不會自己跑回探索 |
| 首頁拿到的資料 | `trip_id`、`share_token`、封面照片網址、第一站的 Google 地點 id | 沒有行程編號；名字、天數、出發日、總站數、前 4 站 |
| 一站都沒排的行程 | 也會出現（顯示預設的封面圖） | 不出現 |
| 最多幾個 | 6 個，新的在前面 | 一樣 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| `uv run alembic ...` 之前，uvicorn 就印 `NameError: name 'false' is not defined`（或 `Boolean`） | 步驟 69 的 import 少了 | 對照步驟 69 ① |
| `upgrade` 失敗：`NotNullViolation ... contains null values` | 少了 `server_default=false()`（測過） | 補上；把剛產生的那個遷移檔**刪掉**，再跑一次步驟 70 |
| `/docs` 打 `GET /api/trips/1` 回 `500`，uvicorn 印 `column trips.is_public does not exist` | 遷移檔產生了，還沒 `upgrade` | `uv run alembic upgrade head` |
| `PUT .../public` 一直 `401` | 網站沒登入，`/docs` 沒有手環可以帶 | 先在 http://localhost:3000 登入小明 |
| `PUT .../public` 回 `422`，`JSON decode error` | body 寫成 Python 的 `True` | JSON 是小寫的 `true` |
| 探索一直是 `[]` | 行程沒分享、沒有站、或公開之後又停止分享 | 照步驟 74 的順序：先分享，再公開 |
| 打 `/api/explore` 回 `500`，uvicorn 印 `returned no FROM clauses due to auto-correlation` | 查行程那一段開頭寫成 `select(ItineraryItem...)`，或把 `ItineraryItem.trip_id == Trip.id` 在外面又寫一次（測過） | 開頭是 `select(Trip)`；`trip_id == Trip.id` 只寫在 `has_stop` 裡。對照步驟 73 |
| 打 `/api/explore` 回 `500`，uvicorn 印 `UnboundLocalError: cannot access local variable 'has_stop'` | `has_stop = ...` 那一行裡又用到 `has_stop`（把兩行接成一行了，測過） | 分成兩行：`has_stop = ...exists()`，下一行 `stmt = (select(Trip).where(..., has_stop) ...)`。對照步驟 73 |

### 📌 這一段的 3 個重點

1. **分享 ≠ 公開**：放到所有人都看得到的地方，要主人自己打開（預設不公開）。停止分享就一起收回，再分享也不會自己貼回去。
2. **公開有三道關**：有分享連結、有登入、至少排了一站。探索 API 只回卡片需要的東西，沒有行程編號和主人。
3. **已經有資料的表，加「不能空」的欄位，要給資料庫預設值**（`server_default`）。不然資料庫不知道舊的那幾列要填什麼，整個 migration 會被擋下來。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 為什麼不像原專案一樣，按了「產生分享連結」就順便公開？
2. 探索的查詢已經有 `share_token.is_not(None)`，停止分享的行程本來就不會出現。那 `stop_sharing` 為什麼還要多寫 `trip.is_public = False`？
3. 步驟 69 如果少了 `server_default=false()`，`upgrade` 會怎樣？舊的 4 個行程會變成什麼？
4. 探索 API 為什麼不回行程編號 `id`？

<details>
<summary>點開看解答</summary>

1. 分享是「傳給特定的人」，公開是「貼在首頁給所有人看」。主人按「產生分享連結」時，只想到要傳給旅伴，不知道會被貼到首頁。原專案就是這樣：而且沒有開關、沒有停止分享，除了刪掉行程收不回來。放給所有人看的東西，要主人自己打開。
2. 為了**之後再分享**的時候。如果只清掉 `share_token`，`is_public` 還是 `true`，主人哪天再按一次「產生分享連結」，行程就自己跑回首頁了，可是主人可能早就不想公開了。順便改成 `false`，再分享也要重新打開開關。
3. `upgrade` 失敗（`NotNullViolation`），**整個 migration 被擋下來**：欄位沒加上去，舊的 4 個行程什麼都沒變，版本還停在上一版（測過）。資料庫不會「先加上去、舊的留空」，因為這一欄說好了不能空。
4. 首頁用不到：點卡片是用 `share_token` 打開分享頁。給了編號，別人就知道「總共大概有幾個行程」，還可以拿去試 `/api/trips/{id}`。雖然 `get_editable_trip` 會擋下來，但用不到的東西就不要給，跟分享頁的 `SharedTripOut` 一樣。

</details>

#### 你的實作紀錄（2026-11-28）

- 4 個檔都正確：`schemas/trip.py`、`schemas/share.py` 跟教材一字不差；`router/share.py` 只有兩行太長、編輯器幫你折成兩行，意思一樣；`models.py` 在 import 的 `)` 下面多了兩個空行，不影響。
- 遷移檔 `eb686bfa04ce_add_is_public_to_trips.py`：`server_default=sa.text('false')`、`nullable=False` 都有，接在 `dc5ba92ae679` 後面。你的資料庫已經升到這一版，舊的 4 個行程都是 `false`。
- 步驟 74 做完的狀態也對：京都三日遊「分享中、不公開」，`/api/explore` 是 `[]`。
- 把你的後端複製一份，接一個還沒加欄位的測試資料庫（`pretest16`），用**你的遷移檔**加欄位，再跑一次開始前的 curl 測試，全部一樣：
  - 沒分享就公開 `400`；沒登入 `401`；別人的行程 `403`；`"maybe"` 是 `422`；匿名行程公開 `403`、關掉 `200`。
  - 一站都沒排的行程公開了，探索裡也沒有它。
  - 停止分享就從探索收回；再分享，`is_public` 還是 `false`。
  - 公開 7 個行程，探索只給 6 個、新的在前面；卡片裡沒有 `id`。
- 你的遷移檔 `downgrade` 退回、再 `upgrade`，都成功。

---

## 第 7 段下：前端（公開開關、其他人的路線）

### 開始前的測試結果（2026-11-28）

我先在另一份複製的前後端和資料庫（`pretest16`，後端用的是**你 7 上打的程式碼**）測過，用 Chrome 自動操作畫面，桌機 1280 寬、手機 390 寬：

| 測試 | 結果 |
|---|---|
| 還沒有人公開，沒登入打開首頁 | 最下面「其他人的路線」，寫「還沒有人公開路線。在行程的編輯頁勾『公開到探索』……」 |
| 編輯頁的分享區 | 連結下面多一行：☐ **公開到探索**　首頁「其他人的路線」會出現這個行程，所有人都看得到 |
| 勾起來 | 勾勾打勾，資料庫 `is_public` 變 `true`，**沒有**跳通知 |
| 用導覽列回首頁 | 有這個行程的卡片：名字、天數、出發日，前 4 站，「還有 1 站」 |
| 卡片上的小路線 | 第 1 天的站是紅圈、第 2 天藍圈；同一天的站用線連起來，**換天的地方斷開** |
| 很長的行程名稱 | 截掉，後面是「…」 |
| 點卡片 | 打開那個行程的分享頁（只能看） |
| 取消勾選，回首頁 | 卡片不見了 |
| 公開中按「停止分享」 | 確認視窗多一句「也會從首頁的『其他人的路線』收回來」；確定之後，資料庫 `is_public` 變 `false` |
| 再產生一次分享連結 | 開關**沒有**自己勾起來 |
| 沒公開時按「停止分享」 | 確認視窗跟以前一樣，不提探索 |
| 後端回錯誤（故意讓它回 400） | 跳紅色通知，勾勾還是沒勾 |
| 沒登入的匿名行程 | 開關是灰的、按不了，寫「登入之後才能公開」 |
| 公開 8 個行程 | 首頁最多 6 張，新的在前面；桌機一排 3 張 |
| 手機寬度 | 首頁卡片一排 1 張，不會左右捲；編輯頁分享區的開關自己換行 |
| 主控台 | 沒有錯誤（只有故意讓它回 400 的那一次） |

測的時候修了兩個地方，都寫進下面的程式了：

- **手機會左右捲**：很長的行程名稱把卡片撐到 518px 寬。`<li>` 加 `min-w-0` 就好了（觀念第 4 點）。
- **站跟站之間的線沒接上**：圓點本來比站名矮，往下推了 4px 去對齊，線就差 4px 接不到下一站。改成圓點和站名一樣高（16px），不用推，線就接上了。

### 1. 學到的觀念

#### 開關：`<label>` 包著 checkbox

```tsx
<label>
  <input type="checkbox" checked={trip.is_public} onChange={...} disabled={...} />
  <span>公開到探索</span>
</label>
```

- **`<label>` 包起來**：點「公開到探索」那幾個字也能勾；用鍵盤 Tab 到它、按空白鍵也能勾；螢幕閱讀器會念「公開到探索，核取方塊，未勾選」。
- **`checked={trip.is_public}`**：勾勾顯示的是**資料庫裡的值**，不是自己用 `useState` 記的。按下去 → `PUT` 送到後端 → 成功就讓這個行程作廢重抓 → 新的 `trip.is_public` 回來，勾勾才變。後端擋下來的話，勾勾就不會變（測過）。
- **成功不跳通知，出錯才跳**：第 5 段上的規則「看得到的不跳、看不到的才跳、出錯一定跳」。勾勾自己就看得到。
- **`disabled={!me || ...}`**：沒登入就灰掉，旁邊寫原因。但這只是**方便**：真正擋的是 7 上後端的 `403`。有人用 `/docs`、`curl` 直接打 API，前端管不到（第 8 課學過）。

#### 為什麼回首頁，「其他人的路線」就是新的

`ShareBox` 改完開關，只讓 `["trip", 行程編號]` 作廢，沒有動首頁的 `["explore"]`。回首頁還是看得到新的，是因為小白板（TanStack Query）預設 **`staleTime` 是 0**：資料一拿到就算「舊的」，所以 `ExploreSection` 每次出現在畫面上，都會再問一次後端。

#### 卡片上的小路線圖

跟編輯頁 `RouteRail` 一樣：左邊一欄是**圓點＋往下的線**，右邊是站名。

- 圓點的顏色用 `lineColor(第幾天)`。顏色是算出來的，所以用 `style`（第 1 段學過，Tailwind 的 class 要寫死的字串）。
- `lineToNext`：**下一站是同一天**才畫線。換天了就是另一條線，中間斷開，像捷運換線一樣。
- 線是一個寬度 0、只有左邊框的 `<span>`，`flex-1` 把剩下的高度佔滿，就一路接到下一站。

#### `min-w-0`：讓長的字可以被截掉

`truncate` 是「一行放不下就截掉，後面加 …」。但 grid、flex 裡的格子有個預設：**至少要跟裡面的內容一樣寬**。名字很長又不換行，格子就被撐開，`truncate` 根本沒機會截。

測過：手機 390px 寬，一個很長的行程名稱把卡片撐到 518px，整頁可以左右捲。`<li>` 加 `min-w-0`（「格子可以比內容窄」），名字就被截成「京都、奈良、大阪關西三日自由…」。

### 2. 實作步驟

這一段**只改前端**：新增 1 個檔、改 4 個檔。後端在 7 上已經做好了。

#### 步驟 75：`app/lib/types.ts` 改兩個地方

**① `Trip`**：`share_token` 那一行的**下面**加一行：

```ts
  is_public: boolean; // 有沒有公開到探索
```

**② 檔案最下面**加：

```ts

// 後端 GET /api/explore 回傳的一張卡片（schemas/share.py 的 ExploreTripOut）：
// 首頁「其他人的路線」。跟分享頁一樣，沒有行程編號
export type ExploreTrip = {
  share_token: string; // 點卡片用這串打開分享頁
  title: string;
  days: number;
  start_date: string | null;
  stop_count: number; // 總共幾站
  stops: { day_index: number; name: string }[]; // 前幾站，照順序
};
```

`stops` 的型別直接寫在裡面：`{ day_index: number; name: string }[]` 是「一串東西，每一個都有 `day_index` 和 `name`」。只有這裡用到，不用另外取名字。

#### 步驟 76：`app/lib/api.ts` 改兩個地方

**① 最上面的 `import type`**：`DestinationPhoto,` 下面加一行：

```ts
  ExploreTrip,
```

**② 檔案最下面**（`getSharedTrip` 的下面）加：

```ts

// 公開到探索的開關：打開（true）或關掉（false）
export function setTripPublic(tripId: number, isPublic: boolean) {
  return apiFetch<{ is_public: boolean }>(`/api/trips/${tripId}/public`, {
    method: "PUT",
    body: JSON.stringify({ is_public: isPublic }),
  });
}

// ---------- 探索 ----------

// 首頁「其他人的路線」：不用登入
export function listExplore() {
  return apiFetch<ExploreTrip[]>("/api/explore");
}
```

- 前端的參數叫 `isPublic`（JavaScript 習慣），送給後端時要變成 `is_public`（後端 `PublicSetting` 的名字）。
- `setTripPublic` 的網址是 `/api/trips/{id}/...`，`apiFetch` 會自己帶上匿名行程的鑰匙（第 8 課）。

#### 步驟 77：`app/components/ShareBox.tsx` 整個換掉

```tsx
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import toast from "react-hot-toast";

import { setTripPublic, shareTrip, stopSharing } from "@/app/lib/api";
import type { Trip } from "@/app/lib/types";
import { useMe } from "@/app/lib/useMe";

// 編輯頁上面的分享區：產生連結、複製、停止分享、公開到探索
export default function ShareBox({ trip }: { trip: Trip }) {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const { data: me } = useMe(); // 有登入才能公開到探索

  // 分享的狀態改了：讓這個行程作廢重抓，trip.share_token 才會是新的
  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["trip", trip.id] });
  }
  const share = useMutation({
    mutationFn: () => shareTrip(trip.id),
    onSuccess: refresh,
  });
  const stop = useMutation({
    mutationFn: () => stopSharing(trip.id),
    onSuccess: refresh,
  });
  // 公開到探索的開關。勾勾本身看得到，成功不用跳通知；出錯才跳
  const setPublic = useMutation({
    mutationFn: (isPublic: boolean) => setTripPublic(trip.id, isPublic),
    onSuccess: refresh,
    onError: (error) => toast.error(error.message),
  });

  if (!trip.share_token) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          onClick={() => share.mutate()}
          disabled={share.isPending}
          className="rounded-full border-2 border-ink px-4 py-1 font-bold hover:bg-ink hover:text-white disabled:opacity-50"
        >
          {share.isPending ? "產生中…" : "產生分享連結"}
        </button>
        {share.isError && (
          <span className="text-[#E5302F]">{share.error.message}</span>
        )}
      </div>
    );
  }

  // 行程資料是瀏覽器自己去拿的，這個元件只會在瀏覽器裡畫，所以可以用 window
  const url = `${window.location.origin}/share/${trip.share_token}`;

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000); // 2 秒後變回「複製」
  }

  function handleStop() {
    // 有公開到探索的話，也要說清楚：首頁那張卡片會一起收回來
    const message = trip.is_public
      ? "停止分享之後，傳出去的連結就打不開了，也會從首頁的「其他人的路線」收回來。確定嗎？"
      : "停止分享之後，傳出去的連結就打不開了。確定嗎？";
    if (confirm(message)) {
      stop.mutate();
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-rule bg-board p-3 text-sm">
      <span className="font-bold">分享中</span>
      <input
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
        aria-label="分享連結"
        className="min-w-48 flex-1 rounded-md border border-rule bg-platform px-2 py-1 font-num text-ink-2"
      />
      <button
        type="button"
        onClick={copy}
        className="rounded-full bg-ink px-3 py-1 font-bold text-white hover:bg-ink/85"
      >
        {copied ? "已複製 ✓" : "複製"}
      </button>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="font-bold hover:underline"
      >
        打開看看
      </a>
      <button
        type="button"
        onClick={handleStop}
        disabled={stop.isPending}
        className="px-2 text-ink-2 hover:text-[#E5302F] disabled:opacity-50"
      >
        停止分享
      </button>

      {/* 公開到探索：預設不公開，要自己勾。basis-full：自己佔一整行，排在連結下面 */}
      <label className="mt-1 flex basis-full items-start gap-2 border-t border-rule pt-3">
        <input
          type="checkbox"
          checked={trip.is_public}
          onChange={(e) => setPublic.mutate(e.target.checked)}
          disabled={!me || setPublic.isPending}
          className="mt-0.5 h-4 w-4 shrink-0 accent-ink"
        />
        <span>
          <span className="font-bold">公開到探索</span>
          <span className="ml-2 text-ink-2">
            {me
              ? "首頁「其他人的路線」會出現這個行程，所有人都看得到"
              : "登入之後才能公開"}
          </span>
        </span>
      </label>
    </div>
  );
}
```

跟原本比，改了五個地方：

- **import** 多三個：`toast`（出錯跳通知）、`setTripPublic`、`useMe`（有沒有登入）。
- **`const { data: me } = useMe();`**：沒登入時 `me` 是 `null`，還在問的時候是 `undefined`，兩種 `!me` 都是 `true`，開關先灰著。
- **新的 `setPublic`**：`mutate(true)` 打開、`mutate(false)` 關掉；成功就跟分享、停止分享一樣 `refresh()`。
- **`handleStop`**：公開中的話，確認視窗多說一句「也會從首頁收回來」。要讓人知道按下去會發生什麼事。
- **最下面的 `<label>`**：`basis-full` 讓它在 `flex-wrap` 裡自己佔一整行，排在連結下面；`border-t` 上面一條細線隔開。`accent-ink` 把勾勾換成站名藍（`accent-color`，瀏覽器內建的勾勾也能換顏色）。

#### 步驟 78：新增 `app/components/ExploreSection.tsx`

```tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import TripMeta from "@/app/components/TripMeta";
import { listExplore } from "@/app/lib/api";
import { lineColor } from "@/app/lib/lineColors";
import type { ExploreTrip } from "@/app/lib/types";

// 首頁最下面的「其他人的路線」：大家自己公開到探索的行程
export default function ExploreSection() {
  const {
    data: trips,
    isPending,
    isError,
  } = useQuery({
    queryKey: ["explore"],
    queryFn: listExplore,
  });

  return (
    <section className="mt-12">
      <div className="mb-4 border-b-2 border-ink pb-3">
        <h2 className="text-2xl font-black">其他人的路線</h2>
        <p className="mt-1 text-sm text-ink-2">
          大家公開到探索的行程，點進去只能看、不能改
        </p>
      </div>

      {isPending && <p className="text-ink-2">載入中…</p>}
      {isError && (
        <p className="text-ink-2">
          讀不到其他人的路線：請確認後端（uvicorn）有在跑
        </p>
      )}
      {trips?.length === 0 && (
        <p className="text-ink-2">
          還沒有人公開路線。在行程的編輯頁勾「公開到探索」，你的路線就會出現在這裡。
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {trips?.map((trip) => (
          // min-w-0：格子可以比裡面的字窄，太長的行程名稱才會被截掉（…），不會把卡片撐出畫面
          <li key={trip.share_token} className="min-w-0">
            <ExploreCard trip={trip} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// 一張卡片：行程名稱、天數，加上前幾站的小路線圖。點下去是分享頁
function ExploreCard({ trip }: { trip: ExploreTrip }) {
  const more = trip.stop_count - trip.stops.length; // 卡片上沒列出來的站數

  return (
    <Link
      href={`/share/${trip.share_token}`}
      className="group block h-full rounded-md border border-rule bg-board p-5 hover:border-ink"
    >
      <h3 className="truncate text-xl font-black group-hover:underline">
        {trip.title}
      </h3>
      <div className="mt-1 text-sm">
        <TripMeta days={trip.days} startDate={trip.start_date} />
      </div>

      <ol className="mt-4">
        {trip.stops.map((stop, index) => {
          const color = lineColor(stop.day_index);
          const next = trip.stops[index + 1];
          // 下一站是同一天，才畫線連過去；換天了就是另一條線，中間斷開
          const lineToNext = next?.day_index === stop.day_index;
          return (
            // 這幾站不會增減、換順序，用第幾個（index）當 key 就可以
            <li key={index} className="flex gap-3">
              {/* 小車站＋往下一站的線：編輯頁 RouteRail 的縮小版。
                  圓點和站名一樣高（16px），線才會一路接到下一站 */}
              <div className="flex w-4 shrink-0 flex-col items-center self-stretch">
                <span
                  style={{ borderColor: color }}
                  className="h-4 w-4 shrink-0 rounded-full border-[3px] bg-board"
                />
                {lineToNext && (
                  <span
                    style={{ borderColor: color }}
                    className="w-0 flex-1 border-l-[3px]"
                  />
                )}
              </div>
              <span className="min-w-0 truncate pb-3 text-sm leading-4 font-bold">
                {stop.name}
              </span>
            </li>
          );
        })}
      </ol>
      {more > 0 && (
        <p className="pl-7 text-sm text-ink-2">
          還有 <span className="font-num font-bold text-ink">{more}</span> 站
        </p>
      )}
    </Link>
  );
}
```

- **兩個元件放同一個檔**：`ExploreCard` 只有這裡用，沒有 `export`，外面拿不到。
- `key={trip.share_token}`：每個行程的亂碼都不一樣，可以當 key。
- 卡片裡的站用 `key={index}`：這幾站只是拿來看，不會增減、換順序，用第幾個就可以。（編輯頁的站可以拖拉，所以用 `item.id`。）
- 「還有 N 站」的 `pl-7`：圓點那欄 16px（`w-4`）＋ 間距 12px（`gap-3`）＝ 28px（`pl-7`），跟上面的站名對齊。

#### 步驟 79：首頁 `app/page.tsx` 改兩個地方

**① import**：`import AttractionCard ...` 的下面加一行：

```tsx
import ExploreSection from "@/app/components/ExploreSection";
```

**② `</main>` 的上面**（搜尋結果那一大段 `{data && (...)}` 的下面）加：

```tsx

      {/* 最下面：其他人公開的路線 */}
      <ExploreSection />
```

改完最後幾行長這樣：

```tsx
          </div>
        </section>
      )}

      {/* 最下面：其他人公開的路線 */}
      <ExploreSection />
    </main>
  );
}
```

#### 步驟 80：測試

確認前後端都在跑，右上角是「哈囉，小明」。

**① 還沒有人公開**

打開首頁，捲到最下面 → 「其他人的路線」，寫「還沒有人公開路線……」（7 上測完，京都三日遊是「分享中、不公開」）。

**② 打開開關**

1. 打開京都三日遊的編輯頁 → 分享區的連結下面多一行「☐ 公開到探索」。
2. 勾起來 → 打勾，**沒有**跳通知。

**③ 首頁出現卡片**

1. 按導覽列的「搜尋景點」回首頁，捲到最下面 → 京都三日遊的卡片：3 天、12/20 出發。
2. 列出第 1 天的 4 站，紅色的圓點用線連起來，下面寫「還有 1 站」（第 2 天的八坂神社）。
3. 點卡片 → 打開分享頁，只能看。

**④ 沒登入的人也看得到**

開一個無痕視窗，打開 http://localhost:3000 → 捲到最下面，一樣有這張卡片。

**⑤ 關掉開關**

回編輯頁，取消勾選 → 回首頁，卡片不見了，又變成「還沒有人公開路線」。

**⑥ 公開中停止分享**

1. 回編輯頁，再勾一次「公開到探索」。
2. 按「停止分享」→ 確認視窗多了一句「也會從首頁的『其他人的路線』收回來」→ 按確定。
3. 首頁沒有卡片了。
4. 回編輯頁按「產生分享連結」→ 開關**沒有**勾起來。

**⑦ 手機寬度**

開發者工具的手機圖示 → 選一支手機：首頁的卡片一排一張、不會左右捲；編輯頁分享區的開關說明會自己換行。

測完要不要讓京都三日遊留在首頁都可以。

### 3. 這一段結束後的資料夾

```
frontend/app/
├── lib/
│   ├── types.ts                ← 改：Trip 多了 is_public；新增 ExploreTrip
│   └── api.ts                  ← 改：多了 setTripPublic、listExplore
├── components/
│   ├── ShareBox.tsx            ← 整個換掉：多了「公開到探索」開關
│   └── ExploreSection.tsx      ← 新增：首頁「其他人的路線」
└── page.tsx                    ← 改：最下面放 ExploreSection
```

### 4. 跟原專案對照

| 項目 | 原專案 | 我們 |
|---|---|---|
| 首頁這一區叫什麼 | 「熱門行程推薦」（其實是最新的 6 個） | 「其他人的路線」 |
| 怎麼拿資料 | Server Component：前端伺服器直接打 `http://backend:8000` | 瀏覽器用 `useQuery`，經過 `/api` 轉送（跟其他頁一樣） |
| 卡片 | 第一站的 Google 照片當滿版背景，標籤寫「3 Days」 | 白色站牌，前 4 站的小路線圖（用路線色）；不用問 Google |
| 公開的開關 | 沒有 | 分享區的勾勾；沒登入是灰的 |
| 停止分享 | 沒有 | 公開中會多說一句「也會從首頁收回來」 |
| 還沒有人公開 | 「目前還沒有公開的行程喔！」 | 說明怎麼公開 |

### 5. 常見踩雷

| 症狀 | 原因 | 解法 |
|---|---|---|
| 首頁沒有「其他人的路線」 | 少了 `<ExploreSection />` 或它的 import | 對照步驟 79 |
| 編輯器紅線：`Property 'is_public' does not exist on type 'Trip'` | 步驟 75 ① 少了 | 對照步驟 75 |
| 開關一直是灰的 | 沒登入（右上角是「登入／註冊」） | 先登入 |
| 勾了跳紅色通知，Console 有 `404`（`PUT /api/trips/1/public`） | 後端還是舊的：7 上的 `router/share.py` 沒換，或 uvicorn 沒重開 | 對照 7 上步驟 73 |
| 「其他人的路線」寫「讀不到其他人的路線」 | 後端沒在跑，或 7 上的 `GET /api/explore` 沒做 | 確認 uvicorn，打 http://localhost:8000/api/explore 看看 |
| 手機寬度首頁可以左右捲 | `<li>` 少了 `min-w-0`（測過：被撐到 518px） | 對照步驟 78 |
| 卡片上站跟站之間的線差一小截才接到下一站 | 圓點和站名不一樣高（我一開始就是這樣） | 圓點 `h-4 w-4`、站名 `leading-4`，對照步驟 78 |

### 📌 這一段的 3 個重點

1. **開關＝`<label>` 包著 checkbox**，`checked` 用資料庫的值：成功才變、出錯不變；成功不跳通知、出錯才跳。沒登入灰掉只是方便，真正擋的是後端。
2. **小白板預設 `staleTime` 是 0**：首頁每次出現都會重問「其他人的路線」，所以編輯頁改了開關，不用特別讓首頁的資料作廢。
3. **grid、flex 裡要 `truncate`，格子要加 `min-w-0`**：不然長的字會把格子撐開，整頁左右捲。

### 6. 小測驗

（提示：每題都可以用「如果不這樣做，會發生什麼壞事？」來想。）

1. 開關的 `checked` 為什麼用 `trip.is_public`，不自己用 `useState` 記「有沒有勾」？
2. 沒登入的時候開關已經灰掉、按不了了，7 上後端的「登入之後才能公開到探索」（`403`）還需要嗎？
3. `ShareBox` 改完開關，只讓 `["trip", 行程編號]` 作廢，沒有動 `["explore"]`。為什麼回首頁，「其他人的路線」還是新的？
4. 卡片的 `<li>` 拿掉 `min-w-0`，手機上會怎樣？為什麼？

<details>
<summary>點開看解答</summary>

1. 資料庫才是真的。自己記的話，一按就勾起來了，可是後端可能擋下來（例如 `403`、`400`），畫面寫「公開」，其實沒公開。用 `trip.is_public`，要後端存好、重抓回來才變；出錯就不變，再跳紅色通知（測過）。
2. 需要。前端灰掉只是讓人知道不能按。有人可以不透過網頁，直接用 `/docs`、`curl` 打 `PUT /api/trips/{id}/public`，前端完全管不到，後端才是真的關卡（第 8 課學過）。
3. 小白板預設 `staleTime` 是 0，資料一拿到就算舊的。`ExploreSection` 每次出現在畫面上，都會再問一次後端，所以拿到的是新的。
4. 很長的行程名稱會把卡片撐開，整頁可以左右捲（測過：390px 的手機被撐到 518px）。grid 裡的格子預設「至少跟內容一樣寬」，`truncate` 不換行，名字多長格子就多寬。`min-w-0` 讓格子可以比內容窄，`truncate` 才截得掉。

</details>

#### 你的實作紀錄（2026-11-28）

- 5 個檔案（`types.ts`、`api.ts`、`ShareBox.tsx`、`ExploreSection.tsx`、`page.tsx`）跟教材**一字不差**。型別檢查、lint 都通過。
- 你的開發伺服器（3000）送出來的 CSS 有這一段新用到的 class（`accent-ink`、`basis-full`、`leading-4`、`pl-7`），這次沒有快取的問題。
- 用無頭瀏覽器打開**你的** 3000，`/api` 轉到測試用的後端和 `pretest16`（不動你的資料：測完你的資料庫還是 4 個行程、0 個公開），開始前的測試全部再跑一次，27 項都通過：
  - 還沒有人公開時的說明；勾起來不跳通知、資料庫變 `true`。
  - 首頁卡片：前 4 站、紅藍兩條線、換天斷開、「還有 1 站」、太長的名字截掉；點卡片打開分享頁。
  - 取消勾選卡片就不見；公開中停止分享，確認視窗多一句、一起收回；再分享不會自己勾。
  - 後端回錯誤時跳紅色通知、勾勾不變；匿名行程的開關是灰的。
  - 最多 6 張；手機一排一張、不會左右捲。
  - 主控台沒有錯誤（測試故意擋掉 Google 地圖產生的錯誤、故意回 400 的那一次不算）。
