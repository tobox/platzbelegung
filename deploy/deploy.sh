#!/bin/sh
# Aktualisiert die App auf die neueste Version (läuft auf dem Server).
set -e
cd "$(dirname "$0")"
./backup.sh
docker compose pull
docker compose up -d --remove-orphans
docker image prune -f >/dev/null
sleep 5
docker compose ps
