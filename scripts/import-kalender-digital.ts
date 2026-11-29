/**
 * Einmaliger Import der Reservierungen aus kalender.digital (idempotent, Duplikate werden übersprungen).
 * Im Container: docker compose exec app npx tsx scripts/import-kalender-digital.ts
 */
import { and, eq } from "drizzle-orm";
import { createDb } from "../src/db";
import { reservations, resources } from "../src/db/schema";
import { parseIcs } from "../src/lib/icsImport";

const BASE = "https://export.kalender.digital/ics";
const QS = "?past_months=3&future_months=36";
const FEEDS: Record<string, string> = {
  "Fußballbus": `${BASE}/2441257/3fd02765d87506282841/fuballbus.ics${QS}`,
  "Besprechungsraum Jugendzentrum": `${BASE}/2441258/3fd02765d87506282841/besprechungsraumjuz.ics${QS}`,
  "Besprechungsraum Gebäude D": `${BASE}/2441259/3fd02765d87506282841/besprechungsraumgebd.ics${QS}`,
  "Bereich unter dem Balkon": `${BASE}/3569828/3fd02765d87506282841/bereichunterbalkon.ics${QS}`,
};

async function main() {
  const db = createDb();
  let created = 0, skipped = 0;
  for (const [name, url] of Object.entries(FEEDS)) {
    const res = db.select().from(resources).where(eq(resources.name, name)).get();
    if (!res) { console.log(`Ressource fehlt: ${name}`); continue; }
    const r = await fetch(url);
    if (!r.ok) { console.log(`${name}: HTTP ${r.status}`); continue; }
    const events = parseIcs(await r.text());
    for (const ev of events) {
      const purpose = [ev.summary, ev.description].filter(Boolean).join(" – ").slice(0, 200) || "Reservierung";
      const exists = db.select().from(reservations)
        .where(and(eq(reservations.resourceId, res.id), eq(reservations.start, ev.start), eq(reservations.end, ev.end), eq(reservations.purpose, purpose)))
        .get();
      if (exists) { skipped++; continue; }
      db.insert(reservations).values({ resourceId: res.id, purpose, start: ev.start, end: ev.end, status: "bestaetigt", decisionNote: "aus kalender.digital übernommen" }).run();
      created++;
    }
    console.log(`${name}: ${events.length} Termine`);
  }
  console.log(`Fertig: ${created} neu, ${skipped} schon vorhanden.`);
}
main();
