#!/bin/sh
# Sichert die SQLite-Datenbank nach /opt/platzbelegung/backups (14 Tage aufbewahrt) und die Teamfotos nach backups/teamfotos, außerdem die Umami-Statistik.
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
# Besucherstatistik (Umami)
if docker compose ps --status running umami-db 2>/dev/null | grep -q umami-db; then
  STAMP=$(date +%Y%m%d-%H%M%S)
  docker compose exec -T umami-db pg_dump -U umami -Fc umami > "backups/umami-$STAMP.dump"
  find backups -name 'umami-*.dump' -mtime +14 -delete
  # Statistikdaten älter als 24 Monate löschen (so in der Datenschutzerklärung zugesagt)
  docker compose exec -T umami-db psql -q -U umami -d umami >/dev/null <<'SQL'
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['event_data', 'session_data', 'website_event', 'session'] LOOP
    IF to_regclass(t) IS NOT NULL THEN
      EXECUTE format('DELETE FROM %I WHERE created_at < now() - interval ''24 months''', t);
    END IF;
  END LOOP;
END $$;
SQL
fi
