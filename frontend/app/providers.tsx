"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { MotionConfig } from "motion/react";
import { useState } from "react";
import { Toaster } from "react-hot-toast";

// 把 TanStack Query 的快取（QueryClient）和通知（Toaster）提供給整個網站
export default function Providers({ children }: { children: React.ReactNode }) {
  // 用 useState 建立：畫面重畫時才不會又建一個新的，把快取弄丟
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      {/* 動畫的總開關：系統設定了「減少動態效果」的人，就不做位移的動畫 */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
      {/* 通知：整個網站只要放一個。像車站的電子看板，深藍底白字，出現在畫面下方 */}
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            background: "var(--color-ink)",
            color: "var(--color-board)",
            borderRadius: "6px",
            fontWeight: 700,
          },
          // 打勾、打叉的小圖示：成功是白色，出錯是紅色
          success: {
            iconTheme: {
              primary: "var(--color-board)",
              secondary: "var(--color-ink)",
            },
          },
          error: {
            iconTheme: { primary: "#E5302F", secondary: "var(--color-board)" },
          },
        }}
      />

      <ReactQueryDevtools />
    </QueryClientProvider>
  );
}
