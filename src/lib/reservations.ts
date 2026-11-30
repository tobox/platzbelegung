import { and, eq, inArray, lt, gt } from "drizzle-orm";
import type { DB } from "@/db";
import { clubs, reservations, teams, users, type Reservation } from "@/db/schema";

export const ACTIVE_STATUSES = ["angefragt", "bestaetigt"] as const;

export const STATUS_LABEL: Record<Reservation["status"], string> = {
  angefragt: "angefragt",
  bestaetigt: "bestätigt",
  abgelehnt: "abgelehnt",
  storniert: "storniert",
};

export const isValidDateTime = (s: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s);

export function canApprove(user: { role: string; canApproveReservations?: boolean } | null | undefined) {
  return !!user && (user.role === "ADMIN" || !!user.canApproveReservations);
}

/** Aktive (angefragte oder bestätigte) Reservierungen derselben Ressource, die sich zeitlich überschneiden. */
export function overlappingWith(db: DB, r: { resourceId: number; start: string; end: string; id?: number }): Reservation[] {
  return db
    .select()
    .from(reservations)
    .where(
      and(
        eq(reservations.resourceId, r.resourceId),
        inArray(reservations.status, [...ACTIVE_STATUSES]),
        lt(reservations.start, r.end),
        gt(reservations.end, r.start),
      ),
    )
    .all()
    .filter((x) => x.id !== r.id);
}

/** Empfänger für neue Anfragen: alle mit Berechtigung „Reservierungen“; gibt es niemanden, die Admins. */
export function approverIdsWith(db: DB, exceptUserId: number): number[] {
  const all = db.select({ id: users.id, role: users.role, can: users.canApproveReservations }).from(users).all();
  const approvers = all.filter((u) => u.can);
  return (approvers.length ? approvers : all.filter((u) => u.role === "ADMIN")).map((u) => u.id).filter((id) => id !== exceptUserId);
}

export function formatRange(start: string, end: string): string {
  const d = (s: string) =>
    new Date(`${s.slice(0, 10)}T12:00:00Z`).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" });
  const [sd, st] = start.split("T");
  const [ed, et] = end.split("T");
  if (sd === ed) return st === "00:00" && et === "23:59" ? `${d(start)} ganztägig` : `${d(start)} ${st}–${et}`;
  return `${d(start)} ${st} – ${d(end)} ${et}`;
}

/** Vereine, deren Trainer Bus und Räume reservieren dürfen */
export const RESERVATION_CLUBS = ["TSV", "JFV"];

/** Admins und Berechtigte „Reservierungen“ immer; sonst Trainer mit Stammverein TSV/JFV oder einem TSV-/JFV-Team. */
export function canUseReservations(
  db: DB,
  user: { role: string; clubId: number | null; teamIds: number[]; canApproveReservations?: boolean } | null | undefined,
): boolean {
  if (!user) return false;
  if (canApprove(user)) return true;
  const allowed = db.select({ id: clubs.id }).from(clubs).where(inArray(clubs.shortName, RESERVATION_CLUBS)).all().map((c) => c.id);
  if (user.clubId && allowed.includes(user.clubId)) return true;
  if (!user.teamIds.length || !allowed.length) return false;
  return db.select({ id: teams.id }).from(teams).where(and(inArray(teams.id, user.teamIds), inArray(teams.clubId, allowed))).all().length > 0;
}
