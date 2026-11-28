import Link from "next/link";
import { and, count, desc, eq, isNull } from "drizzle-orm";
import { Card, Empty, PageHeader } from "@/components/ui";
import { db } from "@/db";
import { importRuns, users, venueMappings } from "@/db/schema";
import { getMasterData, getOccupancy } from "@/lib/data";
import { maskLabel } from "@/lib/fieldParts";
import { conflictPairs } from "@/lib/occupancy";
import { addDays, formatDate, today } from "@/lib/time";

export const metadata = { title: "Verwaltung" };

export default async function AdminHome() {
  const from = today();
  const to = addDays(from, 14);
  const { fields, clubs } = getMasterData();
  const fieldById = new Map(fields.map((f) => [f.id, f]));
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const pairs = conflictPairs(await getOccupancy(from, to));
  // Konflikte mit Spielen zuerst
  pairs.sort((a, b) => Number(b.some((e) => e.kind === "match")) - Number(a.some((e) => e.kind === "match")) || a[0].date.localeCompare(b[0].date));
  const lastRun = db.select().from(importRuns).orderBy(desc(importRuns.id)).limit(1).get();
  const unmapped = db.select({ n: count() }).from(venueMappings).where(and(isNull(venueMappings.fieldId), eq(venueMappings.ignore, false))).get()?.n ?? 0;
  const trainerCount = db.select({ n: count() }).from(users).get()?.n ?? 0;

  return (
    <div className="space-y-4">
      <PageHeader title="Verwaltung" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/admin/spiele" className="card p-4 hover:border-slate-300">
          <div className="text-xs text-slate-500">Letzter Spielimport</div>
          <div className={`mt-1 font-semibold ${lastRun?.status === "error" ? "text-red-700" : ""}`}>
            {lastRun ? `${new Date(lastRun.startedAt).toLocaleString("de-DE", { timeZone: "Europe/Berlin" })} · ${lastRun.status === "ok" ? "OK" : lastRun.status === "error" ? "Fehler" : "läuft"}` : "noch nie"}
          </div>
        </Link>
        <Link href="/admin/spiele#spielorte" className="card p-4 hover:border-slate-300">
          <div className="text-xs text-slate-500">Spielorte ohne Zuordnung</div>
          <div className={`mt-1 font-semibold ${unmapped ? "text-amber-700" : ""}`}>{unmapped}</div>
        </Link>
        <Link href="/admin/trainer" className="card p-4 hover:border-slate-300">
          <div className="text-xs text-slate-500">Benutzer</div>
          <div className="mt-1 font-semibold">{trainerCount}</div>
        </Link>
      </div>
      <Card title={`Überschneidungen in den nächsten 14 Tagen (${pairs.length})`}>
        {pairs.length === 0 ? (
          <Empty>Keine Überschneidungen.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr><th>Datum</th><th>Platz</th><th>Belegung A</th><th>Belegung B</th></tr>
              </thead>
              <tbody>
                {pairs.map(([a, b]) => (
                  <tr key={a.key + b.key} className={a.kind === "match" || b.kind === "match" ? "bg-red-50/50" : ""}>
                    <td className="whitespace-nowrap">{formatDate(a.date)}</td>
                    <td>{fieldById.get(a.fieldId)?.name}</td>
                    {[a, b].map((e) => (
                      <td key={e.key}>
                        <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: clubById.get(e.clubId ?? -1)?.color ?? "#999" }} />
                        {e.kind === "match" && "⚽ "}
                        {e.ageLabel && <b>{e.ageLabel}: </b>}
                        {e.title}
                        <div className="text-xs text-slate-500">{e.startTime}–{e.endTime} · {maskLabel(e.quarterMask)}</div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Rot hinterlegt: Ein Spiel von fussball.de fällt auf ein Training. Das Training wird nicht automatisch abgesagt – bitte mit den Trainern klären.
        </p>
      </Card>
    </div>
  );
}
