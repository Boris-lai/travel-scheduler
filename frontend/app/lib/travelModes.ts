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
