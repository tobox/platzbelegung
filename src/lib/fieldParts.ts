/**
 * Platzteile als 4-Bit-Maske: Viertel 1a=1, 1b=2 (1. Hälfte), 2a=4, 2b=8 (2. Hälfte).
 * 1. Hälfte = 3, 2. Hälfte = 12, ganzer Platz = 15.
 */

export const FULL = 15;

export type Division = 1 | 2 | 4;

export const PART_OPTIONS: { mask: number; label: string; minDivision: Division }[] = [
  { mask: 15, label: "ganzer Platz", minDivision: 1 },
  { mask: 3, label: "1. Hälfte", minDivision: 2 },
  { mask: 12, label: "2. Hälfte", minDivision: 2 },
  { mask: 1, label: "¼ 1a (1. Hälfte)", minDivision: 4 },
  { mask: 2, label: "¼ 1b (1. Hälfte)", minDivision: 4 },
  { mask: 4, label: "¼ 2a (2. Hälfte)", minDivision: 4 },
  { mask: 8, label: "¼ 2b (2. Hälfte)", minDivision: 4 },
  { mask: 6, label: "½ Mitte (1b+2a)", minDivision: 4 },
  { mask: 7, label: "¾ (ohne 2b)", minDivision: 4 },
  { mask: 14, label: "¾ (ohne 1a)", minDivision: 4 },
];

function isContiguous(mask: number): boolean {
  if (mask <= 0 || mask > 15) return false;
  let m = mask;
  while ((m & 1) === 0) m >>= 1;
  return (m & (m + 1)) === 0;
}

export function isMaskAllowed(mask: number, division: number): boolean {
  if (mask === FULL) return true;
  if (division === 2) return mask === 3 || mask === 12;
  if (division === 4) return isContiguous(mask);
  return false;
}

export function allowedParts(division: number) {
  return PART_OPTIONS.filter((p) => isMaskAllowed(p.mask, division));
}

export function maskLabel(mask: number): string {
  return PART_OPTIONS.find((p) => p.mask === mask)?.label ?? `Teile ${mask}`;
}

/** Anzahl Spalten, in denen ein Platz in der Ansicht dargestellt wird. */
export function columnsFor(division: number): number {
  return division === 4 ? 4 : division === 2 ? 2 : 1;
}

/** Spaltenbereich (0-basiert, Ende exklusiv) einer Maske in einer Darstellung mit `cols` Spalten. */
export function maskColumns(mask: number, cols: number): [number, number] {
  const quarters = [0, 1, 2, 3].filter((i) => mask & (1 << i));
  const first = quarters[0] ?? 0;
  const last = quarters[quarters.length - 1] ?? 3;
  const per = 4 / cols;
  return [Math.floor(first / per), Math.floor(last / per) + 1];
}
