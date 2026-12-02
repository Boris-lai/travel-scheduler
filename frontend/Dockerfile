# 前端的映像檔，分兩段：
# 第一段「建」：裝全部套件、npm run build（工具很多、很大）
# 第二段「跑」：只拿建好的成品，映像檔小很多

# ---------- 第一段：建 ----------
FROM node:24.22.3-alpine AS build
WORKDIR /app

# 先只複製套件清單、裝套件（跟後端一樣：只改程式時，這一層直接用上次的）
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# 這兩個要在「建」的時候就知道：Next.js 會把它們寫進建好的程式裡
# NEXT_PUBLIC_GOOGLE_MAPS_API_KEY：瀏覽器地圖的金鑰
# BACKEND_URL：/api 要轉給誰（next.config.ts 用）
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
ARG BACKEND_URL
ENV NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_API_KEY \
    BACKEND_URL=$BACKEND_URL \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- 第二段：跑 ----------
FROM node:24.22.3-alpine
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# standalone：server.js 和它真的用到的套件；static、public：瀏覽器要下載的檔案
# --chown=node:node：檔案交給 node 這個使用者（不用最高權限跑）
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public

USER node
CMD ["node", "server.js"]
