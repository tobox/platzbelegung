import { and, eq } from "drizzle-orm";
import type { DB } from "./index";
import { clubs, fields, seasons, teams, trainingSlots } from "./schema";
import { VENUES } from "./seed";
import {
  PART_MASK,
  PSEUDO_CLUBS,
  SEASON,
  TRAINING_SLOTS_2026_27,
  WINTER,
  type ClubKey,
} from "./seed-data/training-2026-27";

const CLUB_NAMES: Record<Exclude<ClubKey, "GAST" | "SONST">, string> = {
  JFV: "JFV Bensheim/Auerbach",
  TSV: "TSV Auerbach",
  FC07: "FC 07 Bensheim",
  ITALIA: "FC Italia/SKV Amed Bensheim",
  FSG: "FSG Bensheim",
};

/** Teams laut Vereinsangabe (zusätzlich zu den im PDF genannten). */
export const KNOWN_TEAMS: Partial<Record<ClubKey, string[]>> = {
  JFV: ["JFV A1", "JFV B1", "JFV B2", "JFV C1", "JFV C2", "JFV D1", "JFV D2", "JFV D3", "JFV Torwarttraining B/C", "JFV Torwarttraining D"],
  TSV: [
    "Aktive TSV1", "Aktive TSV2", "Soma TSV", "AH-Spezial", "AH-Royal",
    "TSV C1", "TSV C2", "TSV E1", "TSV E2", "TSV F1", "TSV F2/3", "TSV F4", "TSV G1", "TSV G2", "TSV Bambini",
    "TSV Mä B", "TSV Mä C/D", "TSV Mä D/E", "TSV Mä F", "TSV Torwarttraining E",
  ],
};

function ageGroupOf(name: string): string | null {
  if (/^Spielbetrieb/.test(name)) return null;
  if (/aktive|soma|ah-|senioren/i.test(name)) return "Senioren";
  if (/bambini/i.test(name)) return "G-Junioren";
  if (/mä|mäd/i.test(name)) return "Juniorinnen";
  const m = name.match(/(?:^|\s)([A-G])[\d/_ ]|(?:^|\s)([A-G])$/);
  const letter = m?.[1] ?? m?.[2];
  return letter ? `${letter}-Junioren` : null;
}

/**
 * Überträgt den Wochenplan aus dem PDF (Saison 2026/27) in die Datenbank.
 * Läuft nur, wenn für die Saison noch keine Slots existieren.
 */
export function seedTrainingPlan(db: DB): { created: number; skipped: boolean } {
  return db.transaction((tx) => {
    let season = tx.select().from(seasons).where(eq(seasons.name, SEASON.name)).get();
    if (!season) season = tx.insert(seasons).values(SEASON).returning().get();
    if (tx.select().from(trainingSlots).where(eq(trainingSlots.seasonId, season.id)).get()) {
      return { created: 0, skipped: true };
    }

    const clubIds = new Map<ClubKey, number>();
    for (const [key, name] of Object.entries(CLUB_NAMES) as [ClubKey, string][]) {
      const c = tx.select().from(clubs).where(eq(clubs.name, name)).get();
      if (!c) throw new Error(`Verein ${name} fehlt – zuerst seedBaseData ausführen`);
      clubIds.set(key, c.id);
    }
    for (const key of ["GAST", "SONST"] as const) {
      const p = PSEUDO_CLUBS[key];
      let c = tx.select().from(clubs).where(eq(clubs.name, p.name)).get();
      if (!c) c = tx.insert(clubs).values({ ...p, sortOrder: key === "GAST" ? 50 : 60 }).returning().get();
      clubIds.set(key, c.id);
    }

    const fieldIds = new Map<string, number>();
    for (const v of VENUES)
      for (const f of v.fields) {
        const row = tx.select().from(fields).where(eq(fields.name, f.name)).get();
        if (row) fieldIds.set(f.key, row.id);
      }

    let order = 0;
    const teamCache = new Map<string, number>();
    const teamId = (club: ClubKey, name: string) => {
      const cid = clubIds.get(club)!;
      const k = `${cid}|${name}`;
      if (teamCache.has(k)) return teamCache.get(k)!;
      let t = tx.select().from(teams).where(and(eq(teams.clubId, cid), eq(teams.name, name))).get();
      if (!t) t = tx.insert(teams).values({ clubId: cid, name, ageGroup: ageGroupOf(name), sortOrder: order++ }).returning().get();
      teamCache.set(k, t.id);
      return t.id;
    };
    for (const [club, names] of Object.entries(KNOWN_TEAMS) as [ClubKey, string[]][]) names.forEach((n) => teamId(club, n));

    let created = 0;
    for (const s of TRAINING_SLOTS_2026_27) {
      const fieldId = fieldIds.get(s.field);
      if (!fieldId) throw new Error(`Platz ${s.field} unbekannt`);
      const name = s.matchWindow ? `Spielbetrieb ${s.team}` : s.team;
      tx.insert(trainingSlots)
        .values({
          seasonId: season.id,
          teamId: teamId(s.club, name),
          fieldId,
          quarterMask: PART_MASK[s.part],
          weekday: s.day,
          startTime: s.start,
          endTime: s.end,
          kind: s.matchWindow ? "spielbetrieb" : "training",
          validFrom: s.winter ? WINTER.startDate : null,
          validTo: s.winter ? WINTER.endDate : (s.validUntil ?? null),
          note: s.note ?? null,
        })
        .run();
      created++;
    }
    return { created, skipped: false };
  });
}
