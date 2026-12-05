#!/bin/sh
# Sichert die SQLite-Datenbank nach /opt/platzbelegung/backups (14 Tage aufbewahrt) und die Teamfotos nach backups/teamfotos.
set -e
cd "$(dirname "$0")"
mkdir -p backups
if docker compose ps --status running app | grep -q app; then
  STAMP=$(date +%Y%m%d-%H%M%S)
  docker compose exec -T app node -e "
    const D=require('better-sqlite3');
    new D(process.env.DATABASE_PATH).backup('/data/backup.db').then(()=>console.log('ok'))" >/dev/null
  docker compose cp app:/data/backup.db "backups/app-$STAMP.db"
  docker compose exec -T app rm -f /data/backup.db
  find backups -name 'app-*.db' -mtime +14 -delete
  # Teamfotos (kumulativ, alte Saisons bleiben erhalten)
  mkdir -p backups/teamfotos
  docker compose cp app:/data/teamfotos/. backups/teamfotos 2>/dev/null || true
  echo "Backup: backups/app-$STAMP.db"
fi
