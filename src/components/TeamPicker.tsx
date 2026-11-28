import type { Club, Team } from "@/db/schema";

/** Checkbox-Liste aller Teams, gruppiert nach Verein. */
export function TeamPicker({ clubs, teams, selected = [], name = "teamIds" }: { clubs: Club[]; teams: Team[]; selected?: number[]; name?: string }) {
  return (
    <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border border-slate-200 bg-white p-2">
      {clubs.map((c) => {
        const list = teams.filter((t) => t.clubId === c.id && !t.name.startsWith("Spielbetrieb"));
        if (!list.length) return null;
        return (
          <fieldset key={c.id}>
            <legend className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <span className="size-2 rounded-full" style={{ background: c.color }} />
              {c.shortName}
            </legend>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {list.map((t) => (
                <label key={t.id} className="inline-flex items-center gap-1 text-sm">
                  <input type="checkbox" name={name} value={t.id} defaultChecked={selected.includes(t.id)} />
                  {t.name}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
