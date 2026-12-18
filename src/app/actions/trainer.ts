"use server";

import { asActor } from "@/db/audit";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { bookings, fields, slotCancellations, teams, teamTrainers, trainingSlots } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getClosuresBetween, getOccupancy, isHallField } from "@/lib/data";
import { isMaskAllowed, maskLabel } from "@/lib/fieldParts";
import { back, safeReturnTo } from "@/lib/flash";
import { activeConflicts, isClosed } from "@/lib/occupancy";
import { canManageTeam } from "@/lib/permissions";
import { freeSlotRecipients, notify, teamRecipients } from "@/lib/push";
import { formatDate, isValidDate, isValidTime, toMinutes, today } from "@/lib/time";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

const teamName = (id: number) => db.select({ name: teams.name }).from(teams).where(eq(teams.id, id)).get()?.name ?? "Team";
const fieldName = (id: number) => db.select({ name: fields.name }).from(fields).where(eq(fields.id, id)).get()?.name ?? "Platz";
const day = (d: string) => formatDate(d, { weekday: "short", day: "2-digit", month: "2-digit" });

export async function cancelTrainingAction(formData: FormData) {
  const user = asActor(await requireUser());
  const returnTo = safeReturnTo(formData.get("returnTo"), "/trainer");
  const slotId = Number(formData.get("slotId"));
  const date = str(formData, "date");
  const reason = str(formData, "reason").slice(0, 200) || null;

  const slot = db.select().from(trainingSlots).where(eq(trainingSlots.id, slotId)).get();
  if (!slot || !isValidDate(date)) back(returnTo, "fehler", "Training nicht gefunden.");
  if (!canManageTeam(user, slot.teamId, { hall: isHallField(slot.fieldId) })) back(returnTo, "fehler", "Du darfst nur Trainings deiner eigenen Teams absagen.");
  if (date < today()) back(returnTo, "fehler", "Vergangene Trainings können nicht abgesagt werden.");
  const occ = await getOccupancy(date, date);
  if (!occ.some((e) => e.slotId === slotId && e.date === date)) back(returnTo, "fehler", "An diesem Tag findet das Training nicht statt.");

  db.insert(slotCancellations)
    .values({ slotId, date, reason, cancelledBy: user.id })
    .onConflictDoNothing()
    .run();
  revalidatePath("/", "layout");

  const team = teamName(slot.teamId);
  const where = `${fieldName(slot.fieldId)} (${maskLabel(slot.quarterMask)})`;
  const own = teamRecipients(slot.teamId, user.id);
  notify(own, {
    title: `${team}: Training abgesagt`,
    body: `${day(date)} ${slot.startTime}–${slot.endTime}, ${where}${reason ? ` – ${reason}` : ""}`,
    url: `/teams/${slot.teamId}`,
    tag: `slot-${slotId}-${date}`,
  });
  notify(freeSlotRecipients([user.id, ...own]), {
    title: "Platz frei geworden",
    body: `${where} am ${day(date)} ${slot.startTime}–${slot.endTime} (bisher ${team})`,
    url: "/trainer",
    tag: `frei-${slotId}-${date}`,
  });
  back(returnTo, "ok", "Training abgesagt – der Platz ist jetzt für andere Teams frei.");
}

export async function undoCancelAction(formData: FormData) {
  const user = asActor(await requireUser());
  const returnTo = safeReturnTo(formData.get("returnTo"), "/trainer");
  const id = Number(formData.get("cancellationId"));
  const c = db.select().from(slotCancellations).where(eq(slotCancellations.id, id)).get();
  if (!c) back(returnTo, "fehler", "Absage nicht gefunden.");
  const slot = db.select().from(trainingSlots).where(eq(trainingSlots.id, c.slotId)).get();
  if (!slot || !canManageTeam(user, slot.teamId, { hall: isHallField(slot.fieldId) })) back(returnTo, "fehler", "Keine Berechtigung.");

  // Wurde der freie Platz inzwischen vergeben?
  const occ = await getOccupancy(c.date, c.date);
  const training = occ.find((e) => e.slotId === slot.id);
  if (training && activeConflicts(occ, training).length) {
    back(returnTo, "fehler", "Der Platz wurde inzwischen von einem anderen Team gebucht. Bitte direkt absprechen.");
  }
  db.delete(slotCancellations).where(eq(slotCancellations.id, id)).run();
  revalidatePath("/", "layout");
  notify(teamRecipients(slot.teamId, user.id), {
    title: `${teamName(slot.teamId)}: Training findet doch statt`,
    body: `${day(c.date)} ${slot.startTime}–${slot.endTime}, ${fieldName(slot.fieldId)} – Absage zurückgenommen`,
    url: `/teams/${slot.teamId}`,
    tag: `slot-${slot.id}-${c.date}`,
  });
  back(returnTo, "ok", "Absage zurückgenommen – das Training findet statt.");
}

export async function createBookingAction(formData: FormData) {
  const user = asActor(await requireUser());
  const returnTo = safeReturnTo(formData.get("returnTo"), "/trainer");
  const date = str(formData, "date");
  const startTime = str(formData, "startTime");
  const endTime = str(formData, "endTime");
  const fieldId = Number(formData.get("fieldId"));
  const quarterMask = Number(formData.get("quarterMask"));
  const teamId = Number(formData.get("teamId"));
  const note = str(formData, "note").slice(0, 200) || null;
  const sourceCancellationId = Number(formData.get("sourceCancellationId")) || null;

  if (!canManageTeam(user, teamId, { hall: isHallField(fieldId) })) back(returnTo, "fehler", "Du kannst nur für deine eigenen Teams buchen.");
  if (!isValidDate(date) || !isValidTime(startTime) || !isValidTime(endTime)) back(returnTo, "fehler", "Bitte Datum und Uhrzeiten prüfen.");
  if (toMinutes(endTime) <= toMinutes(startTime)) back(returnTo, "fehler", "Das Ende muss nach dem Beginn liegen.");
  if (date < today()) back(returnTo, "fehler", "Buchungen in der Vergangenheit sind nicht möglich.");
  const field = db.select().from(fields).where(eq(fields.id, fieldId)).get();
  if (!field || !field.active) back(returnTo, "fehler", "Platz nicht gefunden.");
  if (!isMaskAllowed(quarterMask, field.division)) back(returnTo, "fehler", `${field.name} kann nicht als „${maskLabel(quarterMask)}“ gebucht werden.`);

  const closure = isClosed(getClosuresBetween(date, date), date, fieldId);
  if (closure) back(returnTo, "fehler", `${field.name} ist an diesem Tag gesperrt: ${closure.reason}`);

  const occ = await getOccupancy(date, date);
  const clash = activeConflicts(occ, { fieldId, date, startTime, endTime, quarterMask });
  if (clash.length) {
    const c = clash[0];
    back(returnTo, "fehler", `Der Platz ist belegt: ${c.title} (${c.startTime}–${c.endTime}, ${maskLabel(c.quarterMask)}).`);
  }

  db.insert(bookings)
    .values({ date, startTime, endTime, fieldId, quarterMask, teamId, note, createdBy: user.id, sourceCancellationId })
    .run();
  revalidatePath("/", "layout");

  // Freigegebener Platz übernommen → Trainer des absagenden Teams informieren
  if (sourceCancellationId) {
    const c = db.select().from(slotCancellations).where(eq(slotCancellations.id, sourceCancellationId)).get();
    const src = c && db.select().from(trainingSlots).where(eq(trainingSlots.id, c.slotId)).get();
    if (src && src.teamId !== teamId) {
      notify(teamRecipients(src.teamId, user.id), {
        title: `${teamName(src.teamId)}: Platz übernommen`,
        body: `${teamName(teamId)} nutzt euren freigegebenen Platz ${field.name} am ${day(date)} ${startTime}–${endTime}.`,
        url: `/teams/${src.teamId}`,
        tag: `slot-${src.id}-${date}`,
      });
    }
  }
  back(returnTo, "ok", `${field.name} (${maskLabel(quarterMask)}) am ${date.split("-").reverse().join(".")} von ${startTime} bis ${endTime} gebucht.`);
}

export async function deleteBookingAction(formData: FormData) {
  const user = asActor(await requireUser());
  const returnTo = safeReturnTo(formData.get("returnTo"), "/trainer");
  const id = Number(formData.get("bookingId"));
  const b = db.select().from(bookings).where(eq(bookings.id, id)).get();
  if (!b) back(returnTo, "fehler", "Buchung nicht gefunden.");
  if (!canManageTeam(user, b.teamId, { hall: isHallField(b.fieldId) })) back(returnTo, "fehler", "Keine Berechtigung.");
  db.delete(bookings).where(and(eq(bookings.id, id))).run();
  revalidatePath("/", "layout");
  back(returnTo, "ok", "Buchung gelöscht.");
}

/** Haupttrainer eines Teams festlegen – dürfen die Trainer des Teams selbst und Admins. */
export async function setHeadTrainerAction(formData: FormData) {
  const user = asActor(await requireUser());
  const teamId = Number(formData.get("teamId"));
  const returnTo = safeReturnTo(formData.get("returnTo"), `/teams/${teamId}`);
  const headId = Number(formData.get("headTrainerId")) || null;
  if (!db.select({ id: teams.id }).from(teams).where(eq(teams.id, teamId)).get()) back(returnTo, "fehler", "Team nicht gefunden.");
  if (!canManageTeam(user, teamId)) back(returnTo, "fehler", "Den Haupttrainer können nur die Trainer des Teams festlegen.");
  if (headId != null && !db.select().from(teamTrainers).where(and(eq(teamTrainers.teamId, teamId), eq(teamTrainers.userId, headId))).get())
    back(returnTo, "fehler", "Dieser Trainer ist dem Team nicht zugeordnet.");
  db.update(teams).set({ headTrainerId: headId }).where(eq(teams.id, teamId)).run();
  revalidatePath("/", "layout");
  back(returnTo, "ok", headId ? "Haupttrainer gespeichert." : "Haupttrainer entfernt.");
}
