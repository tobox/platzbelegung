import fs from "node:fs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { teamPhotos } from "@/db/schema";
import { resolvePhotoFile } from "@/lib/teamPhotos";

/** Teamfotos ausliefern. Kurze Cachezeit, damit gelöschte Fotos schnell aus der Anzeige verschwinden. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  const file = resolvePhotoFile(parts);
  // nur Fotos ausliefern, die aktuell einem Team zugeordnet sind (gelöschte/ersetzte Dateien bleiben liegen, sind aber nicht abrufbar)
  const rel = parts.join("/").replace(/(-klein)?\.webp$/, "");
  const known = db.select({ id: teamPhotos.id }).from(teamPhotos).where(eq(teamPhotos.file, rel)).get();
  if (!file || !known || !fs.existsSync(file)) return new Response("Nicht gefunden", { status: 404 });
  return new Response(fs.readFileSync(file), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=3600",
      // Fotos von Kindern: nicht in Suchmaschinen/Bildersuche aufnehmen und nicht für KI-Training verwenden
      "X-Robots-Tag": "noindex, noimageindex, noai, noimageai",
    },
  });
}
