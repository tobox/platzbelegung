import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createDb } from "@/db";
import { seedBaseData } from "@/db/seed";
import { seedTrainingPlan } from "@/db/seed-training";
import { clubs, fields, teams, trainingSlots } from "@/db/schema";
import { isMaskAllowed } from "@/lib/fieldParts";

function setup() {
  const db = createDb(":memory:");
  migrate(db, { migrationsFolder: path.join(__dirname, "../drizzle") });
  seedBaseData(db);
  return db;
}

describe("Startbelegung aus dem PDF", () => {
  it("legt alle Slots mit gültigen Platzteilen an und ist idempotent", () => {
    const db = setup();
    const r = seedTrainingPlan(db);
    expect(r.created).toBeGreaterThan(130);
    expect(seedTrainingPlan(db).skipped).toBe(true);
    const fieldById = new Map(db.select().from(fields).all().map((f) => [f.id, f]));
    for (const s of db.select().from(trainingSlots).all()) {
      expect(isMaskAllowed(s.quarterMask, fieldById.get(s.fieldId)!.division)).toBe(true);
      expect(s.startTime < s.endTime).toBe(true);
    }
  });

  it("ordnet die Teams den richtigen Vereinen zu", () => {
    const db = setup();
    seedTrainingPlan(db);
    const clubOf = (name: string) => {
      const t = db.select().from(teams).where(eq(teams.name, name)).get()!;
      return db.select().from(clubs).where(eq(clubs.id, t.clubId)).get()!.shortName;
    };
    for (const t of ["A1", "B1", "B2", "JFV C1", "JFV C2", "D1", "D2", "D3"]) expect(clubOf(t)).toBe("JFV");
    for (const t of ["TSV C1", "TSV C2", "E1", "E2", "F1", "F2/3", "F4", "G1", "G2", "Bambini", "Mä B", "F-Mäd", "Aktive TSV1"]) expect(clubOf(t)).toBe("TSV");
  });
});
