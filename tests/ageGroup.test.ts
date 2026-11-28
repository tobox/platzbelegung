import { describe, expect, it } from "vitest";
import { ageGroupLabel } from "@/lib/ageGroup";

describe("Altersklasse", () => {
  it("übersetzt die fussball.de-Angaben", () => {
    expect(ageGroupLabel("D-Junioren")).toBe("D-Jugend");
    expect(ageGroupLabel("G-Junioren")).toBe("G-Jugend");
    expect(ageGroupLabel("B-Juniorinnen")).toBe("B-Juniorinnen");
    expect(ageGroupLabel("F-Juniorinnen")).toBe("F-Juniorinnen");
    expect(ageGroupLabel("Herren")).toBe("Senioren");
    expect(ageGroupLabel("Frauen")).toBe("Seniorinnen (Frauen)");
    expect(ageGroupLabel("Alte Herren")).toBe("Senioren (Alte Herren)");
    expect(ageGroupLabel(null)).toBeNull();
  });
});
