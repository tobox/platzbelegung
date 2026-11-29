import path from "node:path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDb } from "@/db";
import { pushSubscriptions, teams, teamTrainers, users, clubs } from "@/db/schema";

vi.mock("server-only", () => ({}));
const { testDb, sent } = vi.hoisted(() => ({ testDb: { current: null as unknown }, sent: [] as string[] }));
vi.mock("@/db", async (orig) => {
  const mod = await orig<typeof import("@/db")>();
  const d = mod.createDb(":memory:");
  testDb.current = d;
  return { ...mod, db: d };
});

vi.mock("web-push", () => ({
  default: {
    setVapidDetails: () => {},
    sendNotification: async (sub: { endpoint: string }) => {
      if (sub.endpoint.includes("gone")) throw Object.assign(new Error("gone"), { statusCode: 410 });
      sent.push(sub.endpoint);
    },
  },
}));

const { sendPush, teamRecipients, freeSlotRecipients } = await import("@/lib/push");
const db = testDb.current as ReturnType<typeof createDb>;
migrate(db, { migrationsFolder: path.join(__dirname, "../drizzle") });

describe("Push-Benachrichtigungen", () => {
  beforeEach(() => {
    process.env.VAPID_PUBLIC_KEY = "pub";
    process.env.VAPID_PRIVATE_KEY = "priv";
    sent.length = 0;
    for (const t of [pushSubscriptions, teamTrainers, teams, users, clubs]) db.delete(t).run();
  });

  it("findet Empfänger nach Team und Einstellung und entfernt abgelaufene Geräte", async () => {
    const club = db.insert(clubs).values({ name: "TSV", shortName: "TSV", color: "#c00" }).returning().get();
    const team = db.insert(teams).values({ clubId: club.id, name: "TSV E1" }).returning().get();
    const mk = (name: string, o: Partial<typeof users.$inferInsert> = {}) =>
      db.insert(users).values({ name, email: `${name}@x.de`, passwordHash: "x", ...o }).returning().get();
    const a = mk("a"), b = mk("b"), c = mk("c", { pushOwnTeam: false }), d = mk("d", { pushFreeSlots: true });
    for (const u of [a, b, c]) db.insert(teamTrainers).values({ teamId: team.id, userId: u.id }).run();

    expect(teamRecipients(team.id, a.id).sort()).toEqual([b.id]); // a löst aus, c hat abgeschaltet
    expect(freeSlotRecipients([a.id])).toEqual([d.id]);

    db.insert(pushSubscriptions).values([
      { userId: b.id, endpoint: "https://push.example/b", p256dh: "k", auth: "a" },
      { userId: b.id, endpoint: "https://push.example/gone", p256dh: "k", auth: "a" },
    ]).run();
    expect(await sendPush([b.id], { title: "T", body: "B" })).toBe(1);
    expect(sent).toEqual(["https://push.example/b"]);
    expect(db.select().from(pushSubscriptions).all().map((s) => s.endpoint)).toEqual(["https://push.example/b"]);
  });

  it("sendet nichts ohne Schlüssel", async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    expect(await sendPush([1], { title: "T", body: "B" })).toBe(0);
  });
});
