import Link from "next/link";
import { DayGrid } from "@/components/DayGrid";
import { EntryList } from "@/components/EntryList";
import { Legend } from "@/components/Legend";
import { Empty, TabLink } from "@/components/ui";
import { getClosuresBetween, getMasterData, getOccupancy } from "@/lib/data";
import { publicHoliday, schoolHoliday } from "@/lib/calendar";
import { readParams, type SP } from "@/lib/searchParams";
import { addDays, formatDate, isoWeekNumber, isValidDate, startOfWeek, today, WEEKDAYS_SHORT } from "@/lib/time";

export default async function WeekPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const now = today();
  const date = isValidDate(get("datum") ?? "") ? get("datum")! : now;
  const view = get("ansicht") === "liste" ? "liste" : "raster";
  const clubId = Number(get("verein")) || undefined;
  const venueId = Number(get("ort")) || undefined;

  const monday = startOfWeek(date);
  const sunday = addDays(monday, 6);
  const { clubs, venues, fields } = getMasterData();
  const fieldFilter = venueId ? fields.filter((f) => f.venueId === venueId).map((f) => f.id) : undefined;

  const all = await getOccupancy(monday, sunday);
  const closures = getClosuresBetween(monday, sunday);

  const href = (p: { datum?: string; ansicht?: string; verein?: number; ort?: number }) => {
    const q = new URLSearchParams();
    const d = p.datum ?? date;
    if (d !== now) q.set("datum", d);
    const a = p.ansicht ?? view;
    if (a === "liste") q.set("ansicht", "liste");
    const v = "verein" in p ? p.verein : clubId;
    if (v) q.set("verein", String(v));
    const o = "ort" in p ? p.ort : venueId;
    if (o) q.set("ort", String(o));
    const s = q.toString();
    return s ? `/?${s}` : "/";
  };

  const dayEntries = all.filter((e) => e.date === date && (!fieldFilter || fieldFilter.includes(e.fieldId)));
  const dayClosures = closures.filter((c) => c.startDate <= date && date <= c.endDate);
  const listEntries = all.filter(
    (e) => (!fieldFilter || fieldFilter.includes(e.fieldId)) && (!clubId || e.clubId === clubId),
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={href({ datum: addDays(date, -7) })} className="btn-secondary btn-sm" aria-label="Vorherige Woche">←</Link>
          <h1 className="text-lg font-semibold tabular-nums">
            KW {isoWeekNumber(monday)} · {formatDate(monday, { weekday: undefined, year: undefined })} – {formatDate(sunday, { weekday: undefined, year: "numeric" })}
          </h1>
          <Link href={href({ datum: addDays(date, 7) })} className="btn-secondary btn-sm" aria-label="Nächste Woche">→</Link>
          {date !== now && <Link href={href({ datum: now })} className="btn-secondary btn-sm">Heute</Link>}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <TabLink href={href({ ort: undefined })} active={!venueId}>Alle Plätze</TabLink>
          {venues.map((v) => (
            <TabLink key={v.id} href={href({ ort: v.id })} active={venueId === v.id}>{v.name}</TabLink>
          ))}
          <span className="mx-1 h-5 w-px bg-slate-300" />
          <TabLink href={href({ ansicht: "raster" })} active={view === "raster"}>Raster</TabLink>
          <TabLink href={href({ ansicht: "liste" })} active={view === "liste"}>Liste</TabLink>
        </div>
      </div>

      {view === "raster" && (
        <nav className="flex flex-wrap gap-1" aria-label="Wochentag">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(monday, i);
            const count = all.filter((e) => e.date === d && !e.cancelled).length;
            return (
              <Link
                key={d}
                href={href({ datum: d })}
                className={`flex min-w-20 flex-col items-center rounded-md border px-3 py-1 text-sm ${
                  d === date ? "border-brand-700 bg-brand-700 text-white" : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <span className="font-semibold">
                  {WEEKDAYS_SHORT[i]} {formatDate(d, { weekday: undefined, month: "2-digit" })}
                  {d === now && " •"}
                </span>
                <span className={`text-[10px] ${d === date ? "text-white/80" : "text-slate-400"}`}>{count} Belegungen</span>
                {(publicHoliday(d) || schoolHoliday(d)) && (
                  <span className={`mt-0.5 rounded px-1 text-[10px] font-medium ${publicHoliday(d) ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>
                    {publicHoliday(d) ?? "Ferien"}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      )}

      <Legend clubs={clubs} activeClubId={clubId} hrefFor={(c) => href({ verein: c })} />

      {view === "raster" ? (
        <DayGrid
          date={date}
          entries={dayEntries}
          fields={fields}
          venues={venues}
          clubs={clubs}
          highlightClubId={clubId}
          closures={dayClosures}
          fieldFilter={fieldFilter}
        />
      ) : listEntries.length ? (
        <EntryList entries={listEntries} fields={fields} clubs={clubs} />
      ) : (
        <Empty>Keine Belegungen in dieser Woche.</Empty>
      )}
    </div>
  );
}
