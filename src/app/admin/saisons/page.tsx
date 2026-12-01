import { asc, count, desc, gte } from "drizzle-orm";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { Card, Empty, Flash, PageHeader, ReturnTo } from "@/components/ui";
import { db } from "@/db";
import { closures, seasons, trainingSlots } from "@/db/schema";
import { getMasterData } from "@/lib/data";
import { readParams, type SP } from "@/lib/searchParams";
import { addDays, formatDate, today } from "@/lib/time";
import { copySeasonAction, createClosureAction, deleteClosureAction, deleteSeasonAction, saveSeasonAction } from "../../actions/admin";

export const metadata = { title: "Saisons & Sperrzeiten" };

export default async function SeasonsPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const r = "/admin/saisons";
  const list = db.select().from(seasons).orderBy(desc(seasons.startDate)).all();
  const counts = new Map(db.select({ s: trainingSlots.seasonId, n: count() }).from(trainingSlots).groupBy(trainingSlots.seasonId).all().map((x) => [x.s, x.n]));
  const { fields } = getMasterData();
  const fieldById = new Map(fields.map((f) => [f.id, f]));
  const upcoming = db.select().from(closures).where(gte(closures.endDate, addDays(today(), -7))).orderBy(asc(closures.startDate)).all();
  const fmt = (d: string) => formatDate(d, { weekday: undefined, year: "numeric" });

  return (
    <div className="space-y-4">
      <PageHeader title="Saisons & Sperrzeiten" />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Saisons">
          <ul className="mb-4 divide-y divide-slate-100">
            {list.map((s) => (
              <li key={s.id} className="py-2">
                <form action={saveSeasonAction} className="flex flex-wrap items-end gap-2">
                  <ReturnTo path={r} />
                  <input type="hidden" name="id" value={s.id} />
                  <input className="input w-40" name="name" defaultValue={s.name} aria-label="Name" />
                  <input className="input w-36" type="date" name="startDate" defaultValue={s.startDate} aria-label="Beginn" />
                  <input className="input w-36" type="date" name="endDate" defaultValue={s.endDate} aria-label="Ende" />
                  <button className="btn-secondary btn-sm">Speichern</button>
                  <span className="text-xs text-slate-500">{counts.get(s.id) ?? 0} Einträge</span>
                </form>
                <form action={deleteSeasonAction} className="mt-1">
                  <ReturnTo path={r} />
                  <input type="hidden" name="id" value={s.id} />
                  <ConfirmSubmit className="text-xs text-red-700 hover:underline" message={`Saison „${s.name}“ samt ALLEN Wochenplan-Einträgen wirklich löschen? Das lässt sich nicht rückgängig machen.`}>Saison samt Wochenplan löschen</ConfirmSubmit>
                </form>
              </li>
            ))}
          </ul>
          <form action={saveSeasonAction} className="flex flex-wrap items-end gap-2 border-t border-slate-100 pt-3">
            <ReturnTo path={r} />
            <div><label className="label">Neue Saison</label><input className="input w-40" name="name" placeholder="Saison 2027/28" required /></div>
            <div><label className="label">Beginn</label><input className="input w-36" type="date" name="startDate" required /></div>
            <div><label className="label">Ende</label><input className="input w-36" type="date" name="endDate" required /></div>
            <button className="btn btn-sm">Anlegen</button>
          </form>
          {list.length > 1 && (
            <form action={copySeasonAction} className="mt-4 flex flex-wrap items-end gap-2 border-t border-slate-100 pt-3">
              <ReturnTo path={r} />
              <div>
                <label className="label">Wochenplan kopieren von</label>
                <select className="input w-40" name="fromId">{list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              </div>
              <div>
                <label className="label">nach</label>
                <select className="input w-40" name="toId">{list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              </div>
              <button className="btn-secondary btn-sm">Kopieren</button>
            </form>
          )}
        </Card>

        <Card title="Sperrzeiten (Ferien, Platzsperre, Frost …)">
          {upcoming.length === 0 ? (
            <Empty>Keine aktuellen Sperrzeiten.</Empty>
          ) : (
            <ul className="mb-4 divide-y divide-slate-100">
              {upcoming.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    <span className="font-medium">{fmt(c.startDate)}{c.endDate !== c.startDate && ` – ${fmt(c.endDate)}`}</span>
                    {" · "}{c.fieldId ? fieldById.get(c.fieldId)?.name : "alle Plätze"}{" · "}{c.reason}
                  </span>
                  <form action={deleteClosureAction}>
                    <ReturnTo path={r} />
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmSubmit className="btn-danger btn-sm" message={`Sperrzeit „${c.reason}“ wirklich löschen?`}>Löschen</ConfirmSubmit>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form action={createClosureAction} className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            <ReturnTo path={r} />
            <div><label className="label">Von</label><input className="input" type="date" name="startDate" required /></div>
            <div><label className="label">Bis</label><input className="input" type="date" name="endDate" /></div>
            <div>
              <label className="label">Platz</label>
              <select className="input" name="fieldId">
                <option value="">alle Plätze</option>
                {fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div><label className="label">Grund</label><input className="input" name="reason" placeholder="z. B. Weihnachtsferien" required /></div>
            <div className="col-span-2">
              <button className="btn btn-sm">Sperrzeit anlegen</button>
              <span className="ml-2 text-xs text-slate-500">Trainings fallen in diesem Zeitraum weg.</span>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
