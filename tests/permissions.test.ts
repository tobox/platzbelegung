import { describe, expect, it } from "vitest";
import { canManageTeam } from "@/lib/permissions";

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
});
