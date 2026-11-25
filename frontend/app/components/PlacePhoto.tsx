"use client";

import { usePlacePhoto } from "@/app/lib/usePlacePhoto";

type Props = {
  destinationId: number;
  name: string; // 景點名稱：圖片載不出來、或用螢幕閱讀器的人，會看到（聽到）這個
};

// 搜尋結果卡片上的照片：捲到畫面附近才去拿，下面標出拍照的人
export default function PlacePhoto({ destinationId, name }: Props) {
  // 什麼時候拿、怎麼拿，都在 usePlacePhoto 裡；這裡只管畫出來
  const { boxRef, photo, isError } = usePlacePhoto(destinationId);

  return (
    <figure>
      {/* 框的比例先固定好：照片還沒到也先佔好位置，卡片才不會突然變高 */}
      <div ref={boxRef} className="aspect-[16/10] bg-platform">
        {photo && (
          // 點照片：到 Google 地圖看這張照片的大圖
          <a
            href={photo.maps_uri ?? undefined}
            target="_blank"
            rel="noreferrer"
          >
            {/* 不用 next/image：它會把照片抓到我們的伺服器、縮小後存起來，Google 不准存照片 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={name}
              className="h-full w-full object-cover"
            />
          </a>
        )}
        {(photo === null || isError) && (
          <p className="flex h-full items-center justify-center text-sm text-ink-2">
            {isError ? "照片載入失敗" : "沒有照片"}
          </p>
        )}
      </div>

      {/* Google 規定：照片要標出拍照的人，在地圖以外的地方還要寫 Google Maps */}
      {photo && (
        <figcaption className="flex justify-between gap-3 px-4 pt-2 text-xs text-ink-2">
          {photo.author_name && (
            <span className="truncate">
              照片：
              <a
                href={photo.author_uri ?? undefined}
                target="_blank"
                rel="noreferrer"
                className="font-bold hover:underline"
              >
                {photo.author_name}
              </a>
            </span>
          )}
          <span className="ml-auto shrink-0">Google Maps</span>
        </figcaption>
      )}
    </figure>
  );
}
