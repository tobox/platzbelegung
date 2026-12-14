import fs from "node:fs";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { buildFzPdf, fzComplete } from "@/lib/fuehrungszeugnis";
import { canUseFz } from "@/lib/fuehrungszeugnisAccess";
import { today } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Bestätigung zum erweiterten Führungszeugnis als PDF, ausgefüllt mit den Angaben aus dem eigenen Konto. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Bitte anmelden.", { status: 401 });
  if (!canUseFz(user)) return new Response("Nicht verfügbar.", { status: 403 });
  if (!fzComplete(user)) {
    const msg = encodeURIComponent("Bitte zuerst Geburtsdatum und Anschrift eintragen.");
    return new Response(null, { status: 303, headers: { Location: `/konto?fehler=${msg}#fuehrungszeugnis` } });
  }
  const logo = fs.readFileSync(path.join(process.cwd(), "src/assets/tsv-logo-fuehrungszeugnis.jpeg"));
  const pdf = await buildFzPdf(
    { name: user.name.trim(), birthDate: user.birthDate!, street: user.street!, postalCode: user.postalCode!, city: user.city! },
    today(),
    logo,
  );
  const file = `Bestaetigung-Fuehrungszeugnis-${user.name.trim().replace(/[^A-Za-z0-9ÄÖÜäöüß-]+/g, "-")}.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${file.replace(/[^\x20-\x7e]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(file)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
