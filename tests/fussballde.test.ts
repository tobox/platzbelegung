import fs from "node:fs";
import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { describe, expect, it } from "vitest";
import { createDb } from "@/db";
import { seedBaseData } from "@/db/seed";
import { fields, matches, venueMappings } from "@/db/schema";
import { normalizeVenue } from "@/lib/fussballde/normalize";
import { parseClubMatchplanResponse, type ParsedMatch } from "@/lib/fussballde/parse";
import { syncMatches } from "@/lib/fussballde/sync";
import { eq } from "drizzle-orm";

const fixture = (name: string) =>
  fs.readFileSync(path.join(__dirname, "fixtures/fussballde", `${name}.json`), "utf8");

describe("fussball.de Parser", () => {
  it("liest Spiele aus dem Vereinsspielplan", () => {
    const r = parseClubMatchplanResponse(fixture("jfv"));
    expect(r.preliminary).toBe(true);
    expect(r.matches.length).toBeGreaterThan(10);
    const m = r.matches.find((x) => x.matchNumber === "ME 349830092")!;
    expect(m).toMatchObject({
      date: "2026-11-28",
      kickoffTime: "13:00",
      ageGroup: "C-Junioren",
      competition: "Hessenliga",
      homeTeamName: "Germ. Weilbach 1",
      awayTeamName: "JFV Bensheim/Auerbach 1",
      awayClubId: "01HALJP6DG000000VV0AG80NVUC71QUU",
      venueText: "Kunstrasenplatz, KR Flörsheim-Weilbach, Frankfurter Str. 72, 65439 Flörsheim am Main",
    });
  });

  it("überspringt spielfrei und führt verlegte Spiele zusammen", () => {
    const r = parseClubMatchplanResponse(fixture("tsv"));
    expect(r.matches.some((m) => /spielfrei/i.test(m.awayTeamName + m.homeTeamName))).toBe(false);
    const moved = r.matches.filter((m) => m.matchNumber === "ME 340994032");
    expect(moved).toHaveLength(1);
    expect(moved[0]).toMatchObject({ date: "2026-12-09", kickoffTime: "18:30" });
    expect(moved[0].venueText).toContain("Lampertheim");
    expect(moved[0].note).toContain("verlegt");
  });

  it("erkennt abgesetzte Spiele", () => {
    const r = parseClubMatchplanResponse(fixture("fsg"));
    expect(r.matches.find((m) => m.matchNumber === "ME 340548073")?.cancelled).toBe(true);
  });

  it("lehnt kaputte Antworten ab", () => {
    expect(() => parseClubMatchplanResponse('{"success":false}')).toThrow();
  });
});

describe("Spielort-Normalisierung", () => {
  it("ignoriert das Platzart-Präfix", () => {
    expect(normalizeVenue("Kunstrasenplatz, KR Bensheim (Italia), Berliner Ring 116, 64625 Bensheim")).toBe(
      normalizeVenue("KR Bensheim (Italia), Berliner Ring 116, 64625 Bensheim"),
    );
  });
  it("unterscheidet KR1 und KR2", () => {
    expect(normalizeVenue("Kunstrasenplatz, KR1 Bensheim (Weiherhaus), Dammstr. 123, 64625 Bensheim")).not.toBe(
      normalizeVenue("Kunstrasenplatz, KR2 Bensheim (Weiherhaus), Saarstr. 56, 64625 Bensheim"),
    );
  });
});

describe("Import (Sync)", () => {
  function setup() {
    const db = createDb(":memory:");
    migrate(db, { migrationsFolder: path.join(__dirname, "../drizzle") });
    seedBaseData(db);
    return db;
  }
  const byClub: Record<string, string> = {
    "01HALJP6DG000000VV0AG80NVUC71QUU": "jfv",
    "00ES8GNA0G000001VV0AG08LVUPGND5I": "tsv",
    "00ES8GNA0G000003VV0AG08LVUPGND5I": "fc07",
    "00ES8GNA0G000004VV0AG08LVUPGND5I": "fsg",
    "00ES8GNA0G000005VV0AG08LVUPGND5I": "italia",
  };
  const fixtureFetcher = async (clubId: string) => parseClubMatchplanResponse(fixture(byClub[clubId])).matches;

  it("speichert Spiele einmalig und ordnet Plätze über den Spielort zu", async () => {
    const db = setup();
    const r = await syncMatches(db, { from: "2026-11-28", weeks: 4, fetcher: fixtureFetcher });
    expect(r.ok).toBe(true);
    // TSV 1 – JFV 2 steht in beiden Spielplänen, wird aber nur einmal gespeichert
    const derby = db.select().from(matches).where(eq(matches.matchNumber, "ME 341517033")).all();
    expect(derby).toHaveLength(1);
    const kr2 = db.select().from(fields).where(eq(fields.name, "Kunstrasen TSV (KR2)")).get()!;
    expect(derby[0].fieldId).toBe(kr2.id);
    expect(derby[0].homeClubId).not.toBeNull();
    expect(derby[0].awayClubId).not.toBeNull();
    // Italia-Platz trotz abweichendem Präfix zugeordnet
    const italia = db.select().from(matches).where(eq(matches.matchNumber, "ME 340110077")).get()!;
    expect(italia.fieldId).not.toBeNull();
    // Unbekannte Spielorte landen unzugeordnet in der Liste
    const unmapped = db.select().from(venueMappings).all().filter((v) => !v.fieldId);
    expect(unmapped.length).toBeGreaterThan(5);
  });

  it("ist idempotent und setzt verschwundene Spiele ab", async () => {
    const db = setup();
    await syncMatches(db, { from: "2026-11-28", weeks: 4, fetcher: fixtureFetcher });
    const again = await syncMatches(db, { from: "2026-11-28", weeks: 4, fetcher: fixtureFetcher });
    expect(again.created).toBe(0);
    expect(again.updated).toBe(0);

    const withoutDerby = async (clubId: string): Promise<ParsedMatch[]> =>
      (await fixtureFetcher(clubId)).filter((m) => m.matchNumber !== "ME 341517033");
    const third = await syncMatches(db, { from: "2026-11-28", weeks: 4, fetcher: withoutDerby });
    expect(third.cancelled).toBe(1);
    expect(db.select().from(matches).where(eq(matches.matchNumber, "ME 341517033")).get()?.status).toBe("abgesetzt");
  });

  it("überschreibt manuell korrigierte Spiele nicht", async () => {
    const db = setup();
    await syncMatches(db, { from: "2026-11-28", weeks: 4, fetcher: fixtureFetcher });
    db.update(matches).set({ kickoffTime: "11:11", manualOverride: true }).where(eq(matches.matchNumber, "ME 341517033")).run();
    await syncMatches(db, { from: "2026-11-28", weeks: 4, fetcher: fixtureFetcher });
    expect(db.select().from(matches).where(eq(matches.matchNumber, "ME 341517033")).get()?.kickoffTime).toBe("11:11");
  });

  it("protokolliert Fehler einzelner Vereine", async () => {
    const db = setup();
    const r = await syncMatches(db, {
      from: "2026-11-28",
      weeks: 4,
      fetcher: async (id) => {
        if (byClub[id] === "fsg") throw new Error("HTTP 500");
        return fixtureFetcher(id);
      },
    });
    expect(r.ok).toBe(false);
    expect(r.messages.join()).toContain("FSG: Fehler");
  });
});

import { defaultDuration as dur } from "../src/lib/fussballde/normalize";
describe("Belegungsdauer von Spielen (inkl. 30 Min. vor Anpfiff)", () => {
  it("rechnet nach Altersklasse, Spielfest und Pokal", () => {
    expect(dur("F-Junioren", "ME 1", "Kinderfußball")).toBe(120);
    expect(dur("E-Junioren", "ME 1", "Kinderfußball")).toBe(120);
    expect(dur("E-Junioren", "FS 1", "Kreisfreundschaftsspiele")).toBe(30 + 50 + 20);
    expect(dur("D-Junioren", "ME 1", "Gruppenliga")).toBe(110);
    expect(dur("C-Juniorinnen", "ME 1", "A-Liga (Region)")).toBe(120);
    expect(dur("B-Junioren", "ME 1", "Kreisliga A")).toBe(130);
    expect(dur("A-Junioren", "PO 1", "Kreispokal")).toBe(30 + 90 + 20 + 15);
    expect(dur("Herren", "ME 1", "Kreisoberliga")).toBe(145);
  });
});
