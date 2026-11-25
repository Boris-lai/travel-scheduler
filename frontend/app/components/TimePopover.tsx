"use client";
import { AnimatePresence, motion } from "motion/react";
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
}
