#!/usr/bin/env bash
# 自動部署（第 11 課第 4 段）
#
# 誰會執行它：
#   - GitHub Actions：用「部署專用的金鑰」SSH 進來。主機只准這把金鑰執行這個腳本
#     （~/.ssh/authorized_keys 那一行開頭的 command=），傳過來的只有「要部署哪個 commit」
#   - 手動：./scripts/deploy.sh <40 個字的 commit 編號>
#
# 做的事：
#   1. 檢查要部署的版本：一定要是 main 上的 commit
#   2. 設定檔（compose、nginx）切到那一版；映像檔也用那一版（GHCR 上用 commit 編號當 tag）
#   3. 先跑資料庫遷移，成功了才換上新容器，nginx 重新讀設定
#   4. 檢查網站有沒有活著；沒活著 → 自動退回上一次成功的版本
set -euo pipefail

REPO="$HOME/travel-scheduler"
LAST_GOOD="$HOME/.deployed-sha"   # 上一次部署成功的版本
LOG="$HOME/logs/deploy.log"
HEALTH_URL="https://travel-scheduler.dev/api/health"
COMPOSE=(docker compose -f docker-compose.prod.yml)

log() { echo "[$(date '+%F %T')] $*"; }

# 換成某一版：設定檔、映像檔都用那一版
# （用 && 串起來：任何一步失敗，後面就不做，整個算失敗）
switch_to() {
  local sha=$1
  git reset --quiet --hard "$sha" &&
    IMAGE_TAG=$sha "${COMPOSE[@]}" pull --quiet migrate backend worker frontend &&
    # 先單獨跑資料庫遷移：失敗的話，舊的容器還沒被換掉，網站不會斷
    IMAGE_TAG=$sha "${COMPOSE[@]}" run --rm -T migrate &&
    IMAGE_TAG=$sha "${COMPOSE[@]}" up -d &&
    "${COMPOSE[@]}" exec -T nginx nginx -t -q &&
    "${COMPOSE[@]}" exec -T nginx nginx -s reload
}

# 網站有沒有活著：直接問這台主機的 nginx（不經過 DNS），最多等 60 秒
healthy() {
  for _ in $(seq 1 30); do
    if curl -fsS --max-time 5 --resolve travel-scheduler.dev:443:127.0.0.1 "$HEALTH_URL" >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

main() {
  # SSH 進來時，GitHub 傳的字放在 SSH_ORIGINAL_COMMAND；手動跑時是第一個參數
  local sha="${SSH_ORIGINAL_COMMAND:-${1:-}}"

  # 只接受 40 個字的 commit 編號，其他任何東西（例如想執行別的指令）一律拒絕
  if [[ ! "$sha" =~ ^[0-9a-f]{40}$ ]]; then
    echo "用法：deploy.sh <40 個字的 commit 編號>" >&2
    exit 2
  fi

  # 輸出同時寫進 log 檔（GitHub Actions 上也看得到）
  mkdir -p "$(dirname "$LOG")"
  exec > >(tee -a "$LOG") 2>&1

  # 同一時間只准一個部署：別的部署在跑，就最多等 10 分鐘
  exec 9>"$HOME/.deploy.lock"
  flock -w 600 9

  cd "$REPO"
  git fetch --quiet origin main
  if ! git merge-base --is-ancestor "$sha" origin/main; then
    log "❌ $sha 不是 main 上的 commit，不部署"
    exit 4
  fi

  local prev=""
  if [[ -f "$LAST_GOOD" ]]; then
    prev=$(<"$LAST_GOOD")
  fi

  log "🚀 部署 $sha（上一次成功：${prev:-沒有紀錄}）"
  if switch_to "$sha" && healthy; then
    echo "$sha" >"$LAST_GOOD"
    # 刪掉 7 天前建的、沒在用的映像檔（要退回更舊的版本時，會再從 GHCR 下載）
    docker image prune -af --filter "until=168h" >/dev/null
    log "✅ 部署成功"
    return 0
  fi

  log "❌ 新版本沒有通過檢查，最後幾行 log："
  "${COMPOSE[@]}" logs --tail 20 backend frontend || true

  if [[ -n "$prev" && "$prev" != "$sha" ]]; then
    log "↩️ 退回上一次成功的版本 $prev"
    if switch_to "$prev" && healthy; then
      log "↩️ 已退回，網站正常"
    else
      log "‼️ 退回也失敗了，要手動處理"
    fi
  fi
  exit 1
}

# 整個檔案讀完才開始跑：部署時 git 會換掉這個檔案本身，這樣寫才不會跑到一半讀到新的內容
main "$@"
exit
