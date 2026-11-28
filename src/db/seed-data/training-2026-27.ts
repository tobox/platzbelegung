/**
 * Startbelegung Wochenplan Saison 2026/27.
 * Quelle: PDF „Trainingszeiten_Fussball_TSV_JFV_Saison_2026_27.pdf“ (Stand 19.11.2026, nicht im Repository)
 *
 * Übertragung:
 * - Aufeinanderfolgende gleiche 30-Minuten-Zellen sind zu einem Slot zusammengefasst.
 * - Den Verein bestimmt die Zellenfarbe laut PDF-Legende:
 *   grün = Senioren TSV, gelb = TSV-Jugend (JFV- vs. TSV-Teams nach Bezeichnung zugeordnet),
 *   grau = FC07, orange = FC Italia, blau = FSG, dunkelblau = Talentförderung,
 *   lila = Winterzeit (Gastvereine).
 * - Spalte „Spieltermine (alternativ)“ wurde nicht übernommen (nur Hinweise auf Spielzeiten).
 * - Für die Spalte „Übungsrasen“ enthält das PDF keine Einträge.
 * - Teilen sich zwei Teams laut PDF eine Zelle (z. B. „F4 / Fehlh.“), gibt es je Team einen Slot
 *   auf derselben Fläche (Feld `shared`). Die Konfliktprüfung meldet diese Überschneidungen absichtlich.
 */

export type ClubKey = "TSV" | "JFV" | "FC07" | "ITALIA" | "FSG" | "GAST" | "SONST";
export type FieldKey =
  | "TSV_KR" // TSV-Kunstrasen (KR2) Weiherhaus
  | "FC07_KR" // FC07-Kunstrasen (KR1) Weiherhaus
  | "ITALIA_KR" // Italia-Kunstrasen, Berliner Ring 116
  | "FSG_KR" // Kunstrasen Berliner Ring (FSG), Berliner Ring 114. Im PDF: „FSG KR – eine Hälfte“
  | "FC07_KSF" // FC07-Kleinspielfeld
  | "TSV_KSF" // TSV-Kleinspielfeld (F5KR)
  | "UEBUNGSWIESE";

/** H1/H2 = 1./2. Hälfte laut PDF, Q1–Q4 = Viertel, full = ganzer Platz */
export type Part = "full" | "H1" | "H2" | "Q1" | "Q2" | "Q3" | "Q4";

export const PART_MASK: Record<Part, number> = {
  full: 15,
  H1: 3,
  H2: 12,
  Q1: 1,
  Q2: 2,
  Q3: 4,
  Q4: 8,
};

/**
 * Zusätzliche Pseudo-Vereine für Belegungen, die zu keinem der fünf Vereine gehören.
 * GAST: Gastvereine zur Winterzeit (Fehlheim, Gronau, Schwanheim, Schönberg)
 * SONST: Schulen (Goethe, Schiller) und Talentförderung
 */
export const PSEUDO_CLUBS: Record<"GAST" | "SONST", { name: string; shortName: string; color: string }> = {
  GAST: { name: "Gastvereine (Winterzeit)", shortName: "Gäste", color: "#7e1e80" },
  SONST: { name: "Schulen & Talentförderung", shortName: "Sonstige", color: "#2f5597" },
};

/** Vorschlag für die Gültigkeit. Im PDF steht nur „Saison 2026/27“ und „Winterzeit“. */
export const SEASON = { name: "Saison 2026/27", startDate: "2026-07-01", endDate: "2027-06-30" };
export const WINTER = { name: "Winterzeit 2026/27", startDate: "2026-11-01", endDate: "2027-03-31" };

export interface SeedSlot {
  /** 1 = Montag … 7 = Sonntag */
  day: number;
  field: FieldKey;
  part: Part;
  start: string;
  end: string;
  team: string;
  club: ClubKey;
  /** Belegung nur in der Winterzeit (lila im PDF) */
  winter?: true;
  /** Samstag/Sonntag: Zeitfenster für Heimspiele, kein Training */
  matchWindow?: true;
  /** Zelle wird laut PDF mit einem anderen Team geteilt */
  shared?: true;
  /** Optional: gilt nur bis zu diesem Datum */
  validUntil?: string;
  /** Grund, falls die Übertragung unsicher ist */
  uncertain?: string;
  note?: string;
}

const S = (
  day: number,
  field: FieldKey,
  part: Part,
  start: string,
  end: string,
  team: string,
  club: ClubKey,
  extra: Partial<SeedSlot> = {},
): SeedSlot => ({ day, field, part, start, end, team, club, ...extra });

const W = { winter: true } as const;
const SH = { shared: true } as const;
const MW = { matchWindow: true } as const;

export const TRAINING_SLOTS_2026_27: SeedSlot[] = [
  // ───────────────────────── Montag ─────────────────────────
  S(1, "TSV_KR", "H1", "17:00", "20:00", "Talentförderung", "SONST"),
  S(1, "TSV_KR", "H2", "17:00", "18:30", "TSV E1", "TSV", { note: "18:00–18:30 im PDF „E1 (C1)“" }),
  S(1, "TSV_KR", "H2", "18:30", "19:30", "JFV C1", "JFV"),
  S(1, "TSV_KR", "H2", "19:30", "21:00", "JFV A1", "JFV"),
  S(1, "FC07_KR", "H1", "16:30", "18:00", "FC07 E1", "FC07"),
  S(1, "FC07_KR", "H2", "16:30", "18:00", "FC07 F1+2", "FC07"),
  S(1, "FC07_KR", "H1", "18:00", "20:00", "JFV B2", "JFV"),
  S(1, "FC07_KR", "H2", "18:00", "19:30", "TSV E2", "TSV"),
  S(1, "FC07_KR", "H2", "19:30", "21:30", "Gronau", "GAST", W),
  S(1, "ITALIA_KR", "H1", "17:00", "18:30", "TSV F2/3", "TSV"),
  S(1, "ITALIA_KR", "H2", "15:30", "16:30", "FSG", "FSG"),
  S(1, "ITALIA_KR", "H2", "16:30", "18:30", "FSG E2", "FSG"),
  S(1, "ITALIA_KR", "H2", "18:30", "20:00", "FSG B1/2", "FSG"),
  S(1, "ITALIA_KR", "H2", "20:00", "21:30", "Schwanheim", "GAST", W),
  S(1, "FC07_KSF", "full", "15:30", "18:00", "FC07 G1", "FC07"),
  S(1, "TSV_KSF", "full", "15:30", "17:00", "TSV G2", "TSV"),
  S(1, "TSV_KSF", "full", "17:00", "18:30", "TSV F4", "TSV", { ...SH, note: "PDF: „F4 / Fehlh.“" }),
  S(1, "TSV_KSF", "full", "17:00", "18:30", "Fehlheim", "GAST", { ...W, ...SH, note: "PDF: „F4 / Fehlh.“" }),
  S(1, "TSV_KSF", "full", "20:00", "20:30", "TSV F4", "TSV", { validUntil: "2026-11-30", note: "PDF: „F4 bis Nov.“, Zelle nicht farbig markiert" }),
  S(1, "FSG_KR", "H1", "15:30", "19:00", "FSG", "FSG"),
  S(1, "FSG_KR", "H1", "19:00", "21:00", "Fehlheim", "GAST", W),
  S(1, "FSG_KR", "H1", "21:00", "21:30", "FSG", "FSG"),

  // ───────────────────────── Dienstag ─────────────────────────
  S(2, "TSV_KR", "full", "14:00", "15:30", "Goethe-Schule", "SONST", { uncertain: "PDF nennt nur „Goethe bis 15:30“, Beginn angenommen wie beim Kleinspielfeld" }),
  S(2, "TSV_KSF", "full", "14:00", "15:30", "Goethe-Schule", "SONST"),
  S(2, "TSV_KR", "H1", "16:00", "17:00", "TSV G1", "TSV"),
  S(2, "TSV_KR", "H2", "16:30", "18:00", "TSV F1", "TSV"),
  S(2, "TSV_KR", "H1", "18:00", "19:30", "JFV C1", "JFV"),
  S(2, "TSV_KR", "H2", "18:00", "19:30", "JFV C2", "JFV"),
  S(2, "TSV_KR", "H1", "19:30", "21:00", "Aktive TSV1", "TSV"),
  S(2, "TSV_KR", "H2", "19:30", "21:00", "Aktive TSV2", "TSV"),
  S(2, "FC07_KR", "Q1", "17:00", "18:00", "JFV Torwarttraining B/C", "JFV", { note: "PDF: „TW-B+C“, Viertel der 1. Hälfte" }),
  S(2, "FC07_KR", "H2", "17:30", "19:30", "JFV D2", "JFV"),
  S(2, "FC07_KR", "H1", "18:00", "19:30", "JFV B1", "JFV"),
  S(2, "FC07_KR", "H1", "19:30", "20:00", "B1 / Aktive FC07", "FC07", { note: "PDF: „B1 /akt. 07“ (grau)" }),
  S(2, "FC07_KR", "H1", "20:00", "21:00", "Aktive FC07", "FC07"),
  S(2, "FC07_KR", "H2", "19:30", "21:00", "Aktive FC07", "FC07"),
  S(2, "ITALIA_KR", "H1", "16:30", "17:30", "Fehlheim U6", "GAST", W),
  S(2, "ITALIA_KR", "H1", "17:30", "19:00", "JFV D1", "JFV"),
  S(2, "ITALIA_KR", "H1", "19:00", "21:00", "Fehlheim", "GAST", W),
  S(2, "ITALIA_KR", "H2", "15:30", "16:30", "FSG", "FSG"),
  S(2, "ITALIA_KR", "H2", "16:30", "19:00", "FSG C1", "FSG"),
  S(2, "ITALIA_KR", "H2", "19:00", "21:00", "FSG Senioren", "FSG"),
  S(2, "ITALIA_KR", "H2", "21:00", "21:30", "FSG", "FSG"),
  S(2, "FC07_KSF", "full", "17:00", "19:30", "FC07 F1 TT", "FC07"),
  S(2, "TSV_KSF", "full", "15:30", "17:00", "TSV Bambini", "TSV", { note: "PDF: „ab 15:30 G3“" }),
  S(2, "TSV_KSF", "full", "17:00", "18:30", "TSV Mä F", "TSV"),
  S(2, "FSG_KR", "H1", "16:00", "21:30", "FSG", "FSG"),

  // ───────────────────────── Mittwoch ─────────────────────────
  S(3, "TSV_KR", "H1", "16:00", "17:30", "JFV D3", "JFV"),
  S(3, "TSV_KR", "H2", "16:30", "17:30", "TSV Mä F", "TSV"),
  S(3, "TSV_KR", "H1", "17:30", "19:00", "TSV C2", "TSV", { note: "18:30–19:00 im PDF „TSV C2 /M-B“ (Übergang zu Mä B)" }),
  S(3, "TSV_KR", "H2", "17:30", "19:00", "TSV C1", "TSV"),
  S(3, "TSV_KR", "H1", "19:00", "20:30", "TSV Mä B", "TSV"),
  S(3, "TSV_KR", "H2", "19:30", "21:00", "JFV A1", "JFV"),
  S(3, "FC07_KR", "H1", "15:30", "18:00", "FC07 E1", "FC07"),
  S(3, "FC07_KR", "H2", "15:30", "17:30", "FC07 (unbekannt)", "FC07", { uncertain: "PDF: „???“ (grau), Team unbekannt" }),
  S(3, "FC07_KR", "H2", "17:30", "19:00", "FC07 D1", "FC07"),
  S(3, "FC07_KR", "H1", "18:00", "19:30", "JFV B2", "JFV"),
  S(3, "FC07_KR", "H1", "19:30", "21:30", "Gronau", "GAST", W),
  S(3, "FC07_KR", "H2", "19:30", "21:00", "Soma FC07", "FC07"),
  S(3, "ITALIA_KR", "Q2", "16:00", "18:30", "Fehlheim", "GAST", { ...W, note: "PDF: „Fehlh. / TWE“, „Felh./TWE/E2“, „Felh./E2“" }),
  S(3, "ITALIA_KR", "Q1", "16:00", "17:00", "TSV Torwarttraining E", "TSV", { note: "PDF: „TWE“" }),
  S(3, "ITALIA_KR", "Q1", "17:00", "18:00", "TSV Torwarttraining E", "TSV", { ...SH, note: "PDF: „Felh./TWE/E2“ – teilt sich das Viertel mit E2" }),
  S(3, "ITALIA_KR", "Q1", "17:00", "18:30", "TSV E2", "TSV", { ...SH, note: "PDF: „Felh./TWE/E2“ – 17:00–18:00 gemeinsam mit Torwarttraining E" }),
  S(3, "ITALIA_KR", "H1", "19:00", "21:00", "FC Italia", "ITALIA"),
  S(3, "ITALIA_KR", "H2", "15:30", "16:30", "FSG", "FSG"),
  S(3, "ITALIA_KR", "H2", "16:30", "19:00", "FSG D2", "FSG"),
  S(3, "ITALIA_KR", "H2", "19:00", "21:00", "Fehlheim", "GAST", W),
  S(3, "ITALIA_KR", "H2", "21:00", "21:30", "FSG", "FSG"),
  S(3, "FC07_KSF", "full", "17:30", "19:00", "Gronau F", "GAST", W),
  S(3, "TSV_KSF", "full", "16:30", "18:00", "TSV E1", "TSV"),
  S(3, "TSV_KSF", "full", "18:00", "19:30", "TSV Mä C/D", "TSV"),
  S(3, "TSV_KSF", "full", "19:30", "21:00", "Soma TSV", "TSV"),
  S(3, "FSG_KR", "H1", "15:30", "17:00", "FSG", "FSG"),
  S(3, "FSG_KR", "H1", "17:00", "18:30", "Fehlheim", "GAST", { ...W, ...SH, note: "PDF: „1/3 Pl. Fehlh.“" }),
  S(3, "FSG_KR", "H1", "17:00", "18:30", "FSG", "FSG", { ...SH, note: "PDF: „2/3 Pl. FSG“" }),
  S(3, "FSG_KR", "H1", "18:30", "19:00", "FSG", "FSG"),
  S(3, "FSG_KR", "H1", "19:00", "21:00", "Schwanheim", "GAST", W),
  S(3, "FSG_KR", "H1", "21:00", "21:30", "FSG", "FSG"),

  // ───────────────────────── Donnerstag ─────────────────────────
  S(4, "TSV_KSF", "full", "14:00", "15:30", "Schiller-Schule", "SONST"),
  S(4, "TSV_KR", "H2", "16:30", "18:00", "Fehlheim U10", "GAST", W),
  S(4, "TSV_KR", "H1", "18:00", "19:30", "JFV C1", "JFV"),
  S(4, "TSV_KR", "H2", "18:00", "19:30", "JFV C2", "JFV"),
  S(4, "TSV_KR", "H1", "19:30", "21:00", "Aktive TSV1", "TSV"),
  S(4, "TSV_KR", "H2", "19:30", "21:00", "Aktive TSV2", "TSV"),
  S(4, "FC07_KR", "H1", "15:30", "18:00", "FC07 F1", "FC07"),
  S(4, "FC07_KR", "H2", "15:30", "17:00", "FC07 F2", "FC07"),
  S(4, "FC07_KR", "Q3", "17:00", "18:00", "TSV F4", "TSV", { uncertain: "PDF: „F + TW-BC“ – F-Team nicht genannt, F4 angenommen" }),
  S(4, "FC07_KR", "Q4", "17:00", "18:00", "JFV Torwarttraining B/C", "JFV", { note: "PDF: „F + TW-BC“" }),
  S(4, "FC07_KR", "H1", "18:00", "19:30", "JFV B1", "JFV"),
  S(4, "FC07_KR", "H2", "18:00", "19:30", "JFV B2", "JFV", { note: "PDF: „B2 res“" }),
  S(4, "FC07_KR", "H1", "19:30", "20:00", "B1 / Aktive FC07", "FC07", { note: "PDF: „B1 /akt. 07“ (grau)" }),
  S(4, "FC07_KR", "H1", "20:00", "21:00", "Aktive FC07", "FC07"),
  S(4, "FC07_KR", "H2", "19:30", "21:00", "Aktive FC07", "FC07"),
  S(4, "ITALIA_KR", "Q1", "16:00", "18:00", "JFV Torwarttraining D", "JFV", { note: "PDF: „TW-D“, 17:30–18:00 „D1 / TW-D“" }),
  S(4, "ITALIA_KR", "Q2", "17:30", "18:00", "JFV D1", "JFV", { note: "PDF: „D1 / TW-D“" }),
  S(4, "ITALIA_KR", "H1", "18:00", "19:00", "JFV D1", "JFV"),
  S(4, "ITALIA_KR", "H1", "19:00", "21:00", "Fehlheim", "GAST", W),
  S(4, "ITALIA_KR", "H2", "17:00", "18:30", "TSV F2/3", "TSV"),
  S(4, "ITALIA_KR", "H2", "19:00", "21:00", "FSG Senioren", "FSG"),
  S(4, "FC07_KSF", "full", "15:30", "18:00", "FC07 G1", "FC07"),
  S(4, "FC07_KSF", "full", "18:30", "20:00", "TSV Mä B", "TSV"),
  S(4, "TSV_KSF", "full", "16:00", "17:00", "TSV G2", "TSV"),
  S(4, "TSV_KSF", "full", "17:00", "18:30", "TSV F1", "TSV"),
  S(4, "TSV_KSF", "full", "18:30", "20:00", "TSV Mä C/D", "TSV"),
  S(4, "TSV_KSF", "full", "20:00", "21:00", "AH-Spezial", "TSV"),
  S(4, "FSG_KR", "H1", "16:00", "21:30", "FSG", "FSG"),

  // ───────────────────────── Freitag ─────────────────────────
  S(5, "TSV_KR", "full", "14:00", "15:30", "Goethe-Schule", "SONST", { uncertain: "PDF nennt nur „Goethe bis 15:30“, Beginn angenommen" }),
  S(5, "TSV_KR", "H2", "16:30", "17:30", "JFV C2", "JFV"),
  S(5, "TSV_KR", "H1", "17:30", "19:30", "JFV D2", "JFV", { note: "19:00–19:30 im PDF nicht farbig markiert" }),
  S(5, "TSV_KR", "H2", "17:30", "19:00", "TSV C1", "TSV"),
  S(5, "TSV_KR", "H2", "19:00", "20:30", "JFV A1", "JFV"),
  S(5, "TSV_KR", "H1", "19:30", "21:00", "Aktive TSV1", "TSV"),
  S(5, "TSV_KR", "H2", "20:30", "21:00", "Aktive TSV2", "TSV"),
  S(5, "FC07_KR", "H1", "16:00", "17:30", "JFV D3", "JFV"),
  S(5, "FC07_KR", "H1", "17:30", "19:00", "FC07 D1", "FC07"),
  S(5, "FC07_KR", "H2", "17:30", "19:00", "TSV C2", "TSV"),
  S(5, "FC07_KR", "H1", "19:00", "21:00", "Aktive FC07", "FC07"),
  S(5, "ITALIA_KR", "H1", "17:00", "19:00", "Fehlheim D", "GAST", W),
  S(5, "ITALIA_KR", "H1", "19:00", "21:00", "FC Italia", "ITALIA"),
  S(5, "ITALIA_KR", "H2", "16:00", "18:30", "FSG E1", "FSG"),
  S(5, "ITALIA_KR", "H2", "18:30", "21:30", "FSG", "FSG"),
  S(5, "FC07_KSF", "full", "16:30", "18:00", "Gronau Da", "GAST", W),
  S(5, "TSV_KSF", "full", "16:00", "17:00", "TSV G1", "TSV"),
  S(5, "TSV_KSF", "full", "17:00", "18:30", "TSV F4", "TSV"),
  S(5, "FSG_KR", "H1", "16:00", "17:00", "FSG", "FSG"),
  S(5, "FSG_KR", "H1", "17:00", "18:30", "Schönberg F", "GAST", W),
  S(5, "FSG_KR", "H1", "18:30", "21:30", "FSG", "FSG"),

  // ───────────────────────── Samstag ─────────────────────────
  // Zeitfenster für Heimspiele auf beiden Kunstrasen (alle vier Hälften im PDF gleich belegt)
  S(6, "TSV_KR", "full", "09:00", "12:00", "G+F-Jugend", "TSV", { ...MW, uncertain: "PDF: „Bis 10:00“, Beginn 09:00 angenommen" }),
  S(6, "FC07_KR", "full", "09:00", "12:00", "G+F-Jugend", "TSV", { ...MW, uncertain: "PDF: „Bis 10:00“, Beginn 09:00 angenommen" }),
  S(6, "TSV_KR", "full", "12:00", "14:00", "E-Jugend", "TSV", MW),
  S(6, "FC07_KR", "full", "12:00", "14:00", "E-Jugend", "TSV", MW),
  S(6, "TSV_KR", "full", "14:00", "16:00", "C-Jugend", "JFV", { ...MW, note: "C-Jugend von JFV und TSV" }),
  S(6, "FC07_KR", "full", "14:00", "16:00", "C-Jugend", "JFV", { ...MW, note: "C-Jugend von JFV und TSV" }),
  S(6, "TSV_KR", "full", "16:00", "17:30", "A/B-Jugend", "JFV", MW),
  S(6, "FC07_KR", "full", "16:00", "17:30", "A/B-Jugend", "JFV", MW),
  S(6, "ITALIA_KR", "H1", "09:00", "10:00", "Fehlheim U6", "GAST", { ...W, uncertain: "PDF: „Bis 10:00“, Beginn 09:00 angenommen" }),
  S(6, "ITALIA_KR", "H1", "10:00", "12:00", "Fehlheim U10", "GAST", W),
  S(6, "ITALIA_KR", "H2", "10:00", "11:00", "Fehlheim U8", "GAST", W),
  S(6, "ITALIA_KR", "H2", "13:00", "17:00", "FC Italia", "ITALIA"),
  S(6, "ITALIA_KR", "H1", "13:30", "16:00", "FC Italia", "ITALIA", { uncertain: "PDF-Text in der Zelle: „Bei Heimspielen von FC Italia – meist sonntags“" }),
  S(6, "FC07_KSF", "full", "10:00", "12:00", "FC07 G1", "FC07"),
  S(6, "FSG_KR", "H1", "09:00", "17:30", "FSG", "FSG", { ...MW, uncertain: "PDF: „Bis 10:00“, Beginn 09:00 angenommen" }),

  // ───────────────────────── Sonntag ─────────────────────────
  // Im PDF im Samstagsblock notiert („Sonntag: 10:00-12:00“ / „Sonntag 10:30-12:30“)
  S(7, "FC07_KSF", "full", "10:00", "12:00", "TSV Mä D/E", "TSV"),
  S(7, "TSV_KSF", "full", "10:30", "12:30", "AH-Royal", "TSV"),
];
