import { createDb } from "../src/db";
import { seedBaseData } from "../src/db/seed";
import { seedTrainingPlan } from "../src/db/seed-training";

const db = createDb();
seedBaseData(db);
console.log("Stammdaten (Vereine, Plätze, Spielorte, Saison) angelegt.");
const r = seedTrainingPlan(db);
console.log(r.skipped ? "Wochenplan existiert bereits – übersprungen." : `Wochenplan aus PDF übernommen: ${r.created} Slots.`);
