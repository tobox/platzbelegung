#!/bin/sh
# Holt eine aktuelle Kopie der Produktionsdatenbank nach ./data/app.db (lokale Datenbank wird vorher gesichert).
# Aufruf: PROD_SSH=user@server npm run db:pull   (PROD_SSH kann auch in .env.local stehen)
set -e
cd "$(dirname "$0")/.."
[ -z "$PROD_SSH" ] && [ -f .env.local ] && PROD_SSH=$(sed -n 's/^PROD_SSH=//p' .env.local | tr -d '"')
[ -z "$PROD_SSH" ] && { echo "Bitte PROD_SSH=user@server setzen (Umgebung oder .env.local)."; exit 1; }
REMOTE_DIR=${PROD_DIR:-/opt/platzbelegung}
DB=${DATABASE_PATH:-./data/app.db}

echo "Erstelle Backup auf $PROD_SSH …"
FILE=$(ssh "$PROD_SSH" "sh $REMOTE_DIR/backup.sh" | sed -n 's/^Backup: //p')
[ -z "$FILE" ] && { echo "Backup auf dem Server fehlgeschlagen (läuft die App?)."; exit 1; }

TMP=$(mktemp)
scp -q "$PROD_SSH:$REMOTE_DIR/$FILE" "$TMP"
sqlite3 "$TMP" "PRAGMA integrity_check;" | grep -qx ok || { echo "Heruntergeladene Datenbank ist beschädigt."; rm -f "$TMP"; exit 1; }

mkdir -p "$(dirname "$DB")"
if [ -f "$DB" ]; then
  cp "$DB" "$DB.vor-pull-$(date +%Y%m%d-%H%M%S)"
  echo "Lokale Datenbank gesichert als $DB.vor-pull-…"
fi
rm -f "$DB-wal" "$DB-shm"
mv "$TMP" "$DB"
echo "Fertig: $DB ist jetzt ein Abzug der Produktion ($FILE)."

# Teamfotos mitnehmen (nur neue/geänderte Dateien)
PHOTOS="$(dirname "$DB")/teamfotos"
mkdir -p "$PHOTOS"
if command -v rsync >/dev/null; then
  rsync -a "$PROD_SSH:$REMOTE_DIR/backups/teamfotos/" "$PHOTOS/" && echo "Teamfotos aktualisiert: $PHOTOS"
else
  scp -qr "$PROD_SSH:$REMOTE_DIR/backups/teamfotos/." "$PHOTOS/" 2>/dev/null && echo "Teamfotos aktualisiert: $PHOTOS" || true
fi
