import type { Club } from "@/db/schema";
import Link from "next/link";

export function Legend({ clubs, activeClubId, hrefFor }: { clubs: Club[]; activeClubId?: number; hrefFor: (clubId?: number) => string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
      {clubs.map((c) => (
        <Link
          key={c.id}
          href={hrefFor(activeClubId === c.id ? undefined : c.id)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 ${
            activeClubId === c.id ? "border-slate-700 bg-white font-medium text-slate-900" : "border-transparent hover:border-slate-300"
          }`}
          title={activeClubId === c.id ? "Hervorhebung aufheben" : `${c.name} hervorheben`}
        >
          <span className="size-2.5 rounded-full" style={{ background: c.color }} />
          {c.shortName}
        </Link>
      ))}
      <span className="mx-1 h-4 w-px bg-slate-300" />
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-5 rounded-sm bg-slate-600" /> Spiel
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-5 rounded-sm border border-dashed border-slate-400 bg-slate-100" /> für Heimspiele reserviert
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="striped h-3 w-5 rounded-sm border border-dashed border-slate-300" /> abgesagt / frei
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-3 w-5 rounded-sm ring-2 ring-red-500 ring-inset" /> Überschneidung
      </span>
    </div>
  );
}
