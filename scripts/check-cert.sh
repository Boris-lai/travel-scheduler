#!/usr/bin/env bash
# 每天檢查網站「正在用」的憑證：還有 MIN_DAYS 天以上，才去 Healthchecks.io 打卡
# 沒打卡 → Healthchecks.io 寄信。代表自動更新壞了，或 Nginx 沒有重新讀新的憑證
# 主機的 /etc/cron.d/travel-cert 每天叫它一次（第 10 課第 6 段）
set -euo pipefail
# Healthchecks.io 的打卡網址放在主機的 ~/.healthchecks（不進 git）。沒有這個檔案就不打卡
if [ -f "$HOME/.healthchecks" ]; then . "$HOME/.healthchecks"; fi

DOMAIN="travel-scheduler.dev"
MIN_DAYS="${MIN_DAYS:-20}"

# 像瀏覽器一樣連到網站拿憑證，再問「MIN_DAYS 天後還有效嗎？」（-checkend 的單位是秒）
if echo | openssl s_client -connect "$DOMAIN:443" -servername "$DOMAIN" 2>/dev/null \
    | openssl x509 -noout -checkend $((MIN_DAYS * 86400)) >/dev/null; then
  echo "$(date -u '+%F %T') OK 憑證還有 $MIN_DAYS 天以上"
  if [ -n "${HC_CERT_URL:-}" ]; then
    curl -fsS -m 10 --retry 5 -o /dev/null "$HC_CERT_URL"
  fi
else
  echo "$(date -u '+%F %T') 注意：憑證剩不到 $MIN_DAYS 天，或連不上網站"
  exit 1
fi
