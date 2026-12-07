import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { clubs, teams, teamTrainers, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Kontakt eines Trainers als vCard (nur für angemeldete Nutzer). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; userId: string }> }) {
  if (!(await getCurrentUser())) return new Response("Bitte anmelden.", { status: 401 });
  const { id, userId } = await params;
  const row = db
    .select({ name: users.name, email: users.email, phone: users.phone, team: teams.name, club: clubs.name })
    .from(teamTrainers)
    .innerJoin(users, eq(users.id, teamTrainers.userId))
    .innerJoin(teams, eq(teams.id, teamTrainers.teamId))
    .innerJoin(clubs, eq(clubs.id, teams.clubId))
    .where(and(eq(teamTrainers.teamId, Number(id)), eq(teamTrainers.userId, Number(userId))))
    .get();
  if (!row) return new Response("Nicht gefunden.", { status: 404 });

  const parts = row.name.trim().split(/\s+/);
  const last = parts.length > 1 ? parts.pop()! : "";
  const vcard = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(parts.join(" "))};;;`,
    `FN:${esc(row.name)}`,
    `ORG:${esc(row.club)}`,
    `TITLE:${esc(`Trainer ${row.team}`)}`,
    row.phone ? `TEL;TYPE=CELL:${esc(row.phone)}` : null,
    `EMAIL;TYPE=INTERNET:${esc(row.email)}`,
    "END:VCARD",
  ]
    .filter(Boolean)
    .join("\r\n");
  const file = row.name.replace(/[^\p{L}\d]+/gu, "_");
  return new Response(vcard + "\r\n", {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${file}.vcf"; filename*=UTF-8''${encodeURIComponent(file)}.vcf`,
      "Cache-Control": "private, no-store",
      Expires: "0",
    },
  });
}
