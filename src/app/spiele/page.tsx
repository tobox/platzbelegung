import { and, asc, desc, gte, inArray, isNotNull, lt, lte, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { Empty, PageHeader, TabLink } from "@/components/ui";
import { db } from "@/db";
import { matches } from "@/db/schema";
import { getMasterData } from "@/lib/data";
import { ageGroupLabel } from "@/lib/ageGroup";
import { maskLabel } from "@/lib/fieldParts";
import { matchEndTime, matchStartTime } from "@/lib/occupancy";
import { readParams, type SP } from "@/lib/searchParams";
import { addDays, formatDate, today } from "@/lib/time";
import { pageDescription } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { MatchClubFilter } from "@/components/MatchClubFilter";
import { getCurrentUser } from "@/lib/auth";
import { MATCH_CLUB_COOKIE, matchClubIds, matchClubOptions, normalizeMatchClubFilter } from "@/lib/matchClubFilter";
import { berlinOffset, placeByFieldName, placeLd, postalAddress } from "@/lib/structuredData";

export const metadata = { title: "Spiele", description: pageDescription("/spiele") };

export default async function MatchesPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const all = get("alle") === "1";
  const past = get("ergebnisse") === "1";
  const seasonStart = `${Number(today().slice(0, 4)) - (Number(today().slice(5, 7)) < 7 ? 1 : 0)}-07-01`;
  const from = past ? seasonStart : today();
  const to = addDays(today(), 56);
  const q = (p: Record<string, string>) => {
    const sp = new URLSearchParams({ ...(all ? { alle: "1" } : {}), ...(past ? { ergebnisse: "1" } : {}), ...p });
    for (const [k, v] of [...sp]) if (!v) sp.delete(k);
    const s = sp.toString();
    return `/spiele${s ? `?${s}` : ""}`;
  };
  const { clubs, fields } = getMasterData();
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const fieldById = new Map(fields.map((f) => [f.id, f]));
  // Vereinsfilter: gespeichert beim Nutzer, für Besucher im Cookie
  const user = await getCurrentUser();
  const clubFilter = normalizeMatchClubFilter(user?.matchClubFilter ?? (await cookies()).get(MATCH_CLUB_COOKIE)?.value, clubs);
  const clubIds = matchClubIds(clubFilter, clubs);

  const rows = db
    .select()
    .from(matches)
    .where(
      and(
        gte(matches.date, from),
        past ? lt(matches.date, today()) : lte(matches.date, to),
        all ? undefined : isNotNull(matches.fieldId),
        clubIds ? or(inArray(matches.homeClubId, clubIds), inArray(matches.awayClubId, clubIds)) : undefined,
      ),
    )
    .orderBy(past ? desc(matches.date) : asc(matches.date), asc(matches.kickoffTime))
    .all();

  const byDate = new Map<string, typeof rows>();
  for (const m of rows) byDate.set(m.date, [...(byDate.get(m.date) ?? []), m]);

  // Kommende Spiele als schema.org-Ereignisse (für Suchmaschinen und KI-Assistenten)
  const eventsLd = past
    ? null
    : {
        "@context": "https://schema.org",
        "@graph": rows.map((m) => {
          const fieldName = m.fieldId ? fieldById.get(m.fieldId)?.name : undefined;
          const place = placeByFieldName(fieldName);
          return {
            "@type": "SportsEvent",
            name: `${m.homeTeamName} – ${m.awayTeamName}`,
            sport: "Soccer",
            startDate: `${m.date}T${m.kickoffTime}:00${berlinOffset(m.date)}`,
            eventStatus: `https://schema.org/${m.status === "abgesetzt" ? "EventCancelled" : "EventScheduled"}`,
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            homeTeam: { "@type": "SportsTeam", name: m.homeTeamName },
            awayTeam: { "@type": "SportsTeam", name: m.awayTeamName },
            ...(m.competition ? { description: m.competition } : {}),
            ...(m.url ? { url: m.url } : {}),
            location: place
              ? placeLd(place)
              : { "@type": "Place", name: fieldName ?? m.venueText ?? "Spielort offen", ...(m.venueText ? { address: postalAddress(m.venueText) } : {}) },
          };
        }),
      };

  return (
    <div>
      {eventsLd && rows.length > 0 && <JsonLd data={eventsLd} />}
      <PageHeader
        title="Spiele"
        subtitle={`Quelle: fussball.de (DFBnet) · ${past ? `Ergebnisse seit ${formatDate(seasonStart)}` : "nächste 8 Wochen"}`}
        actions={
          <>
            <TabLink href={q({ ergebnisse: "" })} active={!past}>Kommende Spiele</TabLink>
            <TabLink href={q({ ergebnisse: "1" })} active={past}>Ergebnisse</TabLink>
            <span className="mx-1 text-slate-300">|</span>
            <TabLink href={q({ alle: "" })} active={!all}>Auf unseren Plätzen</TabLink>
            <TabLink href={q({ alle: "1" })} active={all}>Alle Spiele der Vereine</TabLink>
            <span className="mx-1 text-slate-300">|</span>
            <MatchClubFilter key={clubFilter} value={clubFilter} options={matchClubOptions(clubs)} />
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
                    <span className="w-28 shrink-0 text-xs tabular-nums" title="Anstoß · Platzbelegung">
                      <span className="font-mono text-sm font-semibold">{m.kickoffTime}</span>
                      <span className="block font-mono text-[10px] text-slate-400">Platz {matchStartTime(m.kickoffTime)}–{matchEndTime(m.kickoffTime, m.durationMin)}</span>
                    </span>
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: club?.color ?? "#94a3b8" }} />
                    <span className={`min-w-60 flex-1 font-medium ${off ? "line-through" : ""}`}>
                      {ageGroupLabel(m.ageGroup) && (
                        <span className="mr-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-white">{ageGroupLabel(m.ageGroup)}</span>
                      )}
                      {m.homeTeamName}
                      {m.homeScore != null && m.awayScore != null ? (
                        <span className="mx-1.5 rounded bg-brand-700 px-1.5 py-0.5 font-mono text-xs font-bold text-white tabular-nums">
                          {m.homeScore}:{m.awayScore}
                        </span>
                      ) : (
                        " – "
                      )}
                      {m.awayTeamName}
                      <span className="ml-2 text-xs font-normal text-slate-500">{m.competition}</span>
                    </span>
                    <span className="text-xs text-slate-500">
                      {field ? `${field.name} · ${maskLabel(m.quarterMask)}` : m.venueText ?? "Spielort offen"}
                    </span>
                    {m.url && (
                      <a href={m.url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-brand-700 hover:underline">
                        fussball.de ↗
                      </a>
                    )}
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
