import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { asActor } from "@/db/audit";
import { teamPhotos } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCurrentSeason } from "@/lib/data";
import { canManageTeam } from "@/lib/permissions";
import { MAX_UPLOAD_BYTES, savePhoto } from "@/lib/teamPhotos";
import { today } from "@/lib/time";

const err = (error: string, status = 400) => Response.json({ error }, { status });

async function context(teamIdRaw: unknown) {
  const user = await getCurrentUser();
  if (!user) return { error: err("Bitte anmelden.", 401) };
  const teamId = Number(teamIdRaw);
  if (!canManageTeam(user, teamId)) return { error: err("Nur Trainer dieses Teams dürfen das Foto ändern.", 403) };
  const season = getCurrentSeason(today());
  if (!season) return { error: err("Keine aktuelle Saison angelegt.") };
  return { user, teamId, season };
}

/** Teamfoto der aktuellen Saison hochladen bzw. ersetzen. */
export async function POST(req: Request) {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_UPLOAD_BYTES + 100_000) return err("Das Foto ist zu groß (höchstens 30 MB).", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return err("Ungültige Anfrage.");
  const ctx = await context(form.get("teamId"));
  if ("error" in ctx) return ctx.error;
  asActor(ctx.user); // muss im Handler selbst stehen, damit der Benutzer für das Protokoll gilt
  if (form.get("consent") !== "1") return err("Bitte bestätige das Einverständnis zur Veröffentlichung.");
  const file = form.get("foto");
  if (!(file instanceof File) || file.size === 0) return err("Bitte ein Foto auswählen.");
  if (file.size > MAX_UPLOAD_BYTES) return err("Das Foto ist zu groß (höchstens 30 MB).", 413);

  let saved;
  try {
    saved = await savePhoto(ctx.teamId, ctx.season.id, Buffer.from(await file.arrayBuffer()));
  } catch {
    return err("Das Bild konnte nicht gelesen werden. Bitte als JPG oder PNG hochladen.");
  }
  const old = db.select().from(teamPhotos).where(and(eq(teamPhotos.teamId, ctx.teamId), eq(teamPhotos.seasonId, ctx.season.id))).get();
  const values = { ...saved, uploadedBy: ctx.user.id, consentAt: new Date().toISOString() };
  if (old) {
    db.update(teamPhotos).set(values).where(eq(teamPhotos.id, old.id)).run();
  } else {
    db.insert(teamPhotos).values({ teamId: ctx.teamId, seasonId: ctx.season.id, ...values }).run();
  }
  revalidatePath("/teams");
  revalidatePath(`/teams/${ctx.teamId}`);
  return Response.json({ ok: true });
}

/** Teamfoto der aktuellen Saison aus der Anzeige nehmen. Die Datei bleibt auf dem Server, wird aber nicht mehr ausgeliefert. */
export async function DELETE(req: Request) {
  const ctx = await context(new URL(req.url).searchParams.get("teamId"));
  if ("error" in ctx) return ctx.error;
  asActor(ctx.user); // muss im Handler selbst stehen, damit der Benutzer für das Protokoll gilt
  const old = db.select().from(teamPhotos).where(and(eq(teamPhotos.teamId, ctx.teamId), eq(teamPhotos.seasonId, ctx.season.id))).get();
  if (old) {
    db.delete(teamPhotos).where(eq(teamPhotos.id, old.id)).run();
  }
  revalidatePath("/teams");
  revalidatePath(`/teams/${ctx.teamId}`);
  return Response.json({ ok: true });
}
