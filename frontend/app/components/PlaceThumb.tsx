"use client";

import { usePlacePhoto } from "@/app/lib/usePlacePhoto";

type Props = {
  destinationId: number;
  name: string;
};

// 景點池裡的小照片。位置太小，寫不下拍照的人，
// 所以點照片會打開 Google 地圖，在那裡看大圖和拍照的人（Google 允許這樣做）
export default function PlaceThumb({ destinationId, name }: Props) {
  const { boxRef, photo } = usePlacePhoto(destinationId);

  return (
    <div
      ref={boxRef}
      className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-platform"
    >
      {photo && (
        <a
          href={photo.maps_uri ?? undefined}
          target="_blank"
          rel="noreferrer"
          // 滑鼠移上去，先看到拍照的人
          title={photo.author_name ? `照片：${photo.author_name}` : undefined}
        >
          {/* 不用 next/image 的原因跟 PlacePhoto 一樣：Google 不准存照片 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.url}
            alt={name}
            className="h-full w-full object-cover"
          />
        </a>
      )}
    </div>
  );
}
