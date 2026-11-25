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
