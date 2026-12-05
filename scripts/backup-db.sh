#!/usr/bin/env bash
# 每天備份資料庫：用 pg_dump 匯出成一個檔案，留最近 14 天
# 主機的 /etc/cron.d/travel-backup 每天叫它一次（第 10 課第 6 段）
set -euo pipefail
umask 077  # 備份檔裡有會員資料（包括密碼雜湊），只有自己能讀

BACKUP_DIR="$HOME/backups/db"
KEEP_DAYS=14

mkdir -p "$BACKUP_DIR"
cd "$HOME/travel-scheduler"

# 先寫到 .tmp，成功了才改成正式的名字：失敗時不會留下一個壞掉、看起來卻像備份的檔案
FILE="$BACKUP_DIR/travel-$(date -u +%Y%m%d-%H%M).dump"
rm -f "$BACKUP_DIR"/*.tmp
docker compose -f docker-compose.prod.yml exec -T db \
  pg_dump -U travel -d travel_scheduler --format=custom > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"

# 刪掉超過 KEEP_DAYS 天的舊備份
find "$BACKUP_DIR" -name "travel-*.dump" -mtime +"$KEEP_DAYS" -delete

echo "$(date -u '+%F %T') OK $FILE $(du -h "$FILE" | cut -f1)"
