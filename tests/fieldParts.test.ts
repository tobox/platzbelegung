import { describe, expect, it } from "vitest";
import { allowedParts, isMaskAllowed, maskColumns } from "@/lib/fieldParts";

describe("Platzteile", () => {
  it("ganzer Platz ist immer erlaubt", () => {
    for (const d of [1, 2, 4]) expect(isMaskAllowed(15, d)).toBe(true);
  });
  it("Kleinspielfeld (division 1) erlaubt keine Teilung", () => {
    expect(isMaskAllowed(3, 1)).toBe(false);
    expect(allowedParts(1).map((p) => p.mask)).toEqual([15]);
  });
  it("Stadion (division 2) erlaubt nur Hälften", () => {
    expect(isMaskAllowed(3, 2)).toBe(true);
    expect(isMaskAllowed(12, 2)).toBe(true);
    expect(isMaskAllowed(1, 2)).toBe(false);
    expect(isMaskAllowed(6, 2)).toBe(false);
  });
  it("Kunstrasen (division 4) erlaubt zusammenhängende Viertel", () => {
    expect(isMaskAllowed(1, 4)).toBe(true);
    expect(isMaskAllowed(6, 4)).toBe(true);
    expect(isMaskAllowed(5, 4)).toBe(false); // A + C nicht zusammenhängend
    expect(isMaskAllowed(9, 4)).toBe(false);
  });
  it("berechnet Spalten für die Ansicht", () => {
    expect(maskColumns(15, 4)).toEqual([0, 4]);
    expect(maskColumns(12, 4)).toEqual([2, 4]);
    expect(maskColumns(12, 2)).toEqual([1, 2]);
    expect(maskColumns(4, 4)).toEqual([2, 3]);
    expect(maskColumns(15, 1)).toEqual([0, 1]);
  });
});
