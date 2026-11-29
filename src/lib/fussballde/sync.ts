import { and, eq, gte, lte } from "drizzle-orm";
import type { DB } from "@/db";
import { clubs, importRuns, matches, teams, venueMappings } from "@/db/schema";
import { addDays, today } from "../time";
import { fetchClubMatches } from "./fetch";
import { defaultDuration, normalizeVenue } from "./normalize";
import type { ParsedMatch } from "./parse";

export interface SyncResult {
  ok: boolean;
  created: number;
  updated: number;
  cancelled: number;
  messages: string[];
}

type Fetcher = (clubId: string, from: string, to: string) => Promise<ParsedMatch[]>;

/**
 * Importiert die Spielpläne aller Vereine mit fussball.de-ID.
 * Ein Spiel belegt einen Platz, wenn sein Spielort einem Platz zugeordnet ist.
 */
export async function syncMatches(
  db: DB,
  opts: { from?: string; weeks?: number; fetcher?: Fetcher } = {},
): Promise<SyncResult> {
  // Standard: zwei Wochen zurück, damit Ergebnisse nachträglich eingetragen werden
  const from = opts.from ?? addDays(today(), -Number(process.env.IMPORT_PAST_DAYS ?? 14));
  const to = addDays(opts.from && opts.from > today() ? opts.from : today(), 7 * (opts.weeks ?? Number(process.env.IMPORT_WEEKS ?? 8)));
  const fetcher = opts.fetcher ?? ((id, f, t) => fetchClubMatches(id, f, t));
  const startedAt = new Date().toISOString();

  const run = db
    .insert(importRuns)
    .values({ startedAt, status: "running" })
    .returning({ id: importRuns.id })
    .get();

  const result: SyncResult = { ok: true, created: 0, updated: 0, cancelled: 0, messages: [] };
  const clubRows = db.select().from(clubs).all().filter((c) => c.fussballDeClubId);
  const clubByFdId = new Map(clubRows.map((c) => [c.fussballDeClubId!, c.id]));

  // 1. Abrufen
  const parsed = new Map<string, ParsedMatch>();
  const fetchedClubIds: number[] = [];
  for (const club of clubRows) {
    try {
      const list = await fetcher(club.fussballDeClubId!, from, to);
      for (const m of list) {
        const prev = parsed.get(m.matchNumber);
        if (!prev || (!prev.venueText && m.venueText) || (prev.homeScore == null && m.homeScore != null)) parsed.set(m.matchNumber, m);
      }
      fetchedClubIds.push(club.id);
      result.messages.push(`${club.shortName}: ${list.length} Spiele`);
    } catch (e) {
      result.ok = false;
      result.messages.push(`${club.shortName}: Fehler – ${(e as Error).message}`);
    }
  }

  // 2. Speichern
  const teamRows = db.select().from(teams).all();
  const teamByFdId = new Map(
    teamRows.filter((t) => t.fussballDeTeamId).map((t) => [t.fussballDeTeamId!, t]),
  );
  const mappings = new Map(db.select().from(venueMappings).all().map((v) => [v.venueKey, v]));
  const seenAt = new Date().toISOString();

  db.transaction((tx) => {
    for (const m of parsed.values()) {
      if (!m.kickoffTime) continue; // ohne Anstoßzeit keine Platzbelegung möglich

      let fieldId: number | null = null;
      let quarterMask = 15;
      let venueKey: string | null = null;
      if (m.venueText) {
        venueKey = normalizeVenue(m.venueText);
        let mapping = mappings.get(venueKey);
        if (!mapping) {
          mapping = tx
            .insert(venueMappings)
            .values({ venueKey, venueText: m.venueText })
            .onConflictDoNothing()
            .returning()
            .get() ?? { venueKey, venueText: m.venueText, fieldId: null, ignore: false, quarterMask: 15 };
          mappings.set(venueKey, mapping);
        }
        if (!mapping.ignore && mapping.fieldId) {
          fieldId = mapping.fieldId;
          quarterMask = mapping.quarterMask;
        }
      }

      const team =
        (m.homeTeamId && teamByFdId.get(m.homeTeamId)) ||
        (m.awayTeamId && teamByFdId.get(m.awayTeamId)) ||
        null;
      const durationMin = team?.matchDurationMin || defaultDuration(m.ageGroup, m.matchNumber, m.competition);
      const homeClubId = (m.homeClubId && clubByFdId.get(m.homeClubId)) || null;
      const awayClubId = (m.awayClubId && clubByFdId.get(m.awayClubId)) || null;
      const status = m.cancelled ? ("abgesetzt" as const) : ("geplant" as const);

      const base = {
        homeTeamName: m.homeTeamName,
        awayTeamName: m.awayTeamName,
        homeClubId,
        awayClubId,
        homeFdTeamId: m.homeTeamId,
        awayFdTeamId: m.awayTeamId,
        teamId: team?.id ?? null,
        competition: m.competition,
        ageGroup: m.ageGroup,
        venueText: m.venueText,
        venueKey,
        status,
        url: m.url,
        homeScore: m.homeScore,
        awayScore: m.awayScore,
        lastSeenAt: seenAt,
      };
      const schedule = { date: m.date, kickoffTime: m.kickoffTime, durationMin, fieldId, quarterMask };

      const existing = tx.select().from(matches).where(eq(matches.matchNumber, m.matchNumber)).get();
      if (!existing) {
        tx.insert(matches).values({ matchNumber: m.matchNumber, ...base, ...schedule }).run();
        result.created++;
      } else {
        const next = existing.manualOverride ? base : { ...base, ...schedule };
        const changed = (Object.keys(next) as (keyof typeof next)[]).some(
          (k) => k !== "lastSeenAt" && existing[k] !== next[k],
        );
        tx.update(matches).set(next).where(eq(matches.id, existing.id)).run();
        if (changed) result.updated++;
      }
    }

    // 3. Nicht mehr gelistete künftige Spiele der erfolgreich abgerufenen Vereine absetzen
    if (fetchedClubIds.length) {
      const fetched = new Set(fetchedClubIds);
      const candidates = tx
        .select()
        .from(matches)
        .where(and(gte(matches.date, from), lte(matches.date, to), eq(matches.status, "geplant")))
        .all();
      for (const c of candidates) {
        const ofFetchedClub =
          (c.homeClubId != null && fetched.has(c.homeClubId)) ||
          (c.awayClubId != null && fetched.has(c.awayClubId));
        if (!ofFetchedClub || c.manualOverride || parsed.has(c.matchNumber)) continue;
        tx.update(matches).set({ status: "abgesetzt" }).where(eq(matches.id, c.id)).run();
        result.cancelled++;
      }
    }
  });

  db.update(importRuns)
    .set({
      finishedAt: new Date().toISOString(),
      status: result.ok ? "ok" : "error",
      created: result.created,
      updated: result.updated,
      cancelled: result.cancelled,
      message: result.messages.join("\n"),
    })
    .where(eq(importRuns.id, run.id))
    .run();

  return result;
}
