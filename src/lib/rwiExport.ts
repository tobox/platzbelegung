/** Trainingszeiten im Format der RWI-Liste: Team | Tag | Zeit | Platz (Team- und gleiche Platzzellen zusammengefasst). */
import { WEEKDAYS } from "./time";

export interface RwiSlot {
  teamName: string;
  clubShort: string;
  clubName: string;
  weekday: number;
  startTime: string;
  endTime: string;
  fieldName: string;
  validFrom: string | null;
  validTo: string | null;
}

export interface RwiRow { day: string; time: string; field: string }
export interface RwiBlock { label: string; rows: RwiRow[] }

const AGE: Record<string, number> = { A: 19, B: 17, C: 15, D: 13, E: 11, F: 9, G: 7 };

/** „JFV C1“ → „U-15 C-1 Junioren JFV Bensheim/Auerbach“, „TSV Mä B“ → „B-Juniorinnen“ … */
export function rwiTeamLabel(teamName: string, clubShort: string, clubName: string): { label: string; sort: number } {
  const n = teamName.replace(new RegExp(`^${clubShort}\\s+`), "").trim();
  if (/^Aktive\s+\w*?(\d)$/i.test(n)) { const nr = n.match(/(\d)$/)![1]; return { label: `${nr}. Herren`, sort: 10 + Number(nr) }; }
  if (/^Soma/i.test(n)) return { label: "SOMA „Alte Herren“", sort: 20 };
  if (/^AH/i.test(n)) return { label: n, sort: 25 };
  const girls = n.match(/^Mä\s+([A-G](?:\/[A-G])*)$/i);
  if (girls) {
    const letters = girls[1].toUpperCase().split("/");
    return { label: letters.length > 1 ? `${letters.join(" & ")} Juniorinnen` : `${letters[0]}-Juniorinnen`, sort: 300 + (letters[0].charCodeAt(0) - 65) };
  }
  const youth = n.match(/^([A-G])(\d+(?:\/\d+)*)$/i);
  if (youth) {
    const letter = youth[1].toUpperCase();
    const nums = youth[2].split("/");
    const teams = nums.length > 1 ? `${letter}-${nums.slice(0, -1).join(`, ${letter}-`)} und ${letter}-${nums.at(-1)}` : `${letter}-${nums[0]}`;
    return { label: `U-${AGE[letter]} ${teams} Junioren ${clubName}`, sort: 100 + (letter.charCodeAt(0) - 65) * 10 + Number(nums[0]) };
  }
  return { label: teamName, sort: 500 };
}

const fmtDay = (d: string) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.`;
const fieldLabel = (name: string) => name.replace(/\s*\(.*\)\s*$/, "");

export function buildRwiBlocks(slots: RwiSlot[]): RwiBlock[] {
  // je Team (und Gültigkeitszeitraum) einen Block
  const groups = new Map<string, { label: string; sort: number; rows: (RwiRow & { k: string })[] }>();
  for (const s of slots) {
    const { label, sort } = rwiTeamLabel(s.teamName, s.clubShort, s.clubName);
    const validity = s.validFrom || s.validTo ? ` - nur ${s.validFrom ? fmtDay(s.validFrom) : ""} bis ${s.validTo ? fmtDay(s.validTo) : ""}`.replace("nur  bis", "nur bis") : "";
    const key = `${label}${validity}`;
    const g = groups.get(key) ?? { label: key, sort: sort + (validity ? 0.5 : 0), rows: [] };
    const row = { day: WEEKDAYS[s.weekday - 1], time: `${s.startTime} – ${s.endTime}`, field: fieldLabel(s.fieldName), k: `${s.weekday}|${s.startTime}` };
    if (!g.rows.some((r) => r.k === row.k && r.field === row.field && r.time === row.time)) g.rows.push(row);
    groups.set(key, g);
  }
  for (const g of groups.values()) {
    g.rows.sort((a, b) => a.k.localeCompare(b.k));
    // direkt anschließende Zeiten am selben Tag/Platz zusammenfassen (17:30–18:00 + 18:00–19:00 → 17:30–19:00)
    g.rows = g.rows.reduce<typeof g.rows>((acc, r) => {
      const prev = acc.at(-1);
      const [ps, pe] = prev?.time.split(" – ") ?? [];
      const [rs, re] = r.time.split(" – ");
      if (prev && prev.day === r.day && prev.field === r.field && pe === rs) prev.time = `${ps} – ${re}`;
      else acc.push({ ...r });
      return acc;
    }, []);
  }

  // Teams mit identischen Zeiten zusammenfassen („1. Herren und 2. Herren“)
  const merged: { label: string; sort: number; rows: RwiRow[] }[] = [];
  const sig = (rows: RwiRow[]) => rows.map((r) => `${r.day}|${r.time}|${r.field}`).join(";");
  for (const g of [...groups.values()].sort((a, b) => a.sort - b.sort || a.label.localeCompare(b.label))) {
    const same = merged.find((m) => sig(m.rows) === sig(g.rows));
    if (same) same.label += ` und ${g.label}`;
    else merged.push({ label: g.label, sort: g.sort, rows: g.rows.map(({ day, time, field }) => ({ day, time, field })) });
  }
  return merged.map(({ label, rows }) => ({ label, rows }));
}
