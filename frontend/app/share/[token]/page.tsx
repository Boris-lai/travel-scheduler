"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";

import DayTabs from "@/app/components/DayTabs";
import RouteRail from "@/app/components/RouteRail";
import TripMap from "@/app/components/TripMap";
import TripMeta from "@/app/components/TripMeta";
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
      <div className="mt-2">
        <TripMeta days={trip.days} startDate={trip.start_date} />
      </div>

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
