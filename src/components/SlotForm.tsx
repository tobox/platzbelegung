"use client";

import { useState } from "react";
import { allowedParts } from "@/lib/fieldParts";
import { WEEKDAYS } from "@/lib/time";

interface Slot {
  id: number;
  teamId: number;
  fieldId: number;
  quarterMask: number;
  weekday: number;
  startTime: string;
  endTime: string;
  kind: string;
  validFrom: string | null;
  validTo: string | null;
  note: string | null;
}

interface Props {
  action: (fd: FormData) => void | Promise<void>;
  seasonId: number;
  returnTo: string;
  fields: { id: number; name: string; division: number }[];
  teams: { id: number; label: string }[];
  slot?: Slot;
  defaults?: Partial<Slot>;
  cancelHref?: string;
}

export function SlotForm({ action, seasonId, returnTo, fields, teams, slot, defaults, cancelHref }: Props) {
  const init = slot ?? defaults ?? {};
  const [fieldId, setFieldId] = useState(init.fieldId ?? fields[0]?.id);
  const division = fields.find((f) => f.id === fieldId)?.division ?? 1;
  const parts = allowedParts(division);
  return (
    <form action={action} className="grid grid-cols-2 gap-2 md:grid-cols-6">
      <input type="hidden" name="returnTo" value={returnTo} />
      <input type="hidden" name="seasonId" value={seasonId} />
      {slot && <input type="hidden" name="id" value={slot.id} />}
      <div className="col-span-2">
        <label className="label">Team</label>
        <select className="input" name="teamId" defaultValue={init.teamId} required>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Wochentag</label>
        <select className="input" name="weekday" defaultValue={init.weekday ?? 1}>
          {WEEKDAYS.map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Von</label>
        <input className="input" type="time" name="startTime" step={900} defaultValue={init.startTime ?? "17:00"} required />
      </div>
      <div>
        <label className="label">Bis</label>
        <input className="input" type="time" name="endTime" step={900} defaultValue={init.endTime ?? "18:30"} required />
      </div>
      <div>
        <label className="label">Art</label>
        <select className="input" name="kind" defaultValue={init.kind ?? "training"}>
          <option value="training">Training</option>
          <option value="spielbetrieb">Reserviert für Heimspiele</option>
        </select>
      </div>
      <div className="col-span-2">
        <label className="label">Platz</label>
        <select className="input" name="fieldId" value={fieldId} onChange={(e) => setFieldId(Number(e.target.value))}>
          {fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Platzteil</label>
        <select className="input" name="quarterMask" key={division} defaultValue={init.quarterMask ?? 15}>
          {parts.map((p) => <option key={p.mask} value={p.mask}>{p.label}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Gültig ab (optional)</label>
        <input className="input" type="date" name="validFrom" defaultValue={init.validFrom ?? ""} />
      </div>
      <div>
        <label className="label">Gültig bis (optional)</label>
        <input className="input" type="date" name="validTo" defaultValue={init.validTo ?? ""} />
      </div>
      <div>
        <label className="label">Notiz</label>
        <input className="input" name="note" defaultValue={init.note ?? ""} maxLength={200} />
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-3 md:col-span-6">
        <button className="btn">{slot ? "Speichern" : "Eintrag hinzufügen"}</button>
        {cancelHref && <a href={cancelHref} className="btn-secondary">Abbrechen</a>}
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
          <input type="checkbox" name="force" /> trotz Überschneidung speichern (Platzteil bewusst teilen)
        </label>
      </div>
    </form>
  );
}
