"use client";

import { useMemo, useState } from "react";
import { parseGoogleContacts, type ContactRow } from "@/lib/googleCsv";

interface Props {
  action: (f: FormData) => void | Promise<void>;
  existingEmails: string[];
  clubs: { shortName: string }[];
}

/** Liest die CSV nur im Browser; an den Server gehen ausschließlich die angehakten Zeilen. */
export function TrainerImport({ action, existingEmails, clubs }: Props) {
  const [rows, setRows] = useState<(ContactRow & { pick: boolean; status: string })[] | null>(null);
  const [onlyTrainers, setOnlyTrainers] = useState(true);
  const existing = useMemo(() => new Set(existingEmails), [existingEmails]);

  async function load(file: File) {
    const contacts = parseGoogleContacts(await file.text());
    setRows(
      contacts.map((c) => {
        const status = !c.email ? "keine E-Mail" : existing.has(c.email) ? "schon vorhanden" : !c.name ? "kein Name" : "";
        return { ...c, status, pick: !status && !!c.club };
      }),
    );
  }

  const shown = rows?.filter((r) => !onlyTrainers || r.club) ?? [];
  const picked = rows?.filter((r) => r.pick) ?? [];
  const update = (i: number, patch: Partial<ContactRow & { pick: boolean }>) =>
    setRows((rs) => rs!.map((r) => (r === shown[i] ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <label className="label">Google-Kontakte als „Google CSV“ exportiert</label>
        <input type="file" accept=".csv,text/csv" className="text-sm" onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} />
        <p className="mt-2 text-xs text-slate-500">
          Die Datei wird nur in deinem Browser gelesen und nicht hochgeladen oder gespeichert. Übertragen werden nur die angehakten Trainer.
        </p>
      </div>

      {rows && (
        <form action={action} className="card overflow-x-auto p-0">
          <input type="hidden" name="returnTo" value="/admin/trainer" />
          <input type="hidden" name="rows" value={JSON.stringify(picked.map(({ name, email, phone, club }) => ({ name, email, phone, club })))} />
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-2.5 text-sm">
            <strong>{rows.length} Kontakte gelesen</strong>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={onlyTrainers} onChange={(e) => setOnlyTrainers(e.target.checked)} />
              nur mit Label „… Trainer“
            </label>
            <button className="btn ml-auto" disabled={!picked.length}>{picked.length} Trainer anlegen</button>
          </div>
          <table className="table">
            <thead><tr><th /><th>Name</th><th>E-Mail</th><th>Telefon</th><th>Verein</th><th>Hinweis</th></tr></thead>
            <tbody>
              {shown.map((r, i) => (
                <tr key={i} className={r.status ? "text-slate-400" : ""}>
                  <td><input type="checkbox" checked={r.pick} disabled={!!r.status} onChange={(e) => update(i, { pick: e.target.checked })} /></td>
                  <td>{r.name}</td>
                  <td className="text-xs">{r.email}</td>
                  <td className="text-xs whitespace-nowrap">{r.phone}</td>
                  <td>
                    <select className="input py-0.5 text-sm" value={r.club ?? ""} disabled={!!r.status} onChange={(e) => update(i, { club: e.target.value || null })}>
                      <option value="">–</option>
                      {clubs.map((c) => <option key={c.shortName} value={c.shortName}>{c.shortName}</option>)}
                    </select>
                  </td>
                  <td className="text-xs">{r.status || r.labels.filter((l) => l !== "myContacts").join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </form>
      )}
    </div>
  );
}
