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

/** Minuten, die ein Spiel den Platz vor dem Anpfiff belegt (Aufwärmen, Aufbau). */
export const PRE_KICKOFF_MIN = 30;

/** Spielzeit (beide Halbzeiten) im Jugendbereich. */
const YOUTH_PLAY: Record<string, number> = { e: 50, d: 60, c: 70, b: 80, a: 90 };

/**
 * Gesamte Platzbelegung eines Spiels in Minuten, ab 30 Minuten vor dem Anpfiff:
 * - Spielfeste (Kinderfußball G/F/E): 30 + 90
 * - Jugend: 30 + Spielzeit + 10 Halbzeit + 10 Nachspielzeit (E 50, D 60, C 70, B 80, A 90)
 * - Senioren/Frauen: 30 + 90 + 15 Halbzeit + 10 Nachspielzeit
 * - Turniere: 30 + 240
 * - Pokalspiele: zusätzlich 15 Minuten Puffer
 */
export function defaultDuration(ageGroup: string | null, matchNumber: string, competition: string | null = null): number {
  const comp = (competition ?? "").toLowerCase();
  const a = (ageGroup ?? "").toLowerCase();
  const kind = matchNumber.slice(0, 2);
  if (kind === "TU" || kind === "HM") return PRE_KICKOFF_MIN + 240;
  if (comp.includes("kinderfußball") || comp.includes("spielfest") || /^[gf]-/.test(a)) return PRE_KICKOFF_MIN + 90;
  const cup = kind === "PO" || comp.includes("pokal") ? 15 : 0;
  const youth = a.match(/^([a-e])-/)?.[1];
  const game = youth ? YOUTH_PLAY[youth] + 10 + 10 : 90 + 15 + 10;
  return PRE_KICKOFF_MIN + game + cup;
}
