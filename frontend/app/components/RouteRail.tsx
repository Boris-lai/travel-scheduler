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
        <span
          style={{ borderLeft: legLine(mode, color) }}
          className="w-0 flex-1"
        />
      )}
    </div>
  );
}
