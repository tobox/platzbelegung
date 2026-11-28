/** Listet Überschneidungen in einer Woche: npm run check-conflicts -- [YYYY-MM-DD] */
import { createDb } from "../src/db";
import * as s from "../src/db/schema";
import { computeOccupancy, conflictPairs } from "../src/lib/occupancy";
import { addDays, startOfWeek, today } from "../src/lib/time";

const db = createDb();
const from = startOfWeek(process.argv[2] ?? today());
const to = addDays(from, 6);
const teams = new Map(db.select().from(s.teams).all().map((t) => [t.id, { name: t.name, clubId: t.clubId }]));
const fields = new Map(db.select().from(s.fields).all().map((f) => [f.id, f.name]));
const entries = computeOccupancy(
  {
    seasons: db.select().from(s.seasons).all(),
    slots: db.select().from(s.trainingSlots).all(),
    cancellations: db.select().from(s.slotCancellations).all(),
    closures: db.select().from(s.closures).all(),
    bookings: db.select().from(s.bookings).all(),
    matches: db.select().from(s.matches).all(),
    teams,
  },
  from,
  to,
);

const pairs = conflictPairs(entries);
for (const [a, b] of pairs)
  console.log(`${a.date} ${fields.get(a.fieldId)}: ${a.startTime}–${a.endTime} ${a.title} ⟷ ${b.startTime}–${b.endTime} ${b.title}`);
console.log(`${pairs.length} Überschneidungen in der Woche ${from} – ${to}`);
