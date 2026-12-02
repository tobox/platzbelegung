import Link from "next/link";
import { DayGrid } from "@/components/DayGrid";
import { MobileDefaultVenue } from "@/components/MobileDefaultVenue";
import { TabLink } from "@/components/ui";
import { db } from "@/db";
import { teams } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { inArray } from "drizzle-orm";
import { getClosuresBetween, getMasterData, getOccupancy } from "@/lib/data";
import { publicHoliday, schoolHoliday } from "@/lib/calendar";
import { conflictPairs } from "@/lib/occupancy";
import { readParams, type SP } from "@/lib/searchParams";
import { addDays, formatDate, isoWeekNumber, isValidDate, startOfWeek, today, WEEKDAYS_SHORT } from "@/lib/time";

const HALLS = "Hallen";
const ALL = "alle";
/** Vereine, deren Trainer standardmäßig den Berliner Ring sehen (alle anderen: Weiherhaus) */
const BERLINER_RING_CLUBS = new Set(["FSG", "Italia"]);

export async function WeekView({ searchParams, mode }: { searchParams: SP; mode: "plaetze" | "hallen" }) {
  const base = mode === "hallen" ? "/hallen" : "/";
  const { get } = await readParams(searchParams);
  const now = today();
  const date = isValidDate(get("datum") ?? "") ? get("datum")! : now;

  const monday = startOfWeek(date);
  const sunday = addDays(monday, 6);
  const master = getMasterData();
  const { clubs } = master;
  const venues = master.venues.filter((v) => (v.name === HALLS) === (mode === "hallen"));

  // Standardansicht: Trainer sehen „ihren“ Standort, Gäste alle Plätze (auf dem Handy: Weiherhaus)
  const venueByName = (n: string) => venues.find((v) => v.name === n)?.id;
  let defaultVenueId: number | undefined;
  const user = mode === "plaetze" ? await getCurrentUser() : null;
  if (user) {
    const clubId =
      user.clubId ??
      (user.teamIds.length
        ? db.select({ clubId: teams.clubId }).from(teams).where(inArray(teams.id, user.teamIds)).get()?.clubId
        : undefined);
    const club = clubs.find((c) => c.id === clubId);
    defaultVenueId = venueByName(club && BERLINER_RING_CLUBS.has(club.shortName) ? "Berliner Ring" : "Weiherhaus");
  }
  const ortParam = get("ort");
  const venueId = ortParam === ALL ? undefined : Number(ortParam) || defaultVenueId;
  const venueIds = new Set(venues.map((v) => v.id));
  const fields = master.fields.filter((f) => venueIds.has(f.venueId));
  const fieldFilter = venueId ? fields.filter((f) => f.venueId === venueId).map((f) => f.id) : fields.map((f) => f.id);

  const all = (await getOccupancy(monday, sunday)).filter((e) => fields.some((f) => f.id === e.fieldId));
  const closures = getClosuresBetween(monday, sunday);

  const href = (p: { datum?: string; ort?: number }) => {
    const q = new URLSearchParams();
    const d = p.datum ?? date;
    if (d !== now) q.set("datum", d);
    const o = "ort" in p ? p.ort : venueId;
    if (o && o !== defaultVenueId) q.set("ort", String(o));
    else if (!o && defaultVenueId) q.set("ort", ALL);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };

  // Tage mit Überschneidungen (nur aktive Belegungen, bei Ortsfilter nur dort)
  const conflictDays = new Set(
    conflictPairs(all.filter((e) => !fieldFilter || fieldFilter.includes(e.fieldId))).map(([a]) => a.date),
  );

  const dayEntries = all.filter((e) => e.date === date && (!fieldFilter || fieldFilter.includes(e.fieldId)));
  const dayClosures = closures.filter((c) => c.startDate <= date && date <= c.endDate);

  const weiherhaus = venueByName("Weiherhaus");
  return (
    <div className="space-y-3">
      {mode === "plaetze" && !ortParam && !venueId && weiherhaus && <MobileDefaultVenue href={href({ ort: weiherhaus })} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={href({ datum: addDays(date, -7) })} className="btn-secondary btn-sm" aria-label="Vorherige Woche">←</Link>
          <h1 className="text-lg font-semibold tabular-nums">
            KW {isoWeekNumber(monday)} · {formatDate(monday, { weekday: undefined, year: undefined })} – {formatDate(sunday, { weekday: undefined, year: "numeric" })}
          </h1>
          <Link href={href({ datum: addDays(date, 7) })} className="btn-secondary btn-sm" aria-label="Nächste Woche">→</Link>
          {date !== now && <Link href={href({ datum: now })} className="btn-secondary btn-sm">Heute</Link>}
        </div>
        {mode === "plaetze" && <div className="flex flex-wrap items-center gap-1">
          <span className="hidden sm:contents">
            <TabLink href={href({ ort: undefined })} active={!venueId}>Alle Plätze</TabLink>
          </span>
          {venues.map((v) => (
            <TabLink key={v.id} href={href({ ort: v.id })} active={venueId === v.id}>{v.name}</TabLink>
          ))}
        </div>}
      </div>

      <nav className="grid grid-cols-7 gap-1 sm:flex sm:flex-wrap" aria-label="Wochentag">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(monday, i);
            return (
              <Link
                key={d}
                href={href({ datum: d })}
                className={`flex flex-col items-center rounded-md border px-0.5 py-1 text-xs sm:min-w-20 sm:px-3 sm:text-sm ${
                  d === date ? "border-brand-700 bg-brand-700 text-white" : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <span className="font-semibold">
                  {WEEKDAYS_SHORT[i]}
                  <span className="hidden sm:inline"> {formatDate(d, { weekday: undefined, month: "2-digit" })}</span>
                  {d === now && " •"}
                </span>
                <span className="sm:hidden">{formatDate(d, { weekday: undefined, month: undefined }).replace(/\.$/, "")}.</span>
                {mode === "hallen" && (() => {
                  // Nur in den Hallen: zeigt, an welchen Tagen überhaupt etwas belegt ist
                  const n = all.filter((e) => e.date === d && !e.cancelled).length;
                  const dim = d === date ? "text-white/80" : n ? "text-brand-700 font-medium" : "text-slate-400";
                  return (
                    <span className={`text-[10px] ${dim}`}>
                      <span className="sm:hidden">{n || "–"}</span>
                      <span className="hidden sm:inline">{n ? `${n} Belegung${n === 1 ? "" : "en"}` : "keine Belegung"}</span>
                    </span>
                  );
                })()}
                {conflictDays.has(d) && (
                  <span title="An diesem Tag überschneiden sich Belegungen" className="mt-0.5 rounded bg-red-600 px-1 text-[10px] font-bold text-white">
                    Konflikt!
                  </span>
                )}
                {(publicHoliday(d) || schoolHoliday(d)) && (
                  <span title={publicHoliday(d) ?? "Schulferien"} className={`mt-0.5 max-w-full truncate rounded px-1 text-[10px] font-medium ${publicHoliday(d) ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>
                    {publicHoliday(d) ?? "Ferien"}
                  </span>
                )}
              </Link>
            );
          })}
      </nav>

      <DayGrid
          date={date}
          entries={dayEntries}
          fields={fields}
          venues={venues}
          clubs={clubs}
          closures={dayClosures}
          fieldFilter={fieldFilter}
        />
    </div>
  );
}
