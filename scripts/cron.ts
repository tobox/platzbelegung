/**
 * Einfacher Zeitplaner für den Spielimport (läuft im Docker-Dienst „cron“).
 * Standard: alle 2 Stunden zwischen 6 und 22 Uhr (Europe/Berlin).
 */
import { createDb } from "../src/db";
import { syncMatches } from "../src/lib/fussballde/sync";

const HOURS = (process.env.IMPORT_HOURS ?? "6,8,10,12,14,16,18,20,22").split(",").map(Number);
const db = createDb();

function berlinHour(d = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23" }).formatToParts(d);
  return Number(parts.find((p) => p.type === "hour")?.value);
}

let lastRunKey = "";
async function tick() {
  const now = new Date();
  const key = `${now.toISOString().slice(0, 10)}-${berlinHour(now)}`;
  if (HOURS.includes(berlinHour(now)) && key !== lastRunKey) {
    lastRunKey = key;
    try {
      const r = await syncMatches(db);
      console.log(new Date().toISOString(), r.ok ? "OK" : "FEHLER", `neu ${r.created}, geändert ${r.updated}, abgesetzt ${r.cancelled}`, r.messages.join(" | "));
    } catch (e) {
      console.error(new Date().toISOString(), "Import fehlgeschlagen:", e);
    }
  }
}

console.log(`Spielimport geplant um ${HOURS.join(", ")} Uhr (Europe/Berlin).`);
tick();
setInterval(tick, 60_000);
