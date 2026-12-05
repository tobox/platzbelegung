import fs from "node:fs";
import { resolvePhotoFile } from "@/lib/teamPhotos";

/** Teamfotos ausliefern. Dateinamen enthalten eine Zufallskennung, daher lange cachebar. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const file = resolvePhotoFile((await params).path);
  if (!file || !fs.existsSync(file)) return new Response("Nicht gefunden", { status: 404 });
  return new Response(fs.readFileSync(file), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
