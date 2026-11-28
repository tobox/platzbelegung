import fs from "node:fs";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq, sql } from "drizzle-orm";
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
    for (const t of ["JFV A1", "JFV B1", "JFV B2", "JFV C1", "JFV C2", "JFV D1", "JFV D2", "JFV D3"]) expect(clubOf(t)).toBe("JFV");
    for (const t of ["TSV C1", "TSV C2", "TSV E1", "TSV E2", "TSV F1", "TSV F2/3", "TSV F4", "TSV G1", "TSV G2", "TSV Bambini", "TSV Mä B", "TSV Mä F", "Aktive TSV1"]) expect(clubOf(t)).toBe("TSV");
  });

  it("benennt bestehende Teams per Migration einheitlich um", () => {
    // Datenbank mit altem Stand (nur erste Migration), dann alte Namen anlegen und weiter migrieren
    const db = createDb(":memory:");
    migrate(db, { migrationsFolder: path.join(__dirname, "../drizzle") });
    seedBaseData(db);
    const jfv = db.select().from(clubs).where(eq(clubs.shortName, "JFV")).get()!;
    const fsg = db.select().from(clubs).where(eq(clubs.shortName, "FSG")).get()!;
    db.insert(teams).values([{ clubId: jfv.id, name: "D1" }, { clubId: fsg.id, name: "FSG_C_1" }]).run();
    const sqlText = fs.readFileSync(path.join(__dirname, "../drizzle/0001_einheitliche_teamnamen.sql"), "utf8");
    for (const stmt of sqlText.split("--> statement-breakpoint")) if (stmt.trim()) db.run(sql.raw(stmt));
    const names = db.select().from(teams).all().map((t) => t.name);
    expect(names).toContain("JFV D1");
    expect(names).toContain("FSG C1");
    expect(names).not.toContain("D1");
  });
});
