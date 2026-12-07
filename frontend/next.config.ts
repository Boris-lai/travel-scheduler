import type { NextConfig } from "next";

// 前端把 /api/... 轉給誰。開發時是你電腦上的 uvicorn；
// 正式環境（Docker）建映像檔時給 http://backend:8000（Compose 裡後端的名字）
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // standalone：建好之後只留跑起來需要的檔案，Docker 映像檔比較小
  output: "standalone",
  // 回應裡不要有「X-Powered-By: Next.js」：少告訴別人我們用什麼（跟 Nginx 不顯示版本號一樣）
  poweredByHeader: false,
  // SSE 經過轉送時，壓縮會讓訊息被存起來、最後才一次送出，所以關掉
  compress: false,
  // 瀏覽器打 /api/... 到前端（3000），由前端轉給後端（8000）
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
