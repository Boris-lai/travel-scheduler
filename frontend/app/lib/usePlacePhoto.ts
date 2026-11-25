import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { getDestinationPhoto } from "@/app/lib/api";

// 景點照片：框捲到畫面附近才去拿（每拿一張都算 Google 的額度）
// 搜尋結果的卡片（PlacePhoto）和景點池的小照片（PlaceThumb）都用這個
export function usePlacePhoto(destinationId: number) {
  const boxRef = useRef<HTMLDivElement>(null); // 照片的框，等一下請瀏覽器盯著它
  const [nearScreen, setNearScreen] = useState(false); // 框有沒有捲到畫面附近過

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    // 請瀏覽器幫忙盯著這個框：進到畫面、或離畫面不到 200px，就通知我們
    const observer = new IntersectionObserver(
      // 瀏覽器有時會一次送好幾筆（例如很快就捲過去），只要有一筆說「進來了」就算
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearScreen(true);
          observer.disconnect(); // 看到一次就夠了，不用再盯
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(box);
    // 收拾：框不見了（例如換搜別的城市），也不用再盯
    return () => observer.disconnect();
  }, []);

  const { data: photo, isError } = useQuery({
    queryKey: ["photo", destinationId], // 卡片和景點池用同一個 key：同一個景點只拿一次
    queryFn: () => getDestinationPhoto(destinationId),
    enabled: nearScreen, // 還沒捲到附近，就先不要拿
    staleTime: Infinity, // 這一頁開著的時候，同一個景點不要拿第二次（又算一次額度）
    retry: false,
  });

  // boxRef 交給用的人，放到照片的框上
  return { boxRef, photo, isError };
}
