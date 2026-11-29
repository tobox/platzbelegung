import { addDays } from "./time";

/**
 * Schulferien Hessen (erster und letzter Ferientag).
 * Quelle: https://kultus.hessen.de/schulsystem/ferien/ferientermine (abgerufen 29.11.2026).
 * Bewegliche Ferientage legen die Schulämter fest – nicht enthalten.
 */
export const SCHOOL_HOLIDAYS_HE: { name: string; from: string; to: string }[] = [
  { name: "Osterferien", from: "2026-03-30", to: "2026-04-10" },
  { name: "Sommerferien", from: "2026-06-29", to: "2026-08-07" },
  { name: "Herbstferien", from: "2026-10-05", to: "2026-10-17" },
  { name: "Weihnachtsferien", from: "2026-12-23", to: "2027-01-12" },
  { name: "Osterferien", from: "2027-03-22", to: "2027-04-02" },
  { name: "Sommerferien", from: "2027-06-28", to: "2027-08-06" },
  { name: "Herbstferien", from: "2027-10-04", to: "2027-10-16" },
  { name: "Weihnachtsferien", from: "2027-12-23", to: "2028-01-11" },
  { name: "Osterferien", from: "2028-04-03", to: "2028-04-14" },
  { name: "Sommerferien", from: "2028-07-03", to: "2028-08-11" },
  { name: "Herbstferien", from: "2028-10-09", to: "2028-10-20" },
  { name: "Weihnachtsferien", from: "2028-12-27", to: "2029-01-12" },
  { name: "Osterferien", from: "2029-03-29", to: "2029-04-13" },
  { name: "Sommerferien", from: "2029-07-16", to: "2029-08-24" },
  { name: "Herbstferien", from: "2029-10-15", to: "2029-10-26" },
  { name: "Weihnachtsferien", from: "2029-12-24", to: "2030-01-11" },
  { name: "Osterferien", from: "2030-04-08", to: "2030-04-22" },
  { name: "Sommerferien", from: "2030-07-22", to: "2030-08-30" },
];

export function schoolHoliday(date: string) {
  return SCHOOL_HOLIDAYS_HE.find((h) => h.from <= date && date <= h.to) ?? null;
}

/** Ostersonntag (Gauß/Meeus) als YYYY-MM-DD */
export function easterSunday(year: number): string {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Gesetzliche Feiertage in Hessen */
export function publicHolidaysHE(year: number): Map<string, string> {
  const e = easterSunday(year);
  return new Map([
    [`${year}-01-01`, "Neujahr"],
    [addDays(e, -2), "Karfreitag"],
    [e, "Ostersonntag"],
    [addDays(e, 1), "Ostermontag"],
    [`${year}-05-01`, "Tag der Arbeit"],
    [addDays(e, 39), "Christi Himmelfahrt"],
    [addDays(e, 49), "Pfingstsonntag"],
    [addDays(e, 50), "Pfingstmontag"],
    [addDays(e, 60), "Fronleichnam"],
    [`${year}-10-03`, "Tag der Deutschen Einheit"],
    [`${year}-12-25`, "1. Weihnachtsfeiertag"],
    [`${year}-12-26`, "2. Weihnachtsfeiertag"],
  ]);
}

export function publicHoliday(date: string): string | null {
  return publicHolidaysHE(Number(date.slice(0, 4))).get(date) ?? null;
}

/**
 * Öffnungszeiten je Sportstätte (Schild „Öffnungszeiten Stadion“, Magistrat der Stadt Bensheim).
 * Gilt für alle Plätze der Sportstätte.
 */
export const OPENING_HOURS: Record<
  string,
  { label: string; labelAllDay: string; weekday: [string, string]; weekend: [string, string]; holiday: [string, string]; closedDays: string[] }
> = {
  Weiherhaus: {
    label: "Weiherhausstadion geschlossen",
    labelAllDay: "Weiherhaus ganztägig geschlossen",
    weekday: ["07:30", "21:00"],
    weekend: ["08:00", "20:00"],
    holiday: ["09:00", "18:00"],
    /** ganztägig geschlossen (MM-TT): 24.–26.12., 31.12., 01.01. */
    closedDays: ["12-24", "12-25", "12-26", "12-31", "01-01"],
  },
};

/** Öffnungszeit einer Sportstätte an einem Tag, oder null wenn keine Regel hinterlegt ist. */
export function openingHours(venueName: string, date: string) {
  const r = OPENING_HOURS[venueName];
  if (!r) return null;
  if (r.closedDays.includes(date.slice(5))) return { open: "00:00", close: "00:00", closedAllDay: true, label: r.labelAllDay };
  const wd = new Date(`${date}T12:00:00Z`).getUTCDay(); // 0 = So
  const [open, close] = publicHoliday(date) ? r.holiday : wd === 0 || wd === 6 ? r.weekend : r.weekday;
  return { open, close, closedAllDay: false, label: r.label };
}
