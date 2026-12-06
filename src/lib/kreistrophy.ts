/**
 * Kreistrophy Bergstraße (E-Junioren), Saison 2026/27.
 * Gruppeneinteilungen je Spieltag aus den Listen des Klassenleiters (DFBnet-Export).
 * Reihenfolge innerhalb einer Gruppe = Startfeld (2× Feld 3, 2× Feld 2, 2× Feld 1);
 * an Spieltag 1 die Reihenfolge der Einteilung.
 * Neuen Spieltag eintragen: einfach ein weiteres Element an SPIELTAGE anhängen.
 */

export interface KtGroup {
  teams: string[];
  host?: string;
}

export interface KtSpieltag {
  nr: number;
  groups: KtGroup[];
}

export const KREISTROPHY_SEASON = "2026/27";

export const SPIELTAGE: KtSpieltag[] = [
  {
    nr: 1,
    groups: [
      { host: "FSG Bensheim 1", teams: ["FSG Bensheim 1", "Stark. Heppenheim 1", "JFV Ulfenbachtal 1", "SV Fürth 1", "TV Lampertheim 1", "TSV Auerbach 1"] },
      { host: "SV Fürth", teams: ["SV Fürth 2", "TSV Auerbach 2", "JFV Bürstadt 1", "TV Lampertheim 2", "Stark. Heppenheim 2", "JFV Bürstadt 2"] },
      { host: "FC 07 Bensheim", teams: ["FC 07 Bensheim 1", "FSV Blau-Weiß Rimbach 1", "JFV BiNoWa 1", "SF Heppenheim 1", "SV/BSC Mörlenbach 1", "SG Gronau 1"] },
      { host: "SV Zwingenberg", teams: ["SV Zwingenberg 1", "JSG Unterfl./Trösel 1", "JSG Winterk./Kaiserturm 1", "JSG Reichenbach 1", "TV Lampertheim 3", "VfR Fehlheim 2"] },
      { host: "Starkenburgia Heppenheim", teams: ["VfB Lampertheim 1", "JFV BiNoWa 2", "Stark. Heppenheim 3", "SSG Einhausen 1", "JSG Fürth/Lörzenb./Mitlecht. 1", "TV Lampertheim 4"] },
      { host: "Olympia Lorsch", teams: ["Olympia Lorsch 2", "Olympia Lorsch 1", "VfR Fehlheim 1", "Olymp. Lampertheim 1", "FV Hofheim/Ried 1", "SV Fürth 3"] },
      { host: "SF Heppenheim", teams: ["SV/BSC Mörlenbach 2", "VfL Birkenau 1", "SF Heppenheim 2", "JFV Ulfenbachtal 3", "JFV W-Michelbach/Abtsteinach 1", "Tvgg. Lorsch 1"] },
      { host: "JFV Bürstadt", teams: ["JFV Bürstadt 4", "SV Zwingenberg 2", "JSG Winterk./Kaiserturm 2", "FV Hofheim/Ried 2", "JFV Bürstadt 3", "FSG Bensheim 2"] },
    ],
  },
  {
    nr: 2,
    groups: [
      { host: "SV Fürth 1", teams: ["SV Fürth 1", "Stark. Heppenheim 1", "TV Lampertheim 1", "FSG Bensheim 1", "JFV Bürstadt 1", "TSV Auerbach 2"] },
      { host: "JFV BiNoWa 1", teams: ["JFV Ulfenbachtal 1", "TSV Auerbach 1", "SV Fürth 2", "JFV Bürstadt 2", "JFV BiNoWa 1", "FSV Blau-Weiß Rimbach 1"] },
      { host: "TV Lampertheim 2", teams: ["TV Lampertheim 2", "Stark. Heppenheim 2", "FC 07 Bensheim 1", "SV/BSC Mörlenbach 1", "SV Zwingenberg 1", "JSG Winterk./Kaiserturm 1"] },
      { host: "VfR Fehlheim 2", teams: ["SF Heppenheim 1", "SG Gronau 1", "JSG Reichenbach 1", "VfR Fehlheim 2", "JSG Fürth/Lörzenb./Mitlecht. 1", "JFV BiNoWa 2"] },
      { host: "SV Fürth 3", teams: ["TV Lampertheim 3", "JSG Unterfl./Trösel 1", "Stark. Heppenheim 3", "SSG Einhausen 1", "Olympia Lorsch 2", "SV Fürth 3"] },
      { host: "VfB Lampertheim 1", teams: ["TV Lampertheim 4", "VfB Lampertheim 1", "JFV Bürstadt 4", "FV Hofheim/Ried 1", "VfL Birkenau 1", "JFV W-Michelbach/Abtsteinach 1"] },
      { host: "Tvgg. Lorsch 1", teams: ["Olympia Lorsch 1", "VfR Fehlheim 1", "Tvgg. Lorsch 1", "SV/BSC Mörlenbach 2", "JFV Bürstadt 3", "FV Hofheim/Ried 2"] },
      { host: "SF Heppenheim 2", teams: ["JFV Ulfenbachtal 3", "SF Heppenheim 2", "SV Zwingenberg 2", "JSG Winterk./Kaiserturm 2", "FSG Bensheim 2", "Olymp. Lampertheim 1"] },
    ],
  },
  {
    nr: 3,
    groups: [
      { host: "TV Lampertheim 1", teams: ["SV Fürth 1", "FSG Bensheim 1", "JFV Bürstadt 1", "TV Lampertheim 1", "JFV Ulfenbachtal 1", "JFV BiNoWa 1"] },
      { host: "TSV Auerbach 2", teams: ["Stark. Heppenheim 1", "TSV Auerbach 2", "TSV Auerbach 1", "JFV Bürstadt 2", "TV Lampertheim 2", "SV Zwingenberg 1"] },
      { host: "SV Fürth 2", teams: ["FSV Blau-Weiß Rimbach 1", "SV Fürth 2", "JSG Winterk./Kaiserturm 1", "SV/BSC Mörlenbach 1", "JSG Reichenbach 1", "JSG Fürth/Lörzenb./Mitlecht. 1"] },
      { host: "Stark. Heppenheim 2", teams: ["FC 07 Bensheim 1", "Stark. Heppenheim 2", "SF Heppenheim 1", "VfR Fehlheim 2", "SV Fürth 3", "Stark. Heppenheim 3"] },
      { host: "JFV BiNoWa 2", teams: ["JFV BiNoWa 2", "SG Gronau 1", "JSG Unterfl./Trösel 1", "SSG Einhausen 1", "FV Hofheim/Ried 1", "VfL Birkenau 1"] },
      { host: "Olympia Lorsch 1", teams: ["Olympia Lorsch 2", "TV Lampertheim 3", "JFV W-Michelbach/Abtsteinach 1", "JFV Bürstadt 4", "Olympia Lorsch 1", "VfR Fehlheim 1"] },
      { host: "SV Zwingenberg 2", teams: ["VfB Lampertheim 1", "TV Lampertheim 4", "Tvgg. Lorsch 1", "SV/BSC Mörlenbach 2", "JFV Ulfenbachtal 3", "SV Zwingenberg 2"] },
      { host: "Olymp. Lampertheim 1", teams: ["JFV Bürstadt 3", "FV Hofheim/Ried 2", "FSG Bensheim 2", "SF Heppenheim 2", "JSG Winterk./Kaiserturm 2", "Olymp. Lampertheim 1"] },
    ],
  },
  {
    nr: 4,
    groups: [
      { host: "Stark. Heppenheim 1", teams: ["SV Fürth 1", "FSG Bensheim 1", "JFV Bürstadt 1", "TV Lampertheim 1", "TSV Auerbach 1", "Stark. Heppenheim 1"] },
      { host: "JFV BiNoWa 1", teams: ["JFV Ulfenbachtal 1", "JFV BiNoWa 1", "TSV Auerbach 2", "TV Lampertheim 2", "SV/BSC Mörlenbach 1", "JSG Fürth/Lörzenb./Mitlecht. 1"] },
      { host: "SF Heppenheim 1", teams: ["SV Zwingenberg 1", "JFV Bürstadt 2", "JSG Winterk./Kaiserturm 1", "SV Fürth 2", "SF Heppenheim 1", "SV Fürth 3"] },
      { host: "FSV Blau-Weiß Rimbach 1", teams: ["JSG Reichenbach 1", "FSV Blau-Weiß Rimbach 1", "Stark. Heppenheim 2", "Stark. Heppenheim 3", "FV Hofheim/Ried 1", "JFV BiNoWa 2"] },
      { host: "JFV Bürstadt 4", teams: ["FC 07 Bensheim 1", "VfR Fehlheim 2", "VfL Birkenau 1", "SSG Einhausen 1", "JFV Bürstadt 4", "Olympia Lorsch 2"] },
      { host: "VfB Lampertheim 1", teams: ["SG Gronau 1", "JSG Unterfl./Trösel 1", "JFV W-Michelbach/Abtsteinach 1", "Olympia Lorsch 1", "VfB Lampertheim 1", "TV Lampertheim 4"] },
      { host: "TV Lampertheim 3", teams: ["TV Lampertheim 3", "VfR Fehlheim 1", "JFV Ulfenbachtal 3", "SV/BSC Mörlenbach 2", "FV Hofheim/Ried 2", "JSG Winterk./Kaiserturm 2"] },
      { host: "Tvgg. Lorsch 1", teams: ["Tvgg. Lorsch 1", "SV Zwingenberg 2", "FSG Bensheim 2", "JFV Bürstadt 3", "SF Heppenheim 2", "Olymp. Lampertheim 1"] },
    ],
  },
];

export const TOTAL_SPIELTAGE = 6;

export type KtClub = "TSV" | "FC07" | "FSG" | null;

/** Hervorgehobene Vereine anhand des Mannschaftsnamens */
export function ktClub(team: string): KtClub {
  if (/^TSV Auerbach\b/.test(team)) return "TSV";
  if (/^FC 07 Bensheim\b/.test(team)) return "FC07";
  if (/^FSG Bensheim\b/.test(team)) return "FSG";
  return null;
}

export type KtColor = Exclude<KtClub, null> | "FEHLHEIM" | "GRONAU" | "SCHWANHEIM";

/** Bensheimer Vereine (inkl. Stadtteile) für Farbe und „Unsere Teams“ */
export function ktColor(team: string): KtColor | null {
  const own = ktClub(team);
  if (own) return own;
  if (/\bFehlheim\b/.test(team)) return "FEHLHEIM";
  if (/\bGronau\b/.test(team)) return "GRONAU";
  if (/\bSchwanheim\b/.test(team)) return "SCHWANHEIM";
  return null;
}

/** Name in der Kreistrophy zu einem eigenen Team (z. B. „TSV E2“ → „TSV Auerbach 2“), sonst null. */
export function ktTeamName(clubShort: string | null | undefined, teamName: string): string | null {
  const prefix = clubShort === "TSV" ? "TSV Auerbach" : clubShort === "FC07" ? "FC 07 Bensheim" : clubShort === "FSG" ? "FSG Bensheim" : null;
  const m = teamName.match(/\bE(\d)\b/);
  if (!prefix || !m) return null;
  const name = `${prefix} ${m[1]}`;
  return allTeams().includes(name) ? name : null;
}

/** Gruppennummer (1-basiert) je Team an einem Spieltag */
export function groupIndex(st: KtSpieltag): Map<string, number> {
  const m = new Map<string, number>();
  st.groups.forEach((g, i) => g.teams.forEach((t) => m.set(t, i + 1)));
  return m;
}

/** Wechsel von Spieltag i nach i+1: Gruppendifferenz (negativ = Aufstieg, da Gruppe 1 oben). */
export function moves(from: KtSpieltag, to: KtSpieltag): Map<string, number> {
  const a = groupIndex(from);
  const b = groupIndex(to);
  const out = new Map<string, number>();
  for (const [t, g] of a) {
    const n = b.get(t);
    if (n !== undefined) out.set(t, n - g);
  }
  return out;
}

export function allTeams(): string[] {
  return [...new Set(SPIELTAGE.flatMap((s) => s.groups.flatMap((g) => g.teams)))];
}

/** Verlauf eines Teams: Gruppe je Spieltag */
export function teamPath(team: string): (number | null)[] {
  return SPIELTAGE.map((s) => groupIndex(s).get(team) ?? null);
}
