import { createDb } from "../src/db";
import { syncMatches } from "../src/lib/fussballde/sync";

async function main() {
  const db = createDb();
  const r = await syncMatches(db);
  console.log(new Date().toISOString(), r.ok ? "OK" : "FEHLER", `neu ${r.created}, geändert ${r.updated}, abgesetzt ${r.cancelled}`);
  for (const m of r.messages) console.log("  " + m);
  process.exit(r.ok ? 0 : 1);
}
main();
