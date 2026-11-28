/**
 * Normalisiert Spielort-Texte von fussball.de, damit Zuordnungen robust sind.
 * "Kunstrasenplatz, KR Bensheim (Italia), Berliner Ring 116, 64625 Bensheim"
 *   -> "kr bensheim (italia), berliner ring 116, 64625 bensheim"
 */
export function normalizeVenue(text: string): string {
  return text
    .replace(/[​-‍﻿]/g, "")
    .replace(/^\s*(kunstrasenplatz|rasenplatz|hartplatz|halle|sporthalle|tennenplatz|kunstrasen|rasen)\s*,\s*/i, "")
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ", ")
    .trim()
    .toLowerCase();
}

/** Standard-Spieldauer (inkl. Auf-/Abbau) in Minuten nach Altersklasse. */
export function defaultDuration(ageGroup: string | null, matchNumber: string): number {
  if (matchNumber.startsWith("TU")) return 240;
  const a = (ageGroup ?? "").toLowerCase();
  if (/^(g|f)-/.test(a)) return 90;
  if (/^e-/.test(a)) return 90;
  if (/^d-/.test(a)) return 105;
  if (/^c-/.test(a)) return 120;
  return 135; // B-/A-Junioren, Herren, Frauen, Alte Herren
}
