"use client";

import { useState, useTransition } from "react";
import { setMatchClubFilterAction } from "@/app/actions/matchFilter";

/** Auswahl „Verein“ auf der Spiele-Seite; die Wahl wird dauerhaft gespeichert. */
export function MatchClubFilter({ value, options }: { value: string; options: { value: string; label: string }[] }) {
  const [pending, start] = useTransition();
  const [current, setCurrent] = useState(value);
  return (
    <label className="flex items-center gap-1.5 text-sm text-slate-600">
      Verein
      <select
        value={current}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.value;
          setCurrent(v);
          start(() => setMatchClubFilterAction(v));
        }}
        className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 disabled:opacity-60"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
