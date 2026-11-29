import "server-only";
import { and, eq, inArray, ne } from "drizzle-orm";
import webpush from "web-push";
import { db } from "@/db";
import { pushSubscriptions, teamTrainers, users } from "@/db/schema";

export interface PushPayload {
  title: string;
  body: string;
  /** Seite, die beim Antippen geöffnet wird */
  url?: string;
  /** gleiche tags ersetzen sich auf dem Gerät */
  tag?: string;
}

const keys = () => ({
  publicKey: process.env.VAPID_PUBLIC_KEY ?? "",
  privateKey: process.env.VAPID_PRIVATE_KEY ?? "",
  subject: process.env.VAPID_SUBJECT ?? "mailto:admin@example.org",
});

export const pushEnabled = () => Boolean(keys().publicKey && keys().privateKey);
export const vapidPublicKey = () => keys().publicKey;

/** Sendet an alle Geräte der Nutzer; abgelaufene Anmeldungen werden entfernt. Fehler brechen nie die Aktion ab. */
export async function sendPush(userIds: number[], payload: PushPayload): Promise<number> {
  if (!pushEnabled() || userIds.length === 0) return 0;
  const k = keys();
  webpush.setVapidDetails(k.subject, k.publicKey, k.privateKey);
  const subs = db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, [...new Set(userIds)])).all();
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24, timeout: 10_000 },
        );
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id)).run();
        else console.error("Push fehlgeschlagen:", code ?? (e as Error).message);
      }
    }),
  );
  return sent;
}

/** Trainer eines Teams mit aktivierter Team-Benachrichtigung (ohne den Auslöser selbst). */
export function teamRecipients(teamId: number, exceptUserId: number): number[] {
  return db
    .select({ id: users.id })
    .from(teamTrainers)
    .innerJoin(users, eq(users.id, teamTrainers.userId))
    .where(and(eq(teamTrainers.teamId, teamId), eq(users.pushOwnTeam, true), ne(users.id, exceptUserId)))
    .all()
    .map((r) => r.id);
}

/** Nutzer, die über jeden frei gewordenen Platz informiert werden wollen. */
export function freeSlotRecipients(exceptUserIds: number[]): number[] {
  return db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.pushFreeSlots, true))
    .all()
    .map((r) => r.id)
    .filter((id) => !exceptUserIds.includes(id));
}

/** Im Hintergrund senden, ohne die Antwort an den Nutzer zu verzögern. */
export function notify(userIds: number[], payload: PushPayload) {
  if (!userIds.length) return;
  void sendPush(userIds, payload).catch((e) => console.error("Push:", e));
}
