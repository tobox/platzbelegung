/**
 * Lesbare Altersklasse aus der fussball.de-Angabe:
 * "D-Junioren" → "D-Jugend", "B-Juniorinnen" → "B-Juniorinnen", "Herren" → "Senioren".
 */
export function ageGroupLabel(ageGroup: string | null | undefined): string | null {
  const a = (ageGroup ?? "").trim();
  if (!a) return null;
  let m = a.match(/^([A-G])-Junioren\b/i);
  if (m) return `${m[1].toUpperCase()}-Jugend`;
  m = a.match(/^([A-G])-Juniorinnen\b/i);
  if (m) return `${m[1].toUpperCase()}-Juniorinnen`;
  if (/^(alte herren|altherren|ü\s?\d+|senioren)/i.test(a)) return `Senioren (${a})`;
  if (/^herren/i.test(a)) return "Senioren";
  if (/^frauen/i.test(a)) return "Seniorinnen (Frauen)";
  return a;
}
