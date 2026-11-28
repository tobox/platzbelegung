#!/bin/sh
set -e
DB="${DATABASE_PATH:-/data/app.db}"
if [ ! -f "$DB" ]; then
  echo "Neue Datenbank – lege Stammdaten und Wochenplan an …"
  npx tsx scripts/migrate.ts
  npx tsx scripts/seed.ts
else
  npx tsx scripts/migrate.ts
fi
exec "$@"
