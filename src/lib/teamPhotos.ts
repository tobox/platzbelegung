import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { seasons, teamPhotos } from "@/db/schema";

/** Fotos liegen neben der Datenbank im Daten-Volume: <data>/teamfotos/<saison>/<team>-<kennung>.webp */
export const PHOTO_DIR = path.join(path.dirname(path.resolve(process.env.DATABASE_PATH ?? "./data/app.db")), "teamfotos");
export const MAX_UPLOAD_BYTES = 30 * 1024 * 1024;
const LARGE = 2000;
const SMALL = 800;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "saison";

export const photoUrl = (file: string, small = false) => `/teamfotos/${file}${small ? "-klein" : ""}.webp`;

/** Bild drehen, verkleinern, Metadaten (GPS!) entfernen und als WebP speichern. */
export async function savePhoto(teamId: number, seasonId: number, input: Buffer) {
  const sharp = (await import("sharp")).default;
  const season = db.select().from(seasons).where(eq(seasons.id, seasonId)).get();
  if (!season) throw new Error("Saison nicht gefunden");
  const rel = `${slug(season.name.replace(/^Saison\s*/i, ""))}/${teamId}-${crypto.randomBytes(4).toString("hex")}`;
  fs.mkdirSync(path.join(PHOTO_DIR, path.dirname(rel)), { recursive: true });
  // .rotate() ohne Argument dreht nach EXIF; toFile() schreibt ohne Metadaten
  const base = sharp(input, { failOn: "none", limitInputPixels: 120_000_000 }).rotate();
  const large = await base.clone().resize(LARGE, LARGE, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(PHOTO_DIR, `${rel}.webp`));
  await base.clone().resize(SMALL, SMALL, { fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(PHOTO_DIR, `${rel}-klein.webp`));
  return { file: rel, width: large.width, height: large.height };
}

export function getTeamPhoto(teamId: number, seasonId: number | undefined) {
  if (!seasonId) return undefined;
  return db.select().from(teamPhotos).where(and(eq(teamPhotos.teamId, teamId), eq(teamPhotos.seasonId, seasonId))).get();
}

export function getTeamPhotos(teamIds: number[], seasonId: number | undefined) {
  if (!seasonId || !teamIds.length) return new Map<number, typeof teamPhotos.$inferSelect>();
  const rows = db.select().from(teamPhotos).where(and(inArray(teamPhotos.teamId, teamIds), eq(teamPhotos.seasonId, seasonId))).all();
  return new Map(rows.map((r) => [r.teamId, r]));
}

/** Pfad einer ausgelieferten Datei, abgesichert gegen „../“. */
export function resolvePhotoFile(parts: string[]): string | null {
  const p = path.resolve(PHOTO_DIR, ...parts);
  return p.startsWith(PHOTO_DIR + path.sep) && p.endsWith(".webp") ? p : null;
}
