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
