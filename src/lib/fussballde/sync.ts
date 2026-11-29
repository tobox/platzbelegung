import { and, eq, gte, lte } from "drizzle-orm";
import type { DB } from "@/db";
import { clubs, fields, importRuns, matches, teams, venueMappings, type Match } from "@/db/schema";
import { sendPushWith, teamRecipientsWith } from "../pushCore";
import { teamPlays } from "../teamMatching";
import { addDays, formatDate, today } from "../time";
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
  opts: { from?: string; weeks?: number; fetcher?: Fetcher; /** Push bei neuen/verlegten/abgesetzten Heimspielen (Standard: an) */ notify?: boolean } = {},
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
  // Beim allerersten Import nicht benachrichtigen
  const hadMatches = !!db.select({ id: matches.id }).from(matches).limit(1).get();
  const events: MatchEvent[] = [];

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
        const row = tx.insert(matches).values({ matchNumber: m.matchNumber, ...base, ...schedule }).returning().get();
        result.created++;
        if (row.fieldId != null && row.status !== "abgesetzt") events.push({ kind: "neu", match: row });
      } else {
        const next = existing.manualOverride ? base : { ...base, ...schedule };
        const after = { ...existing, ...next } as Match;
        const wasHome = existing.fieldId != null && existing.status !== "abgesetzt";
        const isHome = after.fieldId != null;
        if (isHome && after.status === "abgesetzt" && existing.status !== "abgesetzt" && existing.fieldId != null) {
          events.push({ kind: "abgesetzt", match: after });
        } else if (isHome && after.status !== "abgesetzt") {
          if (!wasHome) events.push({ kind: "neu", match: after });
          else if (existing.date !== after.date || existing.kickoffTime !== after.kickoffTime || existing.fieldId !== after.fieldId)
            events.push({ kind: "verlegt", match: after, before: existing });
        }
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
        if (c.fieldId != null) events.push({ kind: "abgesetzt", match: { ...c, status: "abgesetzt" } });
      }
    }
  });

  if (opts.notify !== false && hadMatches && events.length) {
    try {
      const sent = await notifyMatchEvents(db, events, teamRows);
      if (sent) result.messages.push(`Benachrichtigungen: ${sent}`);
    } catch (e) {
      result.messages.push(`Benachrichtigungen fehlgeschlagen: ${(e as Error).message}`);
    }
  }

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

interface MatchEvent {
  kind: "neu" | "verlegt" | "abgesetzt";
  match: Match;
  before?: Match;
}

const when = (m: Pick<Match, "date" | "kickoffTime">) =>
  `${formatDate(m.date, { weekday: "short", day: "2-digit", month: "2-digit" })} ${m.kickoffTime}`;

/** Trainer der beteiligten eigenen Teams über Änderungen bei künftigen Heimspielen informieren. */
async function notifyMatchEvents(db: DB, events: MatchEvent[], teamRows: (typeof teams.$inferSelect)[]): Promise<number> {
  const now = today();
  const fieldName = new Map(db.select({ id: fields.id, name: fields.name }).from(fields).all().map((f) => [f.id, f.name]));
  let sent = 0;
  for (const ev of events) {
    const m = ev.match;
    if (m.date < now && (!ev.before || ev.before.date < now)) continue; // nur Künftiges
    const involved = teamRows.filter(
      (t) =>
        m.teamId === t.id ||
        teamPlays(t, { clubId: m.homeClubId, teamName: m.homeTeamName, fdTeamId: m.homeFdTeamId }, m.ageGroup) ||
        teamPlays(t, { clubId: m.awayClubId, teamName: m.awayTeamName, fdTeamId: m.awayFdTeamId }, m.ageGroup),
    );
    const game = `${m.homeTeamName} – ${m.awayTeamName}`;
    const place = m.fieldId != null ? fieldName.get(m.fieldId) ?? "" : "";
    for (const t of involved) {
      const userIds = teamRecipientsWith(db, t.id, -1);
      if (!userIds.length) continue;
      const payload =
        ev.kind === "neu"
          ? { title: `${t.name}: neues Heimspiel`, body: `${when(m)}, ${place} – ${game}` }
          : ev.kind === "verlegt"
            ? { title: `${t.name}: Heimspiel verlegt`, body: `${game}: jetzt ${when(m)}, ${place} (vorher ${when(ev.before!)})` }
            : { title: `${t.name}: Heimspiel abgesetzt`, body: `${when(m)}, ${place} – ${game}` };
      sent += await sendPushWith(db, userIds, { ...payload, url: `/teams/${t.id}`, tag: `spiel-${m.matchNumber}` });
    }
  }
  return sent;
}
