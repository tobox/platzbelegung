import { describe, expect, it } from "vitest";
import { buildRwiBlocks, rwiTeamLabel, type RwiSlot } from "@/lib/rwiExport";

const slot = (teamName: string, clubShort: string, weekday: number, startTime: string, endTime: string, fieldName = "Kunstrasen TSV (KR2)", extra: Partial<RwiSlot> = {}): RwiSlot => ({
  teamName, clubShort, clubName: clubShort === "JFV" ? "JFV Bensheim/Auerbach" : "TSV Auerbach", weekday, startTime, endTime, fieldName, validFrom: null, validTo: null, ...extra,
});

describe("RWI-Export", () => {
  it("benennt Teams wie in der RWI-Liste", () => {
    expect(rwiTeamLabel("JFV C1", "JFV", "JFV Bensheim/Auerbach").label).toBe("U-15 C-1 Junioren JFV Bensheim/Auerbach");
    expect(rwiTeamLabel("TSV F2/3", "TSV", "TSV Auerbach").label).toBe("U-9 F-2 und F-3 Junioren TSV Auerbach");
    expect(rwiTeamLabel("TSV Mä C/D", "TSV", "TSV Auerbach").label).toBe("C & D Juniorinnen");
    expect(rwiTeamLabel("TSV Mä B", "TSV", "TSV Auerbach").label).toBe("B-Juniorinnen");
    expect(rwiTeamLabel("Aktive TSV1", "TSV", "TSV Auerbach").label).toBe("1. Herren");
    expect(rwiTeamLabel("Soma TSV", "TSV", "TSV Auerbach").label).toBe("SOMA „Alte Herren“");
  });

  it("fasst gleiche Teams, anschließende Zeiten und Saisonzeiten passend zusammen", () => {
    const blocks = buildRwiBlocks([
      slot("JFV C1", "JFV", 4, "18:00", "19:00"),
      slot("JFV C1", "JFV", 4, "17:30", "18:00"),
      slot("Aktive TSV2", "TSV", 2, "19:30", "21:00"),
      slot("Aktive TSV1", "TSV", 2, "19:30", "21:00"),
      slot("TSV G1", "TSV", 6, "08:00", "11:00", "Halle B", { validFrom: "2026-11-01", validTo: "2027-03-31" }),
    ]);
    expect(blocks.map((b) => b.label)).toEqual(["1. Herren und 2. Herren", "U-15 C-1 Junioren JFV Bensheim/Auerbach", "U-7 G-1 Junioren TSV Auerbach - nur 1.11. bis 31.3."]);
    expect(blocks[1].rows).toEqual([{ day: "Donnerstag", time: "17:30 – 19:00", field: "Kunstrasen TSV" }]);
  });
});
