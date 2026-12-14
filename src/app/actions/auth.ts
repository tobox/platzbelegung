"use server";

import { asActor } from "@/db/audit";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, destroySession, invalidateUserSessions, requireUser } from "@/lib/auth";
import { back, safeReturnTo } from "@/lib/flash";
import { hashPassword, verifyPassword } from "@/lib/password";
import { validateFzInput } from "@/lib/fuehrungszeugnis";
import { canUseFz } from "@/lib/fuehrungszeugnisAccess";
import { today } from "@/lib/time";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeReturnTo(formData.get("next"), "/trainer");
  const user = db.select().from(users).where(eq(users.email, email)).get();
  // Konstante Laufzeit auch bei unbekannter E-Mail
  const ok = user ? await verifyPassword(user.passwordHash, password) : (await hashPassword(password), false);
  if (!user || !ok) back(`/login?next=${encodeURIComponent(next)}`, "fehler", "E-Mail oder Passwort falsch.");
  await createSession(user.id);
  // Admins landen standardmäßig in der Verwaltung
  const target = user.role === "ADMIN" && next === "/trainer" ? "/admin" : next;
  redirect(user.mustChangePassword ? "/konto?erstanmeldung=1" : target);
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function changePasswordAction(formData: FormData) {
  const user = asActor(await requireUser());
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("password") ?? "");
  const repeat = String(formData.get("repeat") ?? "");
  const row = db.select().from(users).where(eq(users.id, user.id)).get()!;
  if (!(await verifyPassword(row.passwordHash, current))) back("/konto", "fehler", "Das aktuelle Passwort ist falsch.");
  if (next.length < 8) back("/konto", "fehler", "Das neue Passwort muss mindestens 8 Zeichen haben.");
  if (next !== repeat) back("/konto", "fehler", "Die Passwörter stimmen nicht überein.");
  db.update(users)
    .set({ passwordHash: await hashPassword(next), mustChangePassword: false })
    .where(eq(users.id, user.id))
    .run();
  invalidateUserSessions(user.id);
  await createSession(user.id);
  back("/konto", "ok", "Passwort geändert.");
}

export async function updatePhoneAction(formData: FormData) {
  const user = asActor(await requireUser());
  const phone = String(formData.get("phone") ?? "").trim().slice(0, 40) || null;
  if (phone && !/^[\d+\s()/-]{4,}$/.test(phone)) back("/konto", "fehler", "Bitte eine gültige Telefonnummer eingeben.");
  db.update(users).set({ phone, phonePublic: formData.get("phonePublic") === "on" }).where(eq(users.id, user.id)).run();
  back("/konto", "ok", "Telefonnummer gespeichert.");
}

export async function updateFzDataAction(formData: FormData) {
  const user = asActor(await requireUser());
  if (!canUseFz(user)) back("/konto", "fehler", "Nicht verfügbar.");
  const v = (k: string) => String(formData.get(k) ?? "").trim().replace(/\s+/g, " ");
  const input = { birthDate: v("birthDate"), street: v("street"), postalCode: v("postalCode"), city: v("city") };
  const err = validateFzInput(input, today());
  if (err) back("/konto#fuehrungszeugnis", "fehler", err);
  db.update(users)
    .set({ birthDate: input.birthDate || null, street: input.street || null, postalCode: input.postalCode || null, city: input.city || null })
    .where(eq(users.id, user.id))
    .run();
  back("/konto#fuehrungszeugnis", "ok", "Angaben für das Führungszeugnis gespeichert.");
}

export async function updatePushPrefsAction(formData: FormData) {
  const user = asActor(await requireUser());
  db.update(users)
    .set({ pushOwnTeam: formData.get("pushOwnTeam") === "on", pushFreeSlots: formData.get("pushFreeSlots") === "on" })
    .where(eq(users.id, user.id))
    .run();
  back("/konto", "ok", "Benachrichtigungen gespeichert.");
}

export async function sendTestPushAction() {
  const user = asActor(await requireUser());
  const { sendPush } = await import("@/lib/push");
  const n = await sendPush([user.id], { title: "Fußball in Bensheim", body: "Test: Benachrichtigungen funktionieren ✓", url: "/konto", tag: "test" });
  back("/konto", n ? "ok" : "fehler", n ? `Test an ${n} Gerät(e) gesendet.` : "Kein Gerät für Benachrichtigungen angemeldet.");
}
