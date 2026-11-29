import { createDb } from "../src/db";
import { syncMatches } from "../src/lib/fussballde/sync";

async function main() {
  const db = createDb();
  // optional: npm run import -- 2026-07-01   (Spiele/Ergebnisse ab diesem Datum nachladen)
  const from = process.argv.slice(2).find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
  // Nachladen mit Datum verschickt keine Benachrichtigungen
  const r = await syncMatches(db, { from, notify: !from });
  console.log(new Date().toISOString(), r.ok ? "OK" : "FEHLER", `neu ${r.created}, geändert ${r.updated}, abgesetzt ${r.cancelled}`);
  for (const m of r.messages) console.log("  " + m);
  process.exit(r.ok ? 0 : 1);
}
main();
