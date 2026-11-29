import { publicHoliday, schoolHoliday } from "@/lib/calendar";
import type { Club, Field } from "@/db/schema";
import { maskLabel } from "@/lib/fieldParts";
import type { OccupancyEntry } from "@/lib/occupancy";
import { formatDate } from "@/lib/time";

export function EntryList({
  entries,
  fields,
  clubs,
  showDate = true,
  actions,
}: {
  entries: OccupancyEntry[];
  fields: Field[];
  clubs: Club[];
  showDate?: boolean;
  actions?: (e: OccupancyEntry) => React.ReactNode;
}) {
  const fieldById = new Map(fields.map((f) => [f.id, f]));
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const byDate = new Map<string, OccupancyEntry[]>();
  for (const e of entries) byDate.set(e.date, [...(byDate.get(e.date) ?? []), e]);

  return (
    <div className="space-y-4">
      {[...byDate].map(([date, list]) => (
        <div key={date} className="card overflow-hidden">
          {showDate && (
            <div className="border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-sm font-semibold">
              {formatDate(date, { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}
              {publicHoliday(date) && <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-800">{publicHoliday(date)}</span>}
              {schoolHoliday(date) && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">{schoolHoliday(date)!.name}</span>}
            </div>
          )}
          <ul className="divide-y divide-slate-100">
            {list.map((e) => {
              const club = e.clubId ? clubById.get(e.clubId) : undefined;
              const field = fieldById.get(e.fieldId);
              return (
                <li key={e.key} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm ${e.cancelled ? "text-slate-400" : ""}`}>
                  <span className="w-24 shrink-0 font-mono text-xs tabular-nums">
                    {e.startTime}–{e.endTime}
                    {e.kickoffTime && <span className="block text-[10px] text-slate-500">Anstoß {e.kickoffTime}</span>}
                  </span>
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: club?.color ?? "#94a3b8" }} />
                  <span className={`min-w-40 flex-1 ${e.cancelled ? "line-through" : "font-medium"}`}>
                    {e.kind === "match" && "⚽ "}
                    {e.ageLabel && <span className="mr-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-white">{e.ageLabel}</span>}
                    {e.kind !== "match" && e.teamId ? (
                      <a href={`/teams/${e.teamId}`} className="hover:text-[#cc0001] hover:underline">{e.title}</a>
                    ) : (
                      e.title
                    )}
                    <span className="ml-2 text-xs font-normal text-slate-500">{e.subtitle}</span>
                  </span>
                  <span className="text-xs text-slate-500">
                    {field?.name} · {maskLabel(e.quarterMask)}
                  </span>
                  {e.awayMatch && !e.cancelled && (
                    <span className="rounded bg-sky-100 px-1.5 py-0.5 text-xs text-sky-900" title={e.awayMatch.venue ?? undefined}>
                      🚌 Auswärtsspiel {e.awayMatch.kickoffTime} gegen {e.awayMatch.opponent} · Platz wahrscheinlich frei
                    </span>
                  )}
                  {e.url && (
                    <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-[#cc0001] hover:underline">
                      fussball.de ↗
                    </a>
                  )}
                  {e.cancelled && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                      abgesagt{e.cancelReason ? `: ${e.cancelReason}` : ""}
                      {e.takenOver ? " · neu vergeben" : " · frei"}
                    </span>
                  )}
                  {actions?.(e)}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
