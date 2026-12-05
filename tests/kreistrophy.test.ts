import { describe, expect, it } from "vitest";
import { allTeams, ktTeamName, moves, SPIELTAGE } from "@/lib/kreistrophy";

describe("Kreistrophy-Daten", () => {
  it("jeder Spieltag hat dieselben 48 Teams in 8 Gruppen zu je 6", () => {
    const all = allTeams().sort();
    expect(all).toHaveLength(48);
    for (const st of SPIELTAGE) {
      expect(st.groups).toHaveLength(8);
      for (const g of st.groups) expect(g.teams).toHaveLength(6);
      expect(st.groups.flatMap((g) => g.teams).sort()).toEqual(all);
    }
  });

  // Ausnahme in den echten Daten: Olymp. Lampertheim 1 nach Spieltag 1 von Gruppe 6 in Gruppe 8
  it("kein Team springt mehr als zwei Gruppen", () => {
    for (let i = 0; i + 1 < SPIELTAGE.length; i++) {
      const m = moves(SPIELTAGE[i], SPIELTAGE[i + 1]);
      for (const g of SPIELTAGE[i].groups) {
        const d = g.teams.map((t) => m.get(t)!);
        expect(d.every((x) => Math.abs(x) <= 2), `ST${i + 1} ${g.teams.join(",")}: ${d}`).toBe(true);
      }
    }
  });

  it("ordnet eigene Teams zu", () => {
    expect(ktTeamName("TSV", "TSV E2")).toBe("TSV Auerbach 2");
    expect(ktTeamName("FSG", "FSG E1")).toBe("FSG Bensheim 1");
    expect(ktTeamName("FC07", "FC07 E1")).toBe("FC 07 Bensheim 1");
    expect(ktTeamName("FC07", "FC07 E2")).toBeNull();
    expect(ktTeamName("TSV", "TSV Torwarttraining E")).toBeNull();
  });
});
