"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import TripMeta from "../components/TripMeta";
import { addAnonTrip, removeAnonTrip } from "@/app/lib/anonTrips";
import { createTrip, deleteTrip } from "@/app/lib/api";
import { useMe } from "@/app/lib/useMe";
import { useMyTrips } from "@/app/lib/useMyTrips";

export default function TripsPage() {
  const router = useRouter(); // 用程式換頁
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [days, setDays] = useState(3);
  const [startDate, setStartDate] = useState(""); // 沒選就是空字串
  const { data: me } = useMe();
  // 登入了是帳號的行程，沒登入是這台電腦的匿名行程
  const { data: trips, isPending, isError } = useMyTrips();

  // 行程列表舊了：兩種都作廢，畫面上用到的那一種會重抓
  function refreshTrips() {
    queryClient.invalidateQueries({ queryKey: ["trips"] });
    queryClient.invalidateQueries({ queryKey: ["anonTrips"] });
  }

  // useMutation：會「改資料」的動作（新增、刪除）。呼叫 mutate(...) 才真的送出
  const create = useMutation({
    mutationFn: createTrip,
    onSuccess: (trip) => {
      if (trip.edit_token) {
        // 沒登入建立的：把鑰匙收進瀏覽器，之後打這個行程的 API 才會帶上
        addAnonTrip({ ...trip, edit_token: trip.edit_token });
      }
      refreshTrips();
      router.push(`/trips/${trip.id}`); // 建好直接進編輯頁
    },
  });

  const remove = useMutation({
    mutationFn: deleteTrip,
    onSuccess: (_, tripId) => {
      removeAnonTrip(tripId); // 如果是匿名行程，鑰匙也丟掉；不是的話，什麼都不會發生
      refreshTrips();
    },
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    create.mutate({ title: title.trim(), days, start_date: startDate || null });
  }

  function handleDelete(tripId: number, tripTitle: string) {
    if (confirm(`確定要刪除「${tripTitle}」嗎？景點池和每日行程會一起刪掉。`)) {
      remove.mutate(tripId);
    }
  }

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
}
