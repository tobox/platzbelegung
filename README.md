# Fußball in Bensheim

Erreichbar unter https://fussball-bensheim.de (früher platzbelegung.tobox.de).

Webanwendung für die gemeinsame Platzbelegung von JFV Bensheim/Auerbach, TSV Auerbach, FC 07 Bensheim, FC Italia/SKV Amed Bensheim und FSG Bensheim.

- **Öffentlich (ohne Login):** Wochen- und Tagesansicht aller Plätze (Training, Spiele, Absagen), Spielliste, Teamseiten
- **Trainer (Login):** Trainings der eigenen Teams absagen und freigeben, freigegebene Plätze übernehmen, Zusatztermine buchen
- **Admin:** Trainer, Teams, Plätze, Saisons, Sperrzeiten und Wochenplan pflegen; Spielimport und Spielort-Zuordnung
- **Spiele** kommen automatisch von fussball.de (Vereinsspielpläne). Ein Spiel belegt einen Platz, wenn sein Spielort einem Platz zugeordnet ist.

Technik: Next.js 15 (App Router, Server Actions), SQLite mit Drizzle ORM, Tailwind CSS.

## Installation mit Docker (Server)

```bash
cp .env.example .env          # ggf. COOKIE_SECURE=true setzen, wenn per HTTPS erreichbar
docker compose build
docker compose up -d
docker compose exec app npx tsx scripts/create-admin.ts admin@verein.de "Vorname Nachname"
```

- Die App läuft auf Port 3000. Für HTTPS einen Reverse Proxy (z. B. Caddy, Traefik oder nginx) davorschalten.
- Beim ersten Start werden automatisch angelegt:
  - die Vereine,
  - die Plätze mit den fussball.de-Spielorten,
  - die Saison 2026/27,
  - der Wochenplan aus dem PDF „Trainingszeiten Fußball TSV/JFV Saison 2026/27“ (Stand 19.11.2026).
- Der Dienst `cron` lädt die Spiele alle 2 Stunden zwischen 6 und 22 Uhr. Die Uhrzeiten legt `IMPORT_HOURS` fest.
- **Backup:** Es genügt die Datei `app.db` im Volume `data`, zum Beispiel so:
  ```bash
  docker compose exec app sh -c 'sqlite3 /data/app.db ".backup /data/backup.db"'
  ```
  Alternativ das Volume kopieren, während die App gestoppt ist.

## Deployment auf den eigenen Server (fussball-bensheim.de)

Ablauf: Ein Push auf `main` startet GitHub Actions. Dort laufen Tests, Typprüfung und Linter, danach wird das Docker-Image gebaut und in die GitHub Container Registry (ghcr.io) geschoben. Der Server lädt nur das fertige Image, gebaut wird dort nichts. Die App lauscht auf `127.0.0.1:3000`, und der vorhandene Webserver leitet die Domain dorthin weiter.

### Einmalige Einrichtung

1. **GitHub:** Ein Repository anlegen und den Code nach `main` pushen. Die Action baut das Image `ghcr.io/tobox/platzbelegung`.
   Unter *GitHub → Packages → Paket → Package settings* die Sichtbarkeit auf *Public* stellen.
   Alternativ: Auf dem Server mit einem Token anmelden, das das Recht `read:packages` hat: `docker login ghcr.io`.
2. **DNS:** A- bzw. AAAA-Einträge für `fussball-bensheim.de` und `www.fussball-bensheim.de` anlegen, die auf die IP des Servers zeigen.
3. **Server vorbereiten** (als root, `<user>` ist der Benutzer für Deployments):
   ```bash
   scp deploy/setup-server.sh root@SERVER:/tmp/ && ssh root@SERVER sh /tmp/setup-server.sh <user>
   scp deploy/docker-compose.yml deploy/deploy.sh deploy/backup.sh deploy/.env.example <user>@SERVER:/opt/platzbelegung/
   ssh <user>@SERVER
   cd /opt/platzbelegung && cp .env.example .env && nano .env     # IMAGE=ghcr.io/tobox/platzbelegung (bereits voreingestellt)
   ./deploy.sh
   docker compose exec app npx tsx scripts/create-admin.ts deine@mail.de "Dein Name"
   ```
4. **Webserver:** Die passende Vorlage einrichten, `deploy/nginx.conf` oder `deploy/apache.conf`. Danach das HTTPS-Zertifikat holen:
   ```bash
   certbot --apache -d fussball-bensheim.de -d www.fussball-bensheim.de   # bzw. --nginx
   ```
   `www.` wird per 301 auf die Adresse ohne www umgeleitet (siehe Vorlagen), damit Anmeldung, Push-Abos und die installierte App nur an einer Adresse hängen.
   Verzeichnis (`/opt/platzbelegung`) und Image-Name (`ghcr.io/tobox/platzbelegung`) behalten ihren bisherigen Namen.

### Updates

- **Von Hand:** Nach dem Push und erfolgreicher Action `ssh <user>@SERVER /opt/platzbelegung/deploy.sh` ausführen. Das Skript sichert zuerst die Datenbank, lädt dann das neue Image und startet neu. Migrationen laufen beim Start automatisch.
- **Automatisch nach jedem Push:**
  - Unter *Settings → Secrets and variables → Actions* folgende Werte anlegen:
    - die Variable `DEPLOY_ENABLED=true`
    - die Secrets `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` (ein eigener SSH-Schlüssel nur für Deployments) und `DEPLOY_KNOWN_HOSTS` (Ausgabe von `ssh-keyscan SERVER`)
  - Den öffentlichen Deploy-Schlüssel auf dem Server in `~/.ssh/authorized_keys` des Deploy-Benutzers eintragen, beschränkt auf das Deploy-Skript:
    `restrict,command="/opt/platzbelegung/deploy.sh" ssh-ed25519 AAAA… github-actions-deploy@platzbelegung`
- **Zurück auf eine ältere Version:** In der `.env` `TAG=<commit-sha>` setzen und `./deploy.sh` ausführen.

### Backups

`backup.sh` läuft täglich um 3:30 Uhr (über `/etc/cron.d`) und vor jedem Deploy. Die Sicherungen liegen in `/opt/platzbelegung/backups` und werden 14 Tage aufbewahrt. Am besten zusätzlich extern sichern. Die Umami-Statistik wird als `umami-*.dump` mitgesichert. Dabei werden Statistikdaten gelöscht, die älter als 24 Monate sind (so steht es in der Datenschutzerklärung).

### Besucherstatistik (Umami)

Umami läuft selbst gehostet und ohne Cookies in zwei Containern (`umami`, `umami-db`) neben der App. Die beiden brauchen zusammen etwa 300 MB RAM. Einmalig einrichten:

1. `docker-compose.yml`, `backup.sh` und `.env.example` auf den Server kopieren. In der `.env` die Werte `UMAMI_DB_PASSWORD` und `UMAMI_APP_SECRET` setzen, jeweils erzeugt mit `openssl rand -hex 32`, und `UMAMI_SCRIPT_URL` übernehmen.
2. DNS-Eintrag für `statistik.fussball-bensheim.de` auf den Server legen. Den Apache-Block aus `deploy/apache.conf` einrichten, dann `a2ensite statistik.fussball-bensheim.de` und `certbot --apache -d statistik.fussball-bensheim.de` ausführen.
3. `./deploy.sh` ausführen. Dann auf https://statistik.fussball-bensheim.de mit `admin` / `umami` anmelden und das Passwort sofort ändern.
4. In Umami unter *Settings → Websites* die Website `fussball-bensheim.de` anlegen. Die Website-ID in der `.env` als `UMAMI_WEBSITE_ID` eintragen und noch einmal `./deploy.sh` ausführen. Erst danach bindet die App das Script ein.

Klicks werden über das Attribut `data-umami-event="Name"` an Links und Buttons gezählt. Bisher gibt es: Route Google/Apple, Ort teilen, Seite teilen, Kontakt speichern.

## Entwicklung

```bash
npm install
npm run setup                 # Migration + Stammdaten + Wochenplan (Datenbank in ./data/app.db)
npm run create-admin -- admin@example.org "Admin" geheim123
npm run import                # Spiele von fussball.de laden
npm run dev                   # http://localhost:3000
```

Weitere Befehle:

| Befehl | Zweck |
|---|---|
| `npm test` | Unit-Tests (Vitest) |
| `npm run check-conflicts -- 2026-12-01` | Überschneidungen einer Woche auflisten |
| `npm run db:generate` | Migration nach Schemaänderung erzeugen |
| `npm run db:pull` | Kopie der Produktionsdatenbank nach `./data/app.db` holen (vorher `PROD_SSH=user@server` setzen, z. B. in `.env.local`; die lokale Datenbank wird vorher gesichert) |

## Web-App und Push-Benachrichtigungen

- Die Seite ist als Web-App installierbar: Android/Chrome „App installieren“, iPhone „Teilen → Zum Home-Bildschirm“. Manifest: `src/app/manifest.ts`, Service Worker: `public/sw.js`, Symbole: `public/icons/`.
- Push braucht einmalig VAPID-Schlüssel in der `.env` (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`). Erzeugen mit `npx tsx scripts/vapid-keys.ts` (im Container: `docker compose exec app npx tsx scripts/vapid-keys.ts`). Danach `./deploy.sh`. Ohne Schlüssel ist Push einfach ausgeschaltet.
- Trainer aktivieren Push unter *Mein Konto* je Gerät. Auf dem iPhone geht das erst ab iOS 16.4 und nur, wenn die Seite auf dem Home-Bildschirm liegt.
- Benachrichtigt wird (`src/lib/push.ts`, ausgelöst in `src/app/actions/trainer.ts`):
  - Trainer des Teams: Training abgesagt bzw. Absage zurückgenommen, freigegebener Platz von einem anderen Team übernommen
  - auf Wunsch: jeder frei gewordene Platz
  - Trainer der beteiligten Teams: neues, verlegtes oder abgesetztes Heimspiel (künftige Spiele auf unseren Plätzen; ausgelöst beim Spielimport in `src/lib/fussballde/sync.ts`, nicht beim Erstimport oder beim Nachladen mit Datum)

## Begriffe und Datenmodell

- **Platzteile:** Ein Platz ist ganz, in Hälften oder in Vierteln teilbar (Feld `division` 1/2/4). Belegungen speichern die Viertel als Bitmaske:
  - 1a = 1, 1b = 2, 2a = 4, 2b = 8
  - 1. Hälfte = 3, 2. Hälfte = 12, ganzer Platz = 15

  Eine Überschneidung liegt vor, wenn gleicher Platz, gleiche Zeit und gemeinsame Viertel zusammenkommen.
- **Wochenplan:** Feste Trainingszeiten je Saison. Einträge können befristet sein, z. B. auf die Winterzeit 01.11.–31.03. Die Art „reserviert für Heimspiele“ ist für die Spieltags-Blöcke am Samstag gedacht.
- **Absage:** Ein abgesagtes Training gibt seinen Platzteil frei. Andere Trainer sehen den Termin unter „Freie Plätze“ und können ihn übernehmen. Danach kann die Absage nicht mehr zurückgenommen werden.
- **Sperrzeiten:** Ferien, Frost oder Platzsperren, für alle Plätze oder einen einzelnen. Trainings entfallen in dieser Zeit.
- **Spiele:**
  - Importiert über `ajax.club.matchplan` von fussball.de. Das ist ein inoffizieller Endpunkt, ändert fussball.de das HTML, muss `src/lib/fussballde/parse.ts` angepasst werden. Die Tests in `tests/fussballde.test.ts` nutzen gespeicherte echte Antworten.
  - Spiele zwischen zwei der Vereine werden über die Spielkennung nur einmal gespeichert.
  - Verlegte Spiele bekommen den neuen Termin, nicht mehr gelistete Spiele werden als „abgesetzt“ markiert.
  - Manuell angepasste Spiele überschreibt der Import nicht.
  - **Ergebnisse:** Der Import lädt standardmäßig auch die letzten 14 Tage (`IMPORT_PAST_DAYS`) und trägt Ergebnisse nach. fussball.de verschleiert die Ziffern mit einer eigenen Schriftart; `src/lib/fussballde/score.ts` liest die Zuordnung aus deren Glyphennamen. Ältere Spiele lädt man einmalig nach mit `npm run import -- 2026-07-01` (im Container: `docker compose exec app npx tsx scripts/import-matches.ts 2026-07-01`).
  - Unbekannte Spielorte erscheinen unter *Verwaltung → Spiele & Import* und müssen dort einem Platz zugeordnet oder als fremder Platz markiert werden.
- **Kabinen:** sind vorgesehen, aber noch nicht umgesetzt.

## Impressum, Datenschutz und Design

- Die Angaben für Impressum und Datenschutz stehen zentral in `src/lib/legal.ts` (Betreiber: Angaben von tobox.de/impressum, Stand 29.11.2026).
- Das Farbschema nutzt das Vereinsrot `#cc0001` (siehe `src/app/globals.css`). Das Logo liegt unter `public/logo-tsv-auerbach.png`.
- Die Vereinsfarben im Belegungsraster folgen der Legende des Trainingszeiten-PDFs und lassen sich unter *Verwaltung → Vereine* ändern.

## Wochenplan aus dem PDF

Die Übertragung steht in `src/db/seed-data/training-2026-27.ts` und läuft nur, solange die Saison noch keinen Wochenplan hat.

**Zuordnungen:**
- Teams nach Verein:
  - JFV: A1, B1, B2, JFV C1/C2, D1–D3
  - TSV: TSV C1/C2, E1, E2, F1, F2/3, F4, G1, G2, Bambini (im PDF „G3“), Mädchenteams und Senioren
- Torwarttrainings belegen jeweils ein Viertel.
- Weitere Belegungen außerhalb der fünf Vereine:
  - Gastvereine in der Winterzeit (Fehlheim, Gronau, Schwanheim, Schönberg) laufen unter „Gastvereine (Winterzeit)“.
  - Schulen und Talentförderung laufen unter „Schulen & Talentförderung“.

**Noch zu prüfen:**
- „???“ am Mittwoch auf der 2. Hälfte des Kunstrasens FC 07 (Platzhalter-Team „FC07 (unbekannt)“)
- „F + TW-BC“ am Donnerstag (als F4 angenommen)
- Beginn der Goethe-Schule (14:00 angenommen)
- „Bis 10:00“ am Samstag (ab 09:00 angenommen)
