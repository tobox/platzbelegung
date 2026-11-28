#!/bin/sh
# Einmalige Einrichtung auf Debian 13 (trixie). Als root ausführen:
#   sh setup-server.sh <deploy-benutzer>
set -e
DEPLOY_USER="${1:?Aufruf: sh setup-server.sh <benutzer>}"

apt-get update
apt-get install -y docker.io docker-compose docker-cli sqlite3
systemctl enable --now docker
usermod -aG docker "$DEPLOY_USER"

mkdir -p /opt/platzbelegung
chown "$DEPLOY_USER":"$DEPLOY_USER" /opt/platzbelegung

# Tägliches Backup um 3:30 Uhr
echo "30 3 * * * $DEPLOY_USER /opt/platzbelegung/backup.sh >/dev/null 2>&1" > /etc/cron.d/platzbelegung-backup

echo "Fertig. Bitte als $DEPLOY_USER neu einloggen (Docker-Gruppe)."
