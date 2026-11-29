import "server-only";
import { db } from "@/db";
import { freeSlotRecipientsWith, sendPushWith, teamRecipientsWith, type PushPayload } from "./pushCore";

export { pushEnabled, vapidPublicKey, type PushPayload } from "./pushCore";

export const sendPush = (userIds: number[], payload: PushPayload) => sendPushWith(db, userIds, payload);
export const teamRecipients = (teamId: number, exceptUserId: number) => teamRecipientsWith(db, teamId, exceptUserId);
export const freeSlotRecipients = (exceptUserIds: number[]) => freeSlotRecipientsWith(db, exceptUserIds);

/** Im Hintergrund senden, ohne die Antwort an den Nutzer zu verzögern. */
export function notify(userIds: number[], payload: PushPayload) {
  if (!userIds.length) return;
  void sendPush(userIds, payload).catch((e) => console.error("Push:", e));
}
