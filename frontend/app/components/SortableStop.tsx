"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import LegInfo from "@/app/components/LegInfo";
import RouteRail from "@/app/components/RouteRail";
import TimePopover from "@/app/components/TimePopover";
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

        {next && <LegInfo from={item} to={next} onModeChange={onModeChange} />}
      </div>
    </li>
  );
}
