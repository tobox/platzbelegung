import { ageGroupLabel } from "./ageGroup";
import { teamPlays } from "./teamMatching";
import { PRE_KICKOFF_MIN } from "./fussballde/normalize";
import { conflicts } from "./conflicts";
import { eachDay, fromMinutes, isoWeekday, toMinutes } from "./time";

export type EntryKind = "training" | "booking" | "match";

export interface OccupancyEntry {
  key: string;
  kind: EntryKind;
  /** cancelled = Training abgesagt, Platz frei */
  cancelled: boolean;
  date: string;
  startTime: string;
  endTime: string;
  fieldId: number;
  quarterMask: number;
  teamId: number | null;
  clubId: number | null;
  title: string;
  subtitle?: string;
  slotId?: number;
  bookingId?: number;
  matchId?: number;
  cancellationId?: number;
  cancelReason?: string | null;
  matchStatus?: string;
  /** Altersklasse bei Spielen, z. B. "D-Jugend", "Senioren" */
  ageLabel?: string | null;
  /** nur Trainings: Team spielt an diesem Tag auswärts (Platz wahrscheinlich frei) */
  awayMatch?: { opponent: string; kickoffTime: string; venue: string | null };
  /** nur Spiele: Anpfiff (Belegung beginnt 30 Min. früher) */
  kickoffTime?: string;
  /** nur Spiele: Link zu fussball.de */
  url?: string | null;
  /** Für Heimspiele reserviertes Zeitfenster (kein Training) */
  reserved?: boolean;
  /** Ein abgesagtes Training, dessen Zeitraum inzwischen (teilweise) neu gebucht wurde */
  takenOver?: boolean;
}

export interface OccupancyInput {
  seasons: { id: number; startDate: string; endDate: string }[];
  slots: {
    id: number;
    seasonId: number;
    teamId: number;
    fieldId: number;
    quarterMask: number;
    weekday: number;
    startTime: string;
    endTime: string;
    kind?: string;
    validFrom?: string | null;
    validTo?: string | null;
    note?: string | null;
  }[];
  cancellations: { id: number; slotId: number; date: string; reason: string | null }[];
  closures: { startDate: string; endDate: string; fieldId: number | null; reason: string }[];
  bookings: {
    id: number;
    date: string;
    startTime: string;
    endTime: string;
    fieldId: number;
    quarterMask: number;
    teamId: number;
    note: string | null;
  }[];
  matches: {
    id: number;
    date: string;
    kickoffTime: string;
    durationMin: number;
    fieldId: number | null;
    quarterMask: number;
    status: string;
    homeTeamName: string;
    awayTeamName: string;
    url?: string | null;
    homeFdTeamId?: string | null;
    awayFdTeamId?: string | null;
    venueText?: string | null;
    homeScore?: number | null;
    awayScore?: number | null;
    competition: string | null;
    ageGroup?: string | null;
    teamId: number | null;
    homeClubId: number | null;
    awayClubId: number | null;
  }[];
  teams: Map<number, { name: string; clubId: number; fussballDeTeamId?: string | null }>;
}

export function isClosed(
  closures: OccupancyInput["closures"],
  date: string,
  fieldId: number,
): { reason: string } | undefined {
  return closures.find(
    (c) => c.startDate <= date && date <= c.endDate && (c.fieldId === null || c.fieldId === fieldId),
  );
}

/** Beginn der Platzbelegung: 30 Minuten vor dem Anpfiff. */
export function matchStartTime(kickoff: string): string {
  return fromMinutes(Math.max(toMinutes(kickoff) - PRE_KICKOFF_MIN, 0));
}

/** Ende der Platzbelegung; `durationMin` zählt ab Beginn der Belegung (inkl. 30 Min. vor Anpfiff). */
export function matchEndTime(kickoff: string, durationMin: number): string {
  return fromMinutes(Math.min(toMinutes(kickoff) - PRE_KICKOFF_MIN + durationMin, 23 * 60 + 59));
}

/**
 * Berechnet alle Belegungen im Zeitraum [from, to] (inklusive).
 * Trainings aus dem Wochenplan werden expandiert; Absagen markieren sie als frei,
 * Sperrzeiten entfernen sie. Buchungen und Spiele mit zugeordnetem Platz kommen hinzu.
 */
export function computeOccupancy(input: OccupancyInput, from: string, to: string): OccupancyEntry[] {
  const out: OccupancyEntry[] = [];
  const cancelIdx = new Map(input.cancellations.map((c) => [`${c.slotId}|${c.date}`, c]));
  const team = (id: number | null) => (id == null ? undefined : input.teams.get(id));

  for (const date of eachDay(from, to)) {
    const wd = isoWeekday(date);
    const activeSeasons = new Set(
      input.seasons.filter((s) => s.startDate <= date && date <= s.endDate).map((s) => s.id),
    );
    for (const slot of input.slots) {
      if (slot.weekday !== wd || !activeSeasons.has(slot.seasonId)) continue;
      if ((slot.validFrom && date < slot.validFrom) || (slot.validTo && date > slot.validTo)) continue;
      if (isClosed(input.closures, date, slot.fieldId)) continue;
      const c = cancelIdx.get(`${slot.id}|${date}`);
      const t = team(slot.teamId);
      out.push({
        key: `t-${slot.id}-${date}`,
        kind: "training",
        cancelled: !!c,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        fieldId: slot.fieldId,
        quarterMask: slot.quarterMask,
        teamId: slot.teamId,
        clubId: t?.clubId ?? null,
        title: t?.name ?? "Training",
        subtitle:
          (slot.kind === "spielbetrieb" ? "reserviert für Heimspiele" : "Training") +
          (slot.note ? ` · ${slot.note}` : ""),
        reserved: slot.kind === "spielbetrieb",
        slotId: slot.id,
        cancellationId: c?.id,
        cancelReason: c?.reason ?? null,
      });
    }
  }

  for (const b of input.bookings) {
    if (b.date < from || b.date > to) continue;
    const t = team(b.teamId);
    out.push({
      key: `b-${b.id}`,
      kind: "booking",
      cancelled: false,
      date: b.date,
      startTime: b.startTime,
      endTime: b.endTime,
      fieldId: b.fieldId,
      quarterMask: b.quarterMask,
      teamId: b.teamId,
      clubId: t?.clubId ?? null,
      title: t?.name ?? "Buchung",
      subtitle: b.note ? `Zusatztraining · ${b.note}` : "Zusatztraining",
      bookingId: b.id,
    });
  }

  for (const m of input.matches) {
    if (m.fieldId == null || m.status === "abgesetzt") continue;
    if (m.date < from || m.date > to) continue;
    const t = team(m.teamId);
    out.push({
      key: `m-${m.id}`,
      kind: "match",
      cancelled: false,
      date: m.date,
      startTime: matchStartTime(m.kickoffTime),
      kickoffTime: m.kickoffTime,
      url: m.url ?? null,
      endTime: matchEndTime(m.kickoffTime, m.durationMin),
      fieldId: m.fieldId,
      quarterMask: m.quarterMask,
      teamId: m.teamId,
      clubId: t?.clubId ?? m.homeClubId ?? m.awayClubId ?? null,
      title:
        m.homeScore != null && m.awayScore != null
          ? `${m.homeTeamName} ${m.homeScore}:${m.awayScore} ${m.awayTeamName}`
          : `${m.homeTeamName} – ${m.awayTeamName}`,
      subtitle: m.competition ?? "Spiel",
      matchId: m.id,
      matchStatus: m.status,
      ageLabel: ageGroupLabel(m.ageGroup),
    });
  }

  // Trainings ausblenden, wenn das Team zur selben Zeit ein Heimspiel (auf unseren Plätzen) hat
  const homeGames = input.matches.filter((m) => m.fieldId != null && m.status !== "abgesetzt");
  if (homeGames.length) {
    const hidden = new Set<string>();
    for (const e of out) {
      if (e.kind !== "training" || e.reserved || e.teamId == null) continue;
      const team = input.teams.get(e.teamId);
      if (!team) continue;
      const clash = homeGames.some((m) => {
        if (m.date !== e.date) return false;
        const start = matchStartTime(m.kickoffTime);
        const end = matchEndTime(m.kickoffTime, m.durationMin);
        if (!(start < e.endTime && e.startTime < end)) return false;
        return (
          m.teamId === e.teamId ||
          teamPlays(team, { clubId: m.homeClubId, teamName: m.homeTeamName, fdTeamId: m.homeFdTeamId ?? null }, m.ageGroup ?? null) ||
          teamPlays(team, { clubId: m.awayClubId, teamName: m.awayTeamName, fdTeamId: m.awayFdTeamId ?? null }, m.ageGroup ?? null)
        );
      });
      if (clash) hidden.add(e.key);
    }
    for (let i = out.length - 1; i >= 0; i--) if (hidden.has(out[i].key)) out.splice(i, 1);
  }

  // Trainings von Teams, die an dem Tag auswärts spielen (Spielort nicht auf unseren Plätzen)
  const awayGames = input.matches.filter((m) => m.fieldId == null && m.status !== "abgesetzt");
  if (awayGames.length) {
    for (const e of out) {
      if (e.kind !== "training" || e.cancelled || e.reserved || e.teamId == null) continue;
      const team = input.teams.get(e.teamId);
      if (!team) continue;
      for (const m of awayGames) {
        if (m.date !== e.date) continue;
        const home = teamPlays(team, { clubId: m.homeClubId, teamName: m.homeTeamName, fdTeamId: m.homeFdTeamId ?? null }, m.ageGroup ?? null);
        const away = !home && teamPlays(team, { clubId: m.awayClubId, teamName: m.awayTeamName, fdTeamId: m.awayFdTeamId ?? null }, m.ageGroup ?? null);
        if (home || away) {
          e.awayMatch = { opponent: home ? m.awayTeamName : m.homeTeamName, kickoffTime: m.kickoffTime, venue: m.venueText ?? null };
          break;
        }
      }
    }
  }

  // Abgesagte Trainings, deren Zeitraum neu gebucht wurde (Buchung oder Spiel), kennzeichnen.
  // Andere Trainings, die sich den Platz schon vorher geteilt haben, zählen nicht.
  const active = out.filter((e) => !e.cancelled && e.kind !== "training");
  for (const e of out) {
    if (e.cancelled) e.takenOver = active.some((a) => conflicts(e, a));
  }

  out.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.startTime.localeCompare(b.startTime) ||
      a.fieldId - b.fieldId ||
      a.quarterMask - b.quarterMask,
  );
  return out;
}

/** Spiele in einem für Heimspiele reservierten Zeitfenster sind kein Konflikt. */
export function isExpectedOverlap(a: OccupancyEntry, b: OccupancyEntry): boolean {
  return (a.kind === "match" && !!b.reserved) || (b.kind === "match" && !!a.reserved);
}

/** Alle Konfliktpaare zwischen aktiven Belegungen. */
export function conflictPairs(entries: OccupancyEntry[]): [OccupancyEntry, OccupancyEntry][] {
  const active = entries.filter((e) => !e.cancelled);
  const out: [OccupancyEntry, OccupancyEntry][] = [];
  for (let i = 0; i < active.length; i++)
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      if (a.date !== b.date) continue;
      if (conflicts(a, b) && !isExpectedOverlap(a, b)) out.push([a, b]);
    }
  return out;
}

/** Aktive (nicht abgesagte) Belegungen, die mit dem Kandidaten kollidieren. */
export function activeConflicts(
  entries: OccupancyEntry[],
  candidate: { fieldId: number; date: string; startTime: string; endTime: string; quarterMask: number },
  ignoreKey?: string,
): OccupancyEntry[] {
  return entries.filter((e) => !e.cancelled && e.key !== ignoreKey && conflicts(candidate, e));
}

