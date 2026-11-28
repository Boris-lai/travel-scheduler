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
