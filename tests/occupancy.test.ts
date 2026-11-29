import { describe, expect, it } from "vitest";
import { activeConflicts, computeOccupancy, type OccupancyInput } from "@/lib/occupancy";

function input(o: Partial<OccupancyInput> = {}): OccupancyInput {
  return {
    seasons: [{ id: 1, startDate: "2026-07-01", endDate: "2026-12-20" }],
    slots: [
      // Dienstag 18:00–19:30, halber Platz links
      { id: 10, seasonId: 1, teamId: 100, fieldId: 1, quarterMask: 3, weekday: 2, startTime: "18:00", endTime: "19:30" },
    ],
    cancellations: [],
    closures: [],
    bookings: [],
    matches: [],
    teams: new Map([
      [100, { name: "TSV D1", clubId: 2 }],
      [200, { name: "FC07 E2", clubId: 3 }],
    ]),
    ...o,
  };
}

describe("Belegung", () => {
  it("expandiert den Wochenplan auf konkrete Tage", () => {
    const r = computeOccupancy(input(), "2026-11-30", "2026-12-13");
    expect(r.map((e) => e.date)).toEqual(["2026-12-01", "2026-12-08"]);
    expect(r[0]).toMatchObject({ kind: "training", title: "TSV D1", clubId: 2, cancelled: false });
  });

  it("respektiert Saisongrenzen", () => {
    const r = computeOccupancy(input(), "2026-12-14", "2026-12-31");
    expect(r.map((e) => e.date)).toEqual(["2026-12-15"]);
  });

  it("Absage markiert Training als frei", () => {
    const r = computeOccupancy(
      input({ cancellations: [{ id: 1, slotId: 10, date: "2026-12-01", reason: "Ferien" }] }),
      "2026-12-01",
      "2026-12-01",
    );
    expect(r[0]).toMatchObject({ cancelled: true, cancelReason: "Ferien", takenOver: false });
    expect(activeConflicts(r, { fieldId: 1, date: "2026-12-01", startTime: "18:00", endTime: "19:30", quarterMask: 3 })).toHaveLength(0);
  });

  it("Sperrzeit entfernt Trainings (für alle oder einzelne Plätze)", () => {
    const all = computeOccupancy(input({ closures: [{ startDate: "2026-12-01", endDate: "2026-12-01", fieldId: null, reason: "Frost" }] }), "2026-12-01", "2026-12-08");
    expect(all.map((e) => e.date)).toEqual(["2026-12-08"]);
    const other = computeOccupancy(input({ closures: [{ startDate: "2026-12-01", endDate: "2026-12-01", fieldId: 2, reason: "Frost" }] }), "2026-12-01", "2026-12-01");
    expect(other).toHaveLength(1);
  });

  it("Übernahme eines freien Slots wird erkannt", () => {
    const r = computeOccupancy(
      input({
        cancellations: [{ id: 1, slotId: 10, date: "2026-12-01", reason: null }],
        bookings: [{ id: 5, date: "2026-12-01", startTime: "18:00", endTime: "19:30", fieldId: 1, quarterMask: 1, teamId: 200, note: null }],
      }),
      "2026-12-01",
      "2026-12-01",
    );
    expect(r.find((e) => e.kind === "training")?.takenOver).toBe(true);
    expect(r.find((e) => e.kind === "booking")).toMatchObject({ title: "FC07 E2", clubId: 3 });
  });

  it("Spiele belegen nur zugeordnete Plätze und nicht wenn abgesetzt", () => {
    const base = { durationMin: 120, quarterMask: 15, homeTeamName: "A", awayTeamName: "B", competition: null, teamId: null, homeClubId: 1, awayClubId: null };
    const r = computeOccupancy(
      input({
        matches: [
          { id: 1, date: "2026-12-01", kickoffTime: "18:30", fieldId: 1, status: "geplant", ...base },
          { id: 2, date: "2026-12-01", kickoffTime: "18:30", fieldId: null, status: "geplant", ...base },
          { id: 3, date: "2026-12-01", kickoffTime: "18:30", fieldId: 1, status: "abgesetzt", ...base },
        ],
      }),
      "2026-12-01",
      "2026-12-01",
    );
    const m = r.filter((e) => e.kind === "match");
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ startTime: "18:00", kickoffTime: "18:30", endTime: "20:00", clubId: 1 });
    // Training kollidiert mit dem Spiel
    expect(activeConflicts(r, r.find((e) => e.kind === "training")!, r.find((e) => e.kind === "training")!.key)).toHaveLength(1);
  });
});

describe("Gültigkeit einzelner Slots", () => {
  it("Winterzeit-Slots gelten nur im Zeitraum", () => {
    const r = computeOccupancy(
      input({
        slots: [
          { id: 11, seasonId: 1, teamId: 100, fieldId: 1, quarterMask: 3, weekday: 2, startTime: "18:00", endTime: "19:30", validFrom: "2026-11-01", validTo: "2026-11-30" },
        ],
      }),
      "2026-10-26",
      "2026-12-06",
    );
    expect(r.map((e) => e.date)).toEqual(["2026-11-03", "2026-11-10", "2026-11-17", "2026-11-24"]);
  });
});

describe("Freigabe bei geteilten Plätzen", () => {
  it("ein mitnutzendes Training gilt nicht als Übernahme", () => {
    const r = computeOccupancy(
      input({
        slots: [
          { id: 10, seasonId: 1, teamId: 100, fieldId: 1, quarterMask: 1, weekday: 2, startTime: "17:00", endTime: "18:30" },
          { id: 12, seasonId: 1, teamId: 200, fieldId: 1, quarterMask: 1, weekday: 2, startTime: "17:00", endTime: "18:00" },
        ],
        cancellations: [{ id: 1, slotId: 10, date: "2026-12-01", reason: null }],
      }),
      "2026-12-01",
      "2026-12-01",
    );
    expect(r.find((e) => e.slotId === 10)?.takenOver).toBe(false);
  });
});

import { fdTeamKey, teamKey, teamPlays } from "../src/lib/teamMatching";
describe("Auswärtsspiele bei Trainings", () => {
  it("ordnet Teams automatisch zu", () => {
    expect(teamKey("TSV F2/3")).toEqual({ letter: "F", numbers: [2, 3] });
    expect(teamKey("TSV Mä B")).toBeNull();
    expect(fdTeamKey("TSV Auerbach 2 ( 9 )", "C-Junioren")).toEqual({ letter: "C", number: 2 });
    expect(fdTeamKey("FSG Bensheim", "D-Junioren")).toEqual({ letter: "D", number: 1 });
    expect(fdTeamKey("TSV Auerbach", "Herren")).toBeNull();
    const side = { clubId: 2, teamName: "TSV Auerbach 3", fdTeamId: "X" };
    expect(teamPlays({ clubId: 2, name: "TSV F2/3" }, side, "F-Junioren")).toBe(true);
    expect(teamPlays({ clubId: 2, name: "TSV F4" }, side, "F-Junioren")).toBe(false);
    expect(teamPlays({ clubId: 1, name: "JFV F3" }, side, "F-Junioren")).toBe(false);
    expect(teamPlays({ clubId: 2, name: "egal", fussballDeTeamId: "X" }, side, null)).toBe(true);
  });
});

describe("Heimspiel während der Trainingszeit", () => {
  it("blendet das Training des spielenden Teams aus", () => {
    const r = computeOccupancy(
      input({
        matches: [
          { id: 9, date: "2026-12-01", kickoffTime: "18:30", durationMin: 120, fieldId: 2, quarterMask: 15, status: "geplant",
            homeTeamName: "TSV Auerbach 1", awayTeamName: "Gast 1", ageGroup: "D-Junioren", competition: null, teamId: null, homeClubId: 2, awayClubId: null },
        ],
      }),
      "2026-12-01",
      "2026-12-01",
    );
    expect(r.filter((e) => e.kind === "training")).toHaveLength(0);
    expect(r.filter((e) => e.kind === "match")).toHaveLength(1);
  });
});
