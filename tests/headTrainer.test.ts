import { describe, expect, it } from "vitest";
import { effectiveHeadId, headMissing, sortTrainers } from "@/lib/headTrainer";

describe("Haupttrainer", () => {
  it("einziger Trainer ist automatisch Haupttrainer", () => {
    expect(effectiveHeadId(null, [7])).toBe(7);
    expect(headMissing(null, [7])).toBe(false);
  });
  it("eingetragener Haupttrainer zählt nur, solange er zugeordnet ist", () => {
    expect(effectiveHeadId(3, [1, 3])).toBe(3);
    expect(effectiveHeadId(9, [1, 3])).toBeNull();
    expect(headMissing(9, [1, 3])).toBe(true);
    expect(effectiveHeadId(9, [1])).toBe(1);
  });
  it("Haupttrainer zuerst, sonst alphabetisch", () => {
    const list = [{ id: 1, name: "Zoe" }, { id: 2, name: "Anna" }, { id: 3, name: "Ömer" }];
    expect(sortTrainers(list, 1).map((t) => t.name)).toEqual(["Zoe", "Anna", "Ömer"]);
    expect(sortTrainers(list, null).map((t) => t.name)).toEqual(["Anna", "Ömer", "Zoe"]);
  });
});
