import { and, asc, desc, gte, isNotNull, lte } from "drizzle-orm";
import { Card, Empty, Flash, PageHeader, ReturnTo, TabLink } from "@/components/ui";
import { db } from "@/db";
import { importRuns, matches, venueMappings } from "@/db/schema";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { getMasterData } from "@/lib/data";
import { ageGroupLabel } from "@/lib/ageGroup";
import { maskLabel, PART_OPTIONS } from "@/lib/fieldParts";
import { readParams, type SP } from "@/lib/searchParams";
import { addDays, formatDate, today } from "@/lib/time";
import { ignoreAllOpenVenuesAction, runImportAction, saveMatchAction, saveVenueMappingAction } from "../../actions/admin";

export const metadata = { title: "Spiele & Import" };

export default async function MatchAdminPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const all = get("alle") === "1";
  const editId = Number(get("bearbeiten")) || undefined;
  const r = `/admin/spiele${all ? "?alle=1" : ""}`;
  const { fields, clubs } = getMasterData();
  const fieldById = new Map(fields.map((f) => [f.id, f]));
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const runs = db.select().from(importRuns).orderBy(desc(importRuns.id)).limit(5).all();
  const mappings = db.select().from(venueMappings).orderBy(asc(venueMappings.venueText)).all();
  const open = mappings.filter((m) => !m.fieldId && !m.ignore);
  const mapped = mappings.filter((m) => m.fieldId);
  const from = today();
  const list = db
    .select()
    .from(matches)
    .where(and(gte(matches.date, from), lte(matches.date, addDays(from, 56)), all ? undefined : isNotNull(matches.fieldId)))
    .orderBy(asc(matches.date), asc(matches.kickoffTime))
    .all();

  const MappingForm = ({ m }: { m: (typeof mappings)[number] }) => (
    <form action={saveVenueMappingAction} className="flex flex-wrap items-center gap-2 py-2">
      <ReturnTo path={r} />
      <input type="hidden" name="venueKey" value={m.venueKey} />
      <span className="min-w-72 flex-1 text-sm">{m.venueText}</span>
      <select className="input w-56" name="fieldId" defaultValue={m.ignore ? "ignore" : (m.fieldId ?? "")} aria-label="Platz">
        <option value="">– noch nicht zugeordnet –</option>
        <option value="ignore">fremder Platz (ignorieren)</option>
        {fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
      <select className="input w-40" name="quarterMask" defaultValue={m.quarterMask} aria-label="Platzteil für Spiele">
        {PART_OPTIONS.map((p) => <option key={p.mask} value={p.mask}>{p.label}</option>)}
      </select>
      <button className="btn-secondary btn-sm">Speichern</button>
    </form>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Spiele & Import"
        subtitle="Spiele werden täglich automatisch von fussball.de geladen."
        actions={
          <form action={runImportAction}>
            <ReturnTo path={r} />
            <button className="btn">Jetzt importieren</button>
          </form>
        }
      />
      <Flash ok={get("ok")} fehler={get("fehler")} />

      <Card title="Letzte Importe">
        {runs.length === 0 ? <Empty>Noch kein Import gelaufen.</Empty> : (
          <ul className="space-y-1 text-sm">
            {runs.map((x) => (
              <li key={x.id} className="flex flex-wrap gap-x-3">
                <span className="font-mono text-xs">{new Date(x.startedAt).toLocaleString("de-DE", { timeZone: "Europe/Berlin" })}</span>
                <span className={x.status === "error" ? "font-medium text-red-700" : x.status === "ok" ? "text-green-700" : ""}>{x.status === "ok" ? "OK" : x.status === "error" ? "Fehler" : "läuft"}</span>
                <span className="text-slate-600">{x.created} neu · {x.updated} geändert · {x.cancelled} abgesetzt</span>
                <span className="text-xs text-slate-500">{x.message?.split("\n").join(" · ")}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <section id="spielorte">
        <Card
          title={`Spielorte ohne Zuordnung (${open.length})`}
          actions={
            open.length > 0 && (
              <form action={ignoreAllOpenVenuesAction}>
                <ReturnTo path="/admin/spiele#spielorte" />
                <ConfirmSubmit
                  className="btn-secondary btn-sm"
                  message={`Wirklich alle ${open.length} Spielorte ohne Zuordnung als „fremder Platz“ markieren? Sie erscheinen dann nicht mehr in dieser Liste (lassen sich aber unter „Zugeordnete Spielorte und ignorierte“ wieder ändern).`}
                >
                  Alle als fremder Platz ignorieren
                </ConfirmSubmit>
              </form>
            )
          }
        >
          {open.length === 0 ? <Empty>Alle Spielorte sind zugeordnet.</Empty> : (
            <div className="divide-y divide-slate-100">{open.map((m) => <MappingForm key={m.venueKey} m={m} />)}</div>
          )}
          <p className="mt-2 text-xs text-slate-500">Auswärtsplätze auf „fremder Platz“ setzen, damit sie hier nicht mehr erscheinen.</p>
        </Card>
      </section>

      <details className="card">
        <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold">Zugeordnete Spielorte ({mapped.length}) und ignorierte ({mappings.length - mapped.length - open.length})</summary>
        <div className="divide-y divide-slate-100 px-4 pb-3">
          {mappings.filter((m) => m.fieldId || m.ignore).map((m) => <MappingForm key={m.venueKey} m={m} />)}
        </div>
      </details>

      <div className="flex gap-1">
        <TabLink href="/admin/spiele" active={!all}>Spiele auf unseren Plätzen</TabLink>
        <TabLink href="/admin/spiele?alle=1" active={all}>Alle Spiele</TabLink>
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Datum</th><th>Zeit</th><th>Spiel</th><th>Platz</th><th>Status</th><th /></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={6}><Empty>Keine Spiele.</Empty></td></tr>}
            {list.map((m) =>
              editId === m.id ? (
                <tr key={m.id} className="bg-slate-50">
                  <td colSpan={6}>
                    <div className="mb-2 text-sm font-medium">{m.homeTeamName} – {m.awayTeamName} <span className="text-xs text-slate-500">{m.matchNumber} · {m.venueText}</span></div>
                    <form action={saveMatchAction} className="flex flex-wrap items-end gap-2">
                      <ReturnTo path={r} />
                      <input type="hidden" name="id" value={m.id} />
                      <div><label className="label">Datum</label><input className="input" type="date" name="date" defaultValue={m.date} /></div>
                      <div><label className="label">Anstoß</label><input className="input" type="time" name="kickoffTime" defaultValue={m.kickoffTime} /></div>
                      <div className="w-24"><label className="label" title="Gesamte Platzbelegung inkl. 30 Min. vor Anpfiff">Belegung (Min.)</label><input className="input" type="number" name="durationMin" defaultValue={m.durationMin} /></div>
                      <div>
                        <label className="label">Platz</label>
                        <select className="input w-52" name="fieldId" defaultValue={m.fieldId ?? ""}>
                          <option value="">– kein eigener Platz –</option>
                          {fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="label">Platzteil</label>
                        <select className="input w-40" name="quarterMask" defaultValue={m.quarterMask}>{PART_OPTIONS.map((p) => <option key={p.mask} value={p.mask}>{p.label}</option>)}</select>
                      </div>
                      <div>
                        <label className="label">Status</label>
                        <select className="input" name="status" defaultValue={m.status}><option value="geplant">geplant</option><option value="abgesetzt">abgesetzt</option></select>
                      </div>
                      <button className="btn btn-sm">Speichern</button>
                      <a href={r} className="btn-secondary btn-sm">Abbrechen</a>
                    </form>
                  </td>
                </tr>
              ) : (
                <tr key={m.id} className={m.status === "abgesetzt" ? "text-slate-400" : ""}>
                  <td className="whitespace-nowrap">{formatDate(m.date)}</td>
                  <td className="font-mono text-xs">{m.kickoffTime}<div className="text-slate-400">{m.durationMin} Min.</div></td>
                  <td>
                    <span className="mr-1.5 inline-block size-2 rounded-full" style={{ background: clubById.get(m.homeClubId ?? m.awayClubId ?? -1)?.color ?? "#999" }} />
                    {m.homeTeamName} – {m.awayTeamName}
                    <div className="text-xs text-slate-500">{ageGroupLabel(m.ageGroup) ?? "–"} · {m.competition}</div>
                  </td>
                  <td className="text-xs">{m.fieldId ? `${fieldById.get(m.fieldId)?.name} · ${maskLabel(m.quarterMask)}` : m.venueText ?? "–"}</td>
                  <td className="text-xs">
                    {m.status}
                    {m.manualOverride && <div className="text-amber-700">manuell</div>}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <a className="btn-secondary btn-sm" href={`${r}${r.includes("?") ? "&" : "?"}bearbeiten=${m.id}`}>Anpassen</a>
                    {m.manualOverride && (
                      <form action={saveMatchAction} className="ml-1 inline">
                        <ReturnTo path={r} />
                        <input type="hidden" name="id" value={m.id} />
                        <input type="hidden" name="reset" value="1" />
                        <button className="btn-secondary btn-sm" title="fussball.de-Daten wieder übernehmen">Zurücksetzen</button>
                      </form>
                    )}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
