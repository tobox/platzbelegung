import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { describe, expect, it } from "vitest";
import { createDb } from "@/db";
import { seedBaseData } from "@/db/seed";
import { reservations, resources, users } from "@/db/schema";
import { approverIdsWith, formatRange, overlappingWith } from "@/lib/reservations";

function setup() {
  const db = createDb(":memory:");
  migrate(db, { migrationsFolder: path.join(__dirname, "../drizzle") });
  seedBaseData(db);
  return db;
}

describe("Reservierungen", () => {
  it("legt die vier Ressourcen per Migration an", () => {
    const names = setup().select().from(resources).all().map((r) => r.name);
    expect(names).toEqual(["Fußballbus", "Besprechungsraum Jugendzentrum", "Besprechungsraum Gebäude D", "Bereich unter dem Balkon"]);
  });

  it("erkennt Überschneidungen nur bei aktiven Reservierungen derselben Ressource", () => {
    const db = setup();
    const [bus, raum] = db.select().from(resources).all();
    db.insert(reservations).values([
      { resourceId: bus.id, purpose: "A", start: "2026-12-05T08:00", end: "2026-12-05T14:00", status: "bestaetigt" },
      { resourceId: bus.id, purpose: "B", start: "2026-12-05T13:00", end: "2026-12-05T18:00", status: "abgelehnt" },
      { resourceId: raum.id, purpose: "C", start: "2026-12-05T10:00", end: "2026-12-05T11:00" },
    ]).run();
    expect(overlappingWith(db, { resourceId: bus.id, start: "2026-12-05T12:00", end: "2026-12-05T15:00" }).map((r) => r.purpose)).toEqual(["A"]);
    expect(overlappingWith(db, { resourceId: bus.id, start: "2026-12-05T14:00", end: "2026-12-05T15:00" })).toHaveLength(0);
  });

  it("benachrichtigt Berechtigte, ersatzweise Admins", () => {
    const db = setup();
    const u = (name: string, role: "ADMIN" | "TRAINER", can = false) =>
      db.insert(users).values({ name, email: `${name}@x.de`, passwordHash: "x", role, canApproveReservations: can }).returning().get().id;
    const admin = u("admin", "ADMIN");
    const t1 = u("t1", "TRAINER");
    expect(approverIdsWith(db, t1)).toEqual([admin]);
    const t2 = u("t2", "TRAINER", true);
    expect(approverIdsWith(db, t1)).toEqual([t2]);
    expect(approverIdsWith(db, t2)).toEqual([]);
  });

  it("formatiert Zeiträume", () => {
    expect(formatRange("2026-12-05T08:00", "2026-12-05T14:00")).toBe("Sa., 05.12. 08:00–14:00");
    expect(formatRange("2026-12-05T08:00", "2026-12-06T18:00")).toBe("Sa., 05.12. 08:00 – So., 06.12. 18:00");
  });
});

import { canUseReservations } from "@/lib/reservations";
import { clubs, teams } from "@/db/schema";
import { eq } from "drizzle-orm";
describe("Zugang zu Reservierungen", () => {
  it("nur TSV/JFV-Trainer, Admins und Berechtigte", () => {
    const db = setup();
    const id = (s: string) => db.select().from(clubs).where(eq(clubs.shortName, s)).get()!.id;
    const fcTeam = db.insert(teams).values({ clubId: id("FC07"), name: "FC07 X" }).returning().get().id;
    const tsvTeam = db.insert(teams).values({ clubId: id("TSV"), name: "TSV X" }).returning().get().id;
    const u = (clubId: number | null, teamIds: number[], role = "TRAINER", can = false) => ({ role, clubId, teamIds, canApproveReservations: can });
    expect(canUseReservations(db, u(id("TSV"), []))).toBe(true);
    expect(canUseReservations(db, u(id("JFV"), []))).toBe(true);
    expect(canUseReservations(db, u(id("FC07"), [fcTeam]))).toBe(false);
    expect(canUseReservations(db, u(null, [tsvTeam]))).toBe(true);
    expect(canUseReservations(db, u(id("Italia"), [], "ADMIN"))).toBe(true);
    expect(canUseReservations(db, u(id("FSG"), [], "TRAINER", true))).toBe(true);
    expect(canUseReservations(db, null)).toBe(false);
  });
});
