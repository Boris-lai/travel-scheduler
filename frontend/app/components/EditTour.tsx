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
