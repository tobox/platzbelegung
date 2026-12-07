import { describe, expect, it } from "vitest";
import { canManageHalls, canManageTeam } from "@/lib/permissions";

describe("Berechtigungen", () => {
  it("Trainer darf nur eigene Teams verwalten", () => {
    const fc07Trainer = { role: "TRAINER" as const, teamIds: [7] };
    expect(canManageTeam(fc07Trainer, 7)).toBe(true);
    expect(canManageTeam(fc07Trainer, 2)).toBe(false); // TSV-Team
  });
  it("Admin darf alles, Gast nichts", () => {
    expect(canManageTeam({ role: "ADMIN", teamIds: [] }, 2)).toBe(true);
    expect(canManageTeam(null, 2)).toBe(false);
  });
  it("Hallenadmin darf Hallenbelegungen aller Teams ändern, aber keine Plätze", () => {
    const hallenadmin = { role: "TRAINER" as const, teamIds: [7], canManageHalls: true };
    expect(canManageTeam(hallenadmin, 2, { hall: true })).toBe(true);
    expect(canManageTeam(hallenadmin, 2, { hall: false })).toBe(false);
    expect(canManageTeam(hallenadmin, 2)).toBe(false);
    expect(canManageTeam({ role: "TRAINER", teamIds: [7] }, 2, { hall: true })).toBe(false);
    expect(canManageHalls(hallenadmin)).toBe(true);
    expect(canManageHalls({ role: "ADMIN" })).toBe(true);
    expect(canManageHalls({ role: "TRAINER" })).toBe(false);
    expect(canManageHalls(null)).toBe(false);
  });
});
