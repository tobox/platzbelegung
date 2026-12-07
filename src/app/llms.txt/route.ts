import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clubs, teams } from "@/db/schema";
import { PUBLIC_PAGES, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Übersicht für KI-Assistenten (Format nach https://llmstxt.org) */
export function GET() {
  const rows = db
    .select({ id: teams.id, name: teams.name, ageGroup: teams.ageGroup, club: clubs.name })
    .from(teams)
    .innerJoin(clubs, eq(clubs.id, teams.clubId))
    .orderBy(asc(clubs.sortOrder), asc(teams.sortOrder), asc(teams.name))
    .all();
  const text = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "Die Seite gehört zu keinem einzelnen Verein, sondern zeigt die gemeinsame Belegung der Bensheimer Sportplätze (Weiherhaus, Berliner Ring) und – im Winter – der Sporthallen. Spieltermine und Ergebnisse stammen von fussball.de. Angezeigte Zeiten sind Ortszeit (Europe/Berlin).",
    "",
    "## Seiten",
    "",
    ...PUBLIC_PAGES.map((p) => `- [${p.title}](${SITE_URL}${p.path}): ${p.description}`),
    "",
    "## Teams",
    "",
    ...rows.map((t) => `- [${t.name}](${SITE_URL}/teams/${t.id}): ${[t.club, t.ageGroup].filter(Boolean).join(", ")} – Trainingszeiten, Trainer, nächste Termine`),
    "",
  ].join("\n");
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
