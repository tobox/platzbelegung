import "server-only";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { clubs, teams } from "@/db/schema";
import type { SessionUser } from "@/lib/auth";
import { FZ_CLUBS } from "@/lib/fuehrungszeugnis";

/** Bestätigung Führungszeugnis: nur für Trainer von TSV Auerbach und JFV Bensheim/Auerbach (eigener Verein oder betreute Mannschaft). */
export function canUseFz(user: Pick<SessionUser, "clubId" | "teamIds">): boolean {
  const clubIds = db.select({ id: clubs.id }).from(clubs).where(inArray(clubs.shortName, FZ_CLUBS)).all().map((c) => c.id);
  if (user.clubId && clubIds.includes(user.clubId)) return true;
  if (!user.teamIds.length) return false;
  return db.select({ clubId: teams.clubId }).from(teams).where(inArray(teams.id, user.teamIds)).all().some((t) => clubIds.includes(t.clubId));
}
