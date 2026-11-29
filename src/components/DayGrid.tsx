import type { Club, Field, Venue } from "@/db/schema";
import { openingHours, publicHoliday, schoolHoliday } from "@/lib/calendar";
import { conflicts } from "@/lib/conflicts";
import { columnsFor, maskColumns, maskLabel } from "@/lib/fieldParts";

/** Rasterspalten je Platz: ungeteilte Plätze bekommen zwei Spalten Breite, damit Namen lesbar bleiben. */
const gridCols = (division: number) => Math.max(2, columnsFor(division));

/** Plätze, die nur angezeigt werden, wenn an dem Tag etwas für sie eingetragen ist. */
const SHOW_ONLY_WHEN_USED = new Set(["Stadion", "Übungswiese"]);
import { isExpectedOverlap, type OccupancyEntry } from "@/lib/occupancy";
import { fromMinutes, toMinutes } from "@/lib/time";

const SLOT_MIN = 15;
const ROW_PX = 13;

interface Props {
  /** angezeigter Tag (für Ferien, Feiertage und Öffnungszeiten) */
  date?: string;
  entries: OccupancyEntry[];
  fields: Field[];
  venues: Venue[];
  clubs: Club[];
  /** Vereins-ID für Hervorhebung (andere werden blass) */
  highlightClubId?: number;
  closures?: { fieldId: number | null; reason: string }[];
  /** Nur diese Plätze anzeigen */
  fieldFilter?: number[];
  large?: boolean;
}

interface Placed {
  e: OccupancyEntry;
  lane: number;
  lanes: number;
  conflict: boolean;
}

/** Weist überlappenden Einträgen eines Platzes nebeneinanderliegende Spuren zu. */
function placeEntries(entries: OccupancyEntry[]): Placed[] {
  const active = entries.filter((e) => !e.cancelled);
  const placed = new Map<string, Placed>();
  // Cluster über Konflikte bilden
  const visited = new Set<string>();
  for (const start of active) {
    if (visited.has(start.key)) continue;
    const cluster: OccupancyEntry[] = [];
    const stack = [start];
    visited.add(start.key);
    while (stack.length) {
      const cur = stack.pop()!;
      cluster.push(cur);
      for (const o of active) {
        if (!visited.has(o.key) && conflicts(cur, o)) {
          visited.add(o.key);
          stack.push(o);
        }
      }
    }
    cluster.sort((a, b) => a.startTime.localeCompare(b.startTime));
    const laneOf = new Map<string, number>();
    for (const e of cluster) {
      let lane = 0;
      // Spuren nach Uhrzeit vergeben: im Konfliktfall teilen sich alle Einträge die ganze Platzbreite
      while (cluster.some((o) => laneOf.get(o.key) === lane && o.startTime < e.endTime && e.startTime < o.endTime)) lane++;
      laneOf.set(e.key, lane);
    }
    const lanes = Math.max(...laneOf.values()) + 1;
    for (const e of cluster) {
      const conflict = cluster.some((o) => o !== e && conflicts(o, e) && !isExpectedOverlap(o, e));
      placed.set(e.key, { e, lane: laneOf.get(e.key)!, lanes, conflict });
    }
  }
  const cancelled = entries
    .filter((e) => e.cancelled)
    .map((e) => ({ e, lane: 0, lanes: 1, conflict: false }));
  return [...cancelled, ...placed.values()];
}

export function DayGrid({ date, entries, fields, venues, clubs, highlightClubId, closures = [], fieldFilter, large }: Props) {
  const used = new Set(entries.map((e) => e.fieldId));
  const shown = fields.filter(
    (f) =>
      f.active &&
      (!fieldFilter?.length || fieldFilter.includes(f.id)) &&
      (!SHOW_ONLY_WHEN_USED.has(f.name) || used.has(f.id)),
  );
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const venueById = new Map(venues.map((v) => [v.id, v]));

  // Zeitbereich
  let startMin = 15 * 60 + 30;
  let endMin = 21 * 60 + 30;
  for (const e of entries) {
    startMin = Math.min(startMin, toMinutes(e.startTime));
    endMin = Math.max(endMin, toMinutes(e.endTime));
  }
  startMin = Math.floor(startMin / 30) * 30;
  endMin = Math.ceil(endMin / 30) * 30;
  const rows = (endMin - startMin) / SLOT_MIN;
  const rowPx = large ? ROW_PX + 4 : ROW_PX;

  // Spalten: Zeitspalte + je Platz 1/2/4 Teilspalten
  const colStart = new Map<number, number>();
  let col = 2;
  for (const f of shown) {
    colStart.set(f.id, col);
    col += gridCols(f.division);
  }
  const totalCols = col - 2;
  const holiday = date ? publicHoliday(date) : null;
  const ferien = date ? schoolHoliday(date) : null;
  const banner = [holiday ? `Feiertag: ${holiday}` : null, ferien ? `Schulferien Hessen: ${ferien.name}` : null].filter(Boolean);
  const HEADER_ROWS = banner.length ? 3 : 2;
  /** Plätze, deren Sportstätte an diesem Tag ganztägig geschlossen ist */
  const closedAllDay = new Set(
    date ? shown.filter((f) => openingHours(venueById.get(f.venueId)?.name ?? "", date)?.closedAllDay).map((f) => f.id) : [],
  );

  const rowOf = (t: string) => HEADER_ROWS + 1 + Math.round((toMinutes(t) - startMin) / SLOT_MIN);

  return (
    <div className="card overflow-x-auto">
      <div
        className="relative grid text-xs"
        style={{
          minWidth: `${3.5 + totalCols * (large ? 4.5 : 3.25)}rem`,
          gridTemplateColumns: `3.5rem repeat(${totalCols}, minmax(0, 1fr))`,
          gridTemplateRows: `auto auto ${banner.length ? "auto " : ""}repeat(${rows}, ${rowPx}px)`,
        }}
      >
        {/* Ferien / Feiertag */}
        {banner.length > 0 && (
          <div
            style={{ gridColumn: `1 / span ${totalCols + 1}`, gridRow: 3 }}
            className={`border-b px-2 py-1 text-center text-[11px] font-semibold ${holiday ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}
          >
            {banner.join(" · ")}
          </div>
        )}
        {/* Kopfzeilen */}
        <div className="sticky left-0 z-30 row-span-2 border-r border-b border-slate-200 bg-white" style={{ gridColumn: 1, gridRow: "1 / 3" }} />
        {shown.map((f) => {
          const cols = gridCols(f.division);
          const c = colStart.get(f.id)!;
          const closed = closures.find((cl) => cl.fieldId === null || cl.fieldId === f.id);
          return (
            <div key={`h-${f.id}`} style={{ gridColumn: `${c} / span ${cols}`, gridRow: 1 }} className="border-b border-l border-slate-200 bg-slate-50 px-1.5 py-1.5 text-center">
              <div className="font-semibold text-slate-800">{f.name}</div>
              <div className="text-[10px] text-slate-500">{venueById.get(f.venueId)?.name}</div>
              {closedAllDay.has(f.id) && <div className="mt-0.5 rounded bg-slate-700 px-1 text-[10px] font-bold text-white">ganztägig geschlossen</div>}
              {closed && <div className="mt-0.5 rounded bg-red-100 px-1 text-[10px] font-medium text-red-700">gesperrt: {closed.reason}</div>}
            </div>
          );
        })}
        {shown.map((f) => {
          const cols = columnsFor(f.division);
          const c = colStart.get(f.id)!;
          const labels = cols === 4 ? ["1a", "1b", "2a", "2b"] : cols === 2 ? ["1. H", "2. H"] : ["ganz"];
          return labels.map((l, i) => (
            <div key={`p-${f.id}-${i}`} style={{ gridColumn: cols === 1 ? `${c} / span 2` : c + i, gridRow: 2 }} className={`border-b border-slate-200 bg-slate-50 py-0.5 text-center text-[10px] text-slate-400 ${i === 0 ? "border-l" : cols === 4 && i === 2 ? "border-l border-l-slate-300" : "border-l border-l-slate-100"}`}>
              {l}
            </div>
          ));
        })}

        {/* Zeitachse und Hintergrundlinien */}
        {Array.from({ length: rows }, (_, r) => {
          const min = startMin + r * SLOT_MIN;
          const full = min % 60 === 0;
          const half = min % 30 === 0;
          return (
            <div key={`t-${r}`} style={{ gridColumn: 1, gridRow: HEADER_ROWS + 1 + r }} className={`sticky left-0 z-20 border-r border-slate-200 bg-white pr-1.5 text-right text-[10px] leading-none text-slate-500 ${half ? "border-t border-t-slate-200" : ""}`}>
              {half && <span className={`relative ${r === 0 ? "top-0.5" : "-top-1.5"} ${full ? "font-semibold text-slate-700" : ""}`}>{fromMinutes(min)}</span>}
            </div>
          );
        })}
        {Array.from({ length: rows }, (_, r) =>
          (startMin + r * SLOT_MIN) % 30 === 0 ? (
            <div key={`l-${r}`} style={{ gridColumn: `2 / span ${totalCols}`, gridRow: HEADER_ROWS + 1 + r }} className="pointer-events-none border-t border-slate-100" />
          ) : null,
        )}
        {/* Schließzeiten der Sportstätte */}
        {date &&
          shown.flatMap((f) => {
            const oh = openingHours(venueById.get(f.venueId)?.name ?? "", date);
            if (!oh) return [];
            const open = Math.max(toMinutes(oh.open), startMin);
            const close = Math.min(toMinutes(oh.close), endMin);
            const spans: [number, number][] = [];
            if (oh.closedAllDay) spans.push([startMin, endMin]);
            else if (open > startMin) spans.push([startMin, Math.min(open, endMin)]);
            if (!oh.closedAllDay && close < endMin) spans.push([Math.max(close, startMin), endMin]);
            return spans.map(([a, b]) => (
              <div
                key={`cl-${f.id}-${a}`}
                style={{
                  gridColumn: `${colStart.get(f.id)} / span ${gridCols(f.division)}`,
                  gridRow: `${rowOf(fromMinutes(a))} / ${rowOf(fromMinutes(b))}`,
                }}
                className={`pointer-events-none flex justify-center overflow-hidden px-1 text-center leading-tight ${
                  oh.closedAllDay
                    ? "z-30 items-center bg-slate-300/40 text-sm font-bold text-slate-800 [writing-mode:vertical-rl] rotate-180"
                    : "z-0 items-start bg-slate-300/60 pt-0.5 text-[10px] font-medium text-slate-600"
                }`}
                title={oh.closedAllDay ? `${oh.label} (ganztägig)` : `${oh.label} (geöffnet ${oh.open}–${oh.close})`}
              >
                {oh.label}
              </div>
            ));
          })}
        {shown.map((f) => (
          <div key={`v-${f.id}`} style={{ gridColumn: colStart.get(f.id), gridRow: `${HEADER_ROWS + 1} / span ${rows}` }} className="pointer-events-none border-l border-slate-200" />
        ))}

        {/* Einträge */}
        {shown.flatMap((f) => {
          const cols = gridCols(f.division);
          const c = colStart.get(f.id)!;
          return placeEntries(entries.filter((e) => e.fieldId === f.id)).map(({ e, lane, lanes, conflict }) => {
            const [c0, c1] = maskColumns(e.quarterMask, cols);
            const club = e.clubId ? clubById.get(e.clubId) : undefined;
            const color = club?.color ?? "#64748b";
            const offDay = closedAllDay.has(f.id);
            const dim = (highlightClubId && e.clubId !== highlightClubId) || offDay;
            const isMatch = e.kind === "match";
            const style: React.CSSProperties = {
              // Überlappende Einträge teilen sich die ganze Platzbreite, damit keiner verdeckt wird
              gridColumn: lanes > 1 ? `${c} / span ${cols}` : `${c + c0} / ${c + c1}`,
              gridRow: `${rowOf(e.startTime)} / ${rowOf(e.endTime)}`,
              width: lanes > 1 ? `calc(${100 / lanes}% - 2px)` : undefined,
              marginLeft: lanes > 1 ? `calc(${(100 * lane) / lanes}% + 1px)` : undefined,
              justifySelf: lanes > 1 ? "start" : undefined,
              opacity: offDay ? 0.18 : dim ? 0.3 : undefined,
              borderLeftColor: color,
            };
            const tooltip = [
              e.ageLabel ? `${e.ageLabel}: ${e.title}` : e.title,
              isMatch && e.kickoffTime ? `Anstoß ${e.kickoffTime} · Platz belegt ${e.startTime}–${e.endTime}` : null,
      `${isMatch ? "" : `${e.startTime}–${e.endTime} · `}${f.name} · ${maskLabel(e.quarterMask)}`,
              e.subtitle,
              club?.name,
              e.cancelled ? `ABGESAGT${e.cancelReason ? `: ${e.cancelReason}` : ""} – Platz frei` : null,
              conflict ? "⚠ Überschneidung" : null,
              e.awayMatch ? `🚌 Auswärtsspiel ${e.awayMatch.kickoffTime} gegen ${e.awayMatch.opponent}${e.awayMatch.venue ? ` (${e.awayMatch.venue})` : ""} – Platz wahrscheinlich frei` : null,
              offDay ? "Findet nicht statt – Weiherhaus ganztägig geschlossen" : null,
            ]
              .filter(Boolean)
              .join("\n");
            let cls = "relative z-10 m-px overflow-hidden rounded-[3px] border-l-[3px] px-1 py-0.5 leading-tight shadow-sm";
            if (e.cancelled) {
              cls += " striped z-0 border border-dashed border-slate-300 text-slate-400 shadow-none";
            } else if (isMatch) {
              cls += " z-20 text-white";
              style.background = color;
              style.borderLeftColor = "#0f172a";
            } else {
              style.background = `color-mix(in srgb, ${color} 16%, white)`;
              if (e.reserved) cls += " border border-dashed";
              if (e.awayMatch) {
                cls += " border border-dashed border-slate-400";
                style.background = `repeating-linear-gradient(135deg, color-mix(in srgb, ${color} 14%, white) 0 6px, white 6px 10px)`;
              }
            }
            if (conflict) cls += " ring-2 ring-red-500 ring-inset";
            // Spiele → fussball.de, Trainings/Buchungen → Teamseite mit Trainern
            const link = isMatch ? (e.url ? { href: e.url, target: "_blank", rel: "noopener noreferrer" } : null) : e.teamId ? { href: `/teams/${e.teamId}` } : null;
            const Tag = link ? "a" : "div";
            return (
              <Tag key={e.key} style={style} className={`${cls} ${link ? "block cursor-pointer hover:brightness-95" : ""}`} title={tooltip} {...(link ?? {})}>
                {isMatch && e.ageLabel && (
                  <div className="truncate text-[11px] font-bold">⚽ {e.ageLabel}</div>
                )}
                <div className={`truncate font-semibold ${e.cancelled ? "line-through" : ""}`}>
                  {isMatch && !e.ageLabel && "⚽ "}
                  {e.title}
                </div>
                <div className={`truncate text-[10px] ${isMatch ? "text-white/85" : "text-slate-500"}`}>
                  {e.cancelled
                    ? e.takenOver ? "abgesagt · neu vergeben" : "abgesagt · frei"
                    : isMatch && e.kickoffTime ? `Anstoß ${e.kickoffTime}` : `${e.startTime}–${e.endTime}`}
                  {!e.cancelled && e.reserved && " · Heimspiele"}
                  {!e.cancelled && lanes > 1 && ` · ${maskLabel(e.quarterMask)}`}
                </div>
                {e.awayMatch && !e.cancelled && (
                  <div className="truncate text-[10px] font-semibold text-slate-700">🚌 auswärts {e.awayMatch.kickoffTime} · Platz evtl. frei</div>
                )}
              </Tag>
            );
          });
        })}
      </div>
    </div>
  );
}
