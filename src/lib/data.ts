import "server-only";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db, type DB } from "@/db";
import {
  bookings,
  closures,
  clubs,
  fields,
  matches,
  seasons,
  slotCancellations,
  teams,
  trainingSlots,
  venues,
} from "@/db/schema";
import { computeOccupancy, type OccupancyInput } from "./occupancy";

export async function loadOccupancyInput(from: string, to: string, d: DB = db): Promise<OccupancyInput> {
  const seasonRows = d
    .select()
    .from(seasons)
    .where(and(lte(seasons.startDate, to), gte(seasons.endDate, from)))
    .all();
  const [slotRows, cancelRows, closureRows, bookingRows, matchRows, teamRows] = [
    d.select().from(trainingSlots).all(),
    d
      .select()
      .from(slotCancellations)
      .where(and(gte(slotCancellations.date, from), lte(slotCancellations.date, to)))
      .all(),
    d
      .select()
      .from(closures)
      .where(and(lte(closures.startDate, to), gte(closures.endDate, from)))
      .all(),
    d.select().from(bookings).where(and(gte(bookings.date, from), lte(bookings.date, to))).all(),
    d.select().from(matches).where(and(gte(matches.date, from), lte(matches.date, to))).all(),
    d.select().from(teams).all(),
  ];
  const seasonIds = new Set(seasonRows.map((s) => s.id));
  return {
    seasons: seasonRows,
    slots: slotRows.filter((s) => seasonIds.has(s.seasonId)),
    cancellations: cancelRows,
    closures: closureRows,
    bookings: bookingRows,
    matches: matchRows,
    teams: new Map(teamRows.map((t) => [t.id, { name: t.name, clubId: t.clubId, fussballDeTeamId: t.fussballDeTeamId }])),
  };
}

export async function getOccupancy(from: string, to: string, d: DB = db) {
  return computeOccupancy(await loadOccupancyInput(from, to, d), from, to);
}

export function getMasterData(d: DB = db) {
  const clubRows = d.select().from(clubs).orderBy(asc(clubs.sortOrder), asc(clubs.name)).all();
  const venueRows = d.select().from(venues).orderBy(asc(venues.sortOrder), asc(venues.name)).all();
  const fieldRows = d.select().from(fields).orderBy(asc(fields.sortOrder), asc(fields.name)).all();
  const teamRows = d.select().from(teams).orderBy(asc(teams.sortOrder), asc(teams.name)).all();
  return { clubs: clubRows, venues: venueRows, fields: fieldRows, teams: teamRows };
}

/** Standort, unter dem die Sporthallen geführt werden */
export const HALL_VENUE = "Hallen";

/** IDs aller Hallen-„Plätze“ (Felder des Standorts „Hallen“) */
export function hallFieldIds(d: DB = db): Set<number> {
  return new Set(
    d
      .select({ id: fields.id })
      .from(fields)
      .innerJoin(venues, eq(venues.id, fields.venueId))
      .where(eq(venues.name, HALL_VENUE))
      .all()
      .map((r) => r.id),
  );
}

export const isHallField = (fieldId: number | null | undefined, d: DB = db) => fieldId != null && hallFieldIds(d).has(fieldId);

export function getClosuresBetween(from: string, to: string, d: DB = db) {
  return d
    .select()
    .from(closures)
    .where(and(lte(closures.startDate, to), gte(closures.endDate, from)))
    .all();
}

export function getCurrentSeason(date: string, d: DB = db) {
  return d
    .select()
    .from(seasons)
    .where(and(lte(seasons.startDate, date), gte(seasons.endDate, date)))
    .get();
}

