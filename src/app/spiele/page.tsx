import { and, asc, gte, isNotNull, lte } from "drizzle-orm";
import { Empty, PageHeader, TabLink } from "@/components/ui";
import { db } from "@/db";
import { matches } from "@/db/schema";
import { getMasterData } from "@/lib/data";
import { ageGroupLabel } from "@/lib/ageGroup";
import { maskLabel } from "@/lib/fieldParts";
import { matchEndTime } from "@/lib/occupancy";
import { readParams, type SP } from "@/lib/searchParams";
import { addDays, formatDate, today } from "@/lib/time";

export const metadata = { title: "Spiele" };

export default async function MatchesPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const all = get("alle") === "1";
  const from = today();
  const to = addDays(from, 56);
  const { clubs, fields } = getMasterData();
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const fieldById = new Map(fields.map((f) => [f.id, f]));

  const rows = db
    .select()
    .from(matches)
    .where(and(gte(matches.date, from), lte(matches.date, to), all ? undefined : isNotNull(matches.fieldId)))
    .orderBy(asc(matches.date), asc(matches.kickoffTime))
    .all();

  const byDate = new Map<string, typeof rows>();
  for (const m of rows) byDate.set(m.date, [...(byDate.get(m.date) ?? []), m]);

  return (
    <div>
      <PageHeader
        title="Spiele"
        subtitle="Quelle: fussball.de (DFBnet) · nächste 8 Wochen"
        actions={
          <>
            <TabLink href="/spiele" active={!all}>Auf unseren Plätzen</TabLink>
            <TabLink href="/spiele?alle=1" active={all}>Alle Spiele der Vereine</TabLink>
          </>
        }
      />
      {rows.length === 0 && <Empty>Keine Spiele gefunden.</Empty>}
      <div className="space-y-4">
        {[...byDate].map(([date, list]) => (
          <div key={date} className="card overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-sm font-semibold">
              {formatDate(date, { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}
            </div>
            <ul className="divide-y divide-slate-100">
              {list.map((m) => {
                const club = clubById.get(m.homeClubId ?? m.awayClubId ?? -1);
                const field = m.fieldId ? fieldById.get(m.fieldId) : undefined;
                const off = m.status === "abgesetzt";
                return (
                  <li key={m.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm ${off ? "text-slate-400" : ""}`}>
                    <span className="w-24 shrink-0 font-mono text-xs tabular-nums">
                      {m.kickoffTime}–{matchEndTime(m.kickoffTime, m.durationMin)}
                    </span>
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: club?.color ?? "#94a3b8" }} />
                    <span className={`min-w-60 flex-1 font-medium ${off ? "line-through" : ""}`}>
                      {ageGroupLabel(m.ageGroup) && (
                        <span className="mr-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-white">{ageGroupLabel(m.ageGroup)}</span>
                      )}
                      {m.homeTeamName} – {m.awayTeamName}
                      <span className="ml-2 text-xs font-normal text-slate-500">{m.competition}</span>
                    </span>
                    <span className="text-xs text-slate-500">
                      {field ? `${field.name} · ${maskLabel(m.quarterMask)}` : m.venueText ?? "Spielort offen"}
                    </span>
                    {off && <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-700">abgesetzt</span>}
                    {m.manualOverride && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">manuell angepasst</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
