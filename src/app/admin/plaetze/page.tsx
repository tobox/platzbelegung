import { Card, Flash, PageHeader, ReturnTo } from "@/components/ui";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { getMasterData } from "@/lib/data";
import { readParams, type SP } from "@/lib/searchParams";
import { deleteFieldAction, saveFieldAction, saveVenueAction } from "../../actions/admin";

export const metadata = { title: "Plätze" };

const DIVISIONS = [
  [1, "nur ganz"],
  [2, "Hälften"],
  [4, "Hälften & Viertel"],
] as const;
const SURFACES = ["Kunstrasen", "Rasen", "Halle", "Sonstiges"];

export default async function FieldsPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const r = "/admin/plaetze";
  const { venues, fields } = getMasterData();

  const FieldRow = ({ f }: { f?: (typeof fields)[number] }) => (
    <form action={saveFieldAction} className="grid grid-cols-2 items-end gap-2 md:grid-cols-7">
      <ReturnTo path={r} />
      {f && <input type="hidden" name="id" value={f.id} />}
      <div className="col-span-2"><label className="label">Name</label><input className="input" name="name" defaultValue={f?.name} required /></div>
      <div>
        <label className="label">Sportstätte</label>
        <select className="input" name="venueId" defaultValue={f?.venueId}>{venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
      </div>
      <div>
        <label className="label">Belag</label>
        <select className="input" name="surface" defaultValue={f?.surface ?? "Kunstrasen"}>{SURFACES.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <div>
        <label className="label">Teilbar</label>
        <select className="input" name="division" defaultValue={f?.division ?? 1}>{DIVISIONS.map(([d, l]) => <option key={d} value={d}>{l}</option>)}</select>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-16"><label className="label">Reihenf.</label><input className="input" type="number" name="sortOrder" defaultValue={f?.sortOrder ?? 0} /></div>
        <label className="mt-5 inline-flex items-center gap-1 text-sm"><input type="checkbox" name="active" defaultChecked={f?.active ?? true} /> aktiv</label>
      </div>
      <div><button className="btn-secondary btn-sm">{f ? "Speichern" : "Platz anlegen"}</button></div>
    </form>
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Plätze" subtitle="Sportstätten, Plätze und deren Teilbarkeit" />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      <Card title="Plätze">
        <div className="space-y-3 divide-y divide-slate-100">
          {fields.map((f) => (
            <div key={f.id} className="pt-3 first:pt-0">
              <FieldRow f={f} />
              <form action={deleteFieldAction} className="mt-1">
                <ReturnTo path={r} />
                <input type="hidden" name="id" value={f.id} />
                <ConfirmSubmit className="text-xs text-red-700 hover:underline" message={`Platz „${f.name}“ wirklich löschen? Alle Wochenplan-Einträge auf diesem Platz werden mit gelöscht.`}>löschen (inkl. Wochenplan-Einträgen)</ConfirmSubmit>
              </form>
            </div>
          ))}
          <div className="pt-3"><FieldRow /></div>
        </div>
      </Card>
      <Card title="Sportstätten">
        <div className="space-y-2">
          {[...venues, undefined].map((v, i) => (
            <form key={v?.id ?? `new-${i}`} action={saveVenueAction} className="flex flex-wrap items-end gap-2">
              <ReturnTo path={r} />
              {v && <input type="hidden" name="id" value={v.id} />}
              <div><label className="label">Name</label><input className="input w-48" name="name" defaultValue={v?.name} required /></div>
              <div><label className="label">Adresse</label><input className="input w-80" name="address" defaultValue={v?.address ?? ""} /></div>
              <div className="w-20"><label className="label">Reihenf.</label><input className="input" type="number" name="sortOrder" defaultValue={v?.sortOrder ?? 0} /></div>
              <button className="btn-secondary btn-sm">{v ? "Speichern" : "Sportstätte anlegen"}</button>
            </form>
          ))}
        </div>
      </Card>
    </div>
  );
}
