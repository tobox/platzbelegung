"use client";

import { useState } from "react";
import { allowedParts } from "@/lib/fieldParts";

interface Props {
  action: (fd: FormData) => void | Promise<void>;
  fields: { id: number; name: string; division: number }[];
  teams: { id: number; name: string; clubShort: string }[];
  returnTo: string;
  defaultDate: string;
}

/** Formular zum Buchen eines freien Platzes. Platzteile passen sich dem gewählten Platz an. */
export function BookingForm({ action, fields, teams, returnTo, defaultDate }: Props) {
  const [fieldId, setFieldId] = useState(fields[0]?.id);
  const division = fields.find((f) => f.id === fieldId)?.division ?? 1;
  const parts = allowedParts(division);

  return (
    <form action={action} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <input type="hidden" name="returnTo" value={returnTo} />
      <div className="col-span-2 sm:col-span-1">
        <label className="label" htmlFor="bf-team">Team</label>
        <select className="input" id="bf-team" name="teamId" required>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>{t.clubShort} · {t.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="bf-date">Datum</label>
        <input className="input" id="bf-date" type="date" name="date" min={defaultDate} defaultValue={defaultDate} required />
      </div>
      <div>
        <label className="label" htmlFor="bf-start">Von</label>
        <input className="input" id="bf-start" type="time" name="startTime" step={900} defaultValue="17:00" required />
      </div>
      <div>
        <label className="label" htmlFor="bf-end">Bis</label>
        <input className="input" id="bf-end" type="time" name="endTime" step={900} defaultValue="18:30" required />
      </div>
      <div className="col-span-2">
        <label className="label" htmlFor="bf-field">Platz</label>
        <select className="input" id="bf-field" name="fieldId" value={fieldId} onChange={(e) => setFieldId(Number(e.target.value))}>
          {fields.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      </div>
      <div className="col-span-2 sm:col-span-1">
        <label className="label" htmlFor="bf-part">Platzteil</label>
        <select className="input" id="bf-part" name="quarterMask" key={division}>
          {parts.map((p) => (
            <option key={p.mask} value={p.mask}>{p.label}</option>
          ))}
        </select>
      </div>
      <div className="col-span-2 sm:col-span-1">
        <label className="label" htmlFor="bf-note">Notiz (optional)</label>
        <input className="input" id="bf-note" name="note" maxLength={200} placeholder="z. B. Zusatztraining" />
      </div>
      <div className="col-span-2 sm:col-span-4">
        <button className="btn">Platz buchen</button>
        <span className="ml-3 text-xs text-slate-500">Die Buchung klappt nur, wenn der Platzteil in dieser Zeit frei ist.</span>
      </div>
    </form>
  );
}
