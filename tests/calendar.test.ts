import { describe, expect, it } from "vitest";
import { easterSunday, openingHours, publicHoliday, schoolHoliday } from "../src/lib/calendar";

describe("Kalender Hessen", () => {
  it("berechnet Ostern und bewegliche Feiertage", () => {
    expect(easterSunday(2026)).toBe("2026-04-05");
    expect(easterSunday(2027)).toBe("2027-03-28");
    expect(publicHoliday("2027-03-26")).toBe("Karfreitag");
    expect(publicHoliday("2027-05-27")).toBe("Fronleichnam");
    expect(publicHoliday("2026-10-03")).toBe("Tag der Deutschen Einheit");
    expect(publicHoliday("2026-11-01")).toBeNull(); // Allerheiligen gilt in Hessen nicht
  });
  it("kennt die Schulferien", () => {
    expect(schoolHoliday("2026-12-23")?.name).toBe("Weihnachtsferien");
    expect(schoolHoliday("2027-01-12")?.name).toBe("Weihnachtsferien");
    expect(schoolHoliday("2027-01-13")).toBeNull();
  });
  it("Öffnungszeiten Weiherhaus", () => {
    expect(openingHours("Weiherhaus", "2026-12-01")).toMatchObject({ open: "07:30", close: "21:00" }); // Di
    expect(openingHours("Weiherhaus", "2026-12-05")).toMatchObject({ open: "08:00", close: "20:00" }); // Sa
    expect(openingHours("Weiherhaus", "2026-10-03")).toMatchObject({ open: "09:00", close: "18:00" }); // Feiertag
    for (const d of ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01"])
      expect(openingHours("Weiherhaus", d)?.closedAllDay).toBe(true);
    expect(openingHours("Weiherhaus", "2026-12-27")?.closedAllDay).toBe(false);
    expect(openingHours("Berliner Ring", "2026-12-01")).toBeNull();
  });
});
