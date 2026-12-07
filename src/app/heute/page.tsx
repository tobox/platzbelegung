import { DayGrid } from "@/components/DayGrid";
import { getClosuresBetween, getMasterData, getOccupancy } from "@/lib/data";
import { formatDate, nowTime, today } from "@/lib/time";
import { pageDescription } from "@/lib/site";

export const metadata = { title: "Heute", description: pageDescription("/heute"), other: { refresh: "300" } };

export default async function TodayPage() {
  const date = today();
  const { clubs, venues, fields } = getMasterData();
  const entries = await getOccupancy(date, date);
  const closures = getClosuresBetween(date, date);
  return (
    <div className="space-y-3">
      <meta httpEquiv="refresh" content="300" />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">
          {formatDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </h1>
        <span className="text-sm text-slate-500">Stand {nowTime()} Uhr · aktualisiert sich alle 5 Minuten</span>
      </div>
      <DayGrid date={date} entries={entries} fields={fields} venues={venues} clubs={clubs} closures={closures} large />
    </div>
  );
}
