import { Card, Flash, PageHeader, ReturnTo } from "@/components/ui";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { getMasterData } from "@/lib/data";
import { readParams, type SP } from "@/lib/searchParams";
import { deleteClubAction, saveClubAction } from "../../actions/admin";

export const metadata = { title: "Vereine" };

export default async function ClubsPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const r = "/admin/vereine";
  const { clubs } = getMasterData();
  return (
    <div className="space-y-4">
      <PageHeader title="Vereine" subtitle="Farbe in der Ansicht und fussball.de-Vereins-ID für den Spielimport" />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      <Card>
        <div className="space-y-3">
          {[...clubs, undefined].map((c, i) => (
            <div key={c?.id ?? `new-${i}`} className="flex flex-wrap items-end gap-2 border-b border-slate-100 pb-3 last:border-0">
              <form action={saveClubAction} className="flex flex-wrap items-end gap-2">
                <ReturnTo path={r} />
                {c && <input type="hidden" name="id" value={c.id} />}
                <div><label className="label">Name</label><input className="input w-64" name="name" defaultValue={c?.name} required /></div>
                <div><label className="label">Kurzname</label><input className="input w-24" name="shortName" defaultValue={c?.shortName} required /></div>
                <div><label className="label">fussball.de-Vereins-ID</label><input className="input w-80 font-mono text-xs" name="fussballDeClubId" defaultValue={c?.fussballDeClubId ?? ""} placeholder="leer = kein Spielimport" /></div>
                <div><label className="label">Farbe</label><input className="h-8 w-14 rounded border border-slate-300" type="color" name="color" defaultValue={c?.color ?? "#64748b"} /></div>
                <div className="w-16"><label className="label">Reihenf.</label><input className="input" type="number" name="sortOrder" defaultValue={c?.sortOrder ?? 0} /></div>
                <button className="btn-secondary btn-sm">{c ? "Speichern" : "Verein anlegen"}</button>
              </form>
              {c && (
                <form action={deleteClubAction}>
                  <ReturnTo path={r} />
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmSubmit className="btn-danger btn-sm" message={`Verein „${c.name}“ wirklich löschen? Teams, Trainingszeiten und Zuordnungen dieses Vereins können dabei mit gelöscht werden.`}>Löschen</ConfirmSubmit>
                </form>
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Die Vereins-ID steht in der fussball.de-Adresse des Vereins hinter „/id/“.</p>
      </Card>
    </div>
  );
}
