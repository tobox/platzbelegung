import { describe, expect, it } from "vitest";
import { conflicts, timesOverlap } from "@/lib/conflicts";

const occ = (o: Partial<Parameters<typeof conflicts>[0]>) => ({
  fieldId: 1, date: "2026-12-01", startTime: "18:00", endTime: "19:30", quarterMask: 15, ...o,
});

describe("Konflikte", () => {
  it("angrenzende Zeiten kollidieren nicht", () => {
    expect(timesOverlap("18:00", "19:30", "19:30", "21:00")).toBe(false);
    expect(conflicts(occ({}), occ({ startTime: "19:30", endTime: "21:00" }))).toBe(false);
  });
  it("überlappende Zeiten auf gleichem Platzteil kollidieren", () => {
    expect(conflicts(occ({}), occ({ startTime: "19:00", endTime: "20:00" }))).toBe(true);
  });
  it("verschiedene Hälften kollidieren nicht", () => {
    expect(conflicts(occ({ quarterMask: 3 }), occ({ quarterMask: 12 }))).toBe(false);
  });
  it("Viertel in belegter Hälfte kollidiert", () => {
    expect(conflicts(occ({ quarterMask: 3 }), occ({ quarterMask: 2 }))).toBe(true);
  });
  it("Spiel (ganzer Platz) kollidiert mit jedem Training", () => {
    expect(conflicts(occ({ quarterMask: 15 }), occ({ quarterMask: 8 }))).toBe(true);
  });
  it("andere Plätze oder Tage kollidieren nicht", () => {
    expect(conflicts(occ({}), occ({ fieldId: 2 }))).toBe(false);
    expect(conflicts(occ({}), occ({ date: "2026-12-02" }))).toBe(false);
  });
});
