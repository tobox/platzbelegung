import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { describe, expect, it, vi } from "vitest";
import { createDb } from "@/db";
import { seedBaseData } from "@/db/seed";
import { clubs, matches, pushSubscriptions, teams, teamTrainers, users } from "@/db/schema";
import { parseClubMatchplanResponse, type ParsedMatch } from "@/lib/fussballde/parse";
import { syncMatches } from "@/lib/fussballde/sync";

const { sent } = vi.hoisted(() => ({ sent: [] as { title: string; body: string }[] }));
vi.mock("web-push", () => ({
  default: {
    setVapidDetails: () => {},
    sendNotification: async (_s: unknown, payload: string) => void sent.push(JSON.parse(payload)),
  },
}));

const fixture = (n: string) => fs.readFileSync(path.join(__dirname, "fixtures/fussballde", `${n}.json`), "utf8");
const byClub: Record<string, string> = {
  "01HALJP6DG000000VV0AG80NVUC71QUU": "jfv",
  "00ES8GNA0G000001VV0AG08LVUPGND5I": "tsv",
  "00ES8GNA0G000003VV0AG08LVUPGND5I": "fc07",
  "00ES8GNA0G000004VV0AG08LVUPGND5I": "fsg",
  "00ES8GNA0G000005VV0AG08LVUPGND5I": "italia",
};
const DERBY = "ME 341517033";
/** Spiele in die Zukunft legen, Derby optional verlegen */
const fetcher = (derbyDate: string) => async (clubId: string): Promise<ParsedMatch[]> =>
  parseClubMatchplanResponse(fixture(byClub[clubId])).matches.map((m) => ({
    ...m,
    date: m.matchNumber === DERBY ? derbyDate : "2099-01-01",
  }));

describe("Push bei Heimspielen", () => {
  it("meldet verlegte Heimspiele an die Trainer des Teams, nicht beim Erstimport", async () => {
    process.env.VAPID_PUBLIC_KEY = "pub";
    process.env.VAPID_PRIVATE_KEY = "priv";
    const db = createDb(":memory:");
    migrate(db, { migrationsFolder: path.join(__dirname, "../drizzle") });
    seedBaseData(db);

    const opts = { from: "2099-01-01", weeks: 1 };
    await syncMatches(db, { ...opts, fetcher: fetcher("2099-01-02") });
    expect(sent).toHaveLength(0); // Erstimport

    const derby = db.select().from(matches).where(eq(matches.matchNumber, DERBY)).get()!;
    const tsv = db.select().from(clubs).where(eq(clubs.shortName, "TSV")).get()!;
    const team = db.insert(teams).values({ clubId: tsv.id, name: "Testteam", fussballDeTeamId: derby.homeFdTeamId }).returning().get();
    const u = db.insert(users).values({ name: "T", email: "t@x.de", passwordHash: "x" }).returning().get();
    db.insert(teamTrainers).values({ teamId: team.id, userId: u.id }).run();
    db.insert(pushSubscriptions).values({ userId: u.id, endpoint: "https://push.example/1", p256dh: "k", auth: "a" }).run();

    await syncMatches(db, { ...opts, fetcher: fetcher("2099-01-02") });
    expect(sent).toHaveLength(0); // nichts geändert

    await syncMatches(db, { ...opts, fetcher: fetcher("2099-01-03") });
    expect(sent).toHaveLength(1);
    expect(sent[0].title).toBe("Testteam: Heimspiel verlegt");
    expect(sent[0].body).toContain("vorher");

    await syncMatches(db, { ...opts, notify: false, fetcher: fetcher("2099-01-04") });
    expect(sent).toHaveLength(1); // Nachladen ohne Benachrichtigung
  });
});
