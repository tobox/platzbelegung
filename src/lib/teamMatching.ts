/**
 * Ordnet eigene Teams (z. B. „JFV D1“, „TSV F2/3“) den Mannschaften von fussball.de zu
 * (z. B. „JFV Bensheim/Auerbach 1“ bei den D-Junioren), ohne dass eine Zuordnung gepflegt werden muss.
 */

const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4, V: 5 };

/** Altersklasse und Mannschaftsnummern eines eigenen Teams, z. B. „TSV F2/3“ → F, [2, 3] */
export function teamKey(name: string): { letter: string; numbers: number[] } | null {
  const m = name.match(/\b([A-G])(\d(?:\s*[/+]\s*\d)*)\s*$/);
  if (!m) return null;
  return { letter: m[1], numbers: m[2].split(/[/+]/).map((n) => Number(n.trim())) };
}

/** Altersklasse und Nummer einer fussball.de-Mannschaft, z. B. „TSV Auerbach 2 ( 9 )“ + „C-Junioren“ → C, 2 */
export function fdTeamKey(teamName: string, ageGroup: string | null): { letter: string; number: number } | null {
  const a = ageGroup?.match(/^([A-G])-Junioren$/); // Juniorinnen und Senioren werden nicht automatisch zugeordnet
  if (!a) return null;
  const base = teamName.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  const n = base.match(/\s(\d+)$/)?.[1];
  const r = base.match(/\s(I{1,3}|IV|V)$/)?.[1];
  return { letter: a[1], number: n ? Number(n) : r ? ROMAN[r] : 1 };
}

export interface MatchSide {
  clubId: number | null;
  teamName: string;
  fdTeamId: string | null;
}

/** Spielt dieses eigene Team auf dieser Seite des Spiels? */
export function teamPlays(
  team: { clubId: number; name: string; fussballDeTeamId?: string | null },
  side: MatchSide,
  ageGroup: string | null,
): boolean {
  if (team.fussballDeTeamId) return side.fdTeamId === team.fussballDeTeamId;
  if (side.clubId !== team.clubId) return false;
  const own = teamKey(team.name);
  const fd = fdTeamKey(side.teamName, ageGroup);
  return !!own && !!fd && own.letter === fd.letter && own.numbers.includes(fd.number);
}
