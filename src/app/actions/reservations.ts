"use server";

import { asActor } from "@/db/audit";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { reservations, resources, teams } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { back, safeReturnTo } from "@/lib/flash";
import { notify } from "@/lib/push";
import { approverIdsWith, canApprove, canUseReservations, formatRange, isValidDateTime, overlappingWith } from "@/lib/reservations";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const ret = (f: FormData) => safeReturnTo(f.get("returnTo"), "/reservierungen");
const resourceName = (id: number) => db.select({ name: resources.name }).from(resources).where(eq(resources.id, id)).get()?.name ?? "Ressource";
const teamName = (id: number | null) => (id ? db.select({ name: teams.name }).from(teams).where(eq(teams.id, id)).get()?.name : undefined);
const URL = "/reservierungen";

export async function requestReservationAction(f: FormData) {
  const user = asActor(await requireUser());
  const r = ret(f);
  if (!canUseReservations(db, user)) back(r, "fehler", "Reservierungen sind derzeit nur für Trainer von TSV und JFV freigegeben.");
  const resourceId = Number(f.get("resourceId"));
  const teamId = Number(f.get("teamId")) || null;
  const purpose = str(f, "purpose").slice(0, 200);
  const start = str(f, "start");
  const end = str(f, "end");
  if (!db.select().from(resources).where(eq(resources.id, resourceId)).get()) back(r, "fehler", "Bitte eine Ressource wählen.");
  if (!purpose) back(r, "fehler", "Bitte einen Zweck angeben.");
  if (!isValidDateTime(start) || !isValidDateTime(end) || end <= start) back(r, "fehler", "Bitte gültigen Beginn und ein späteres Ende angeben.");
  if (teamId && !db.select().from(teams).where(eq(teams.id, teamId)).get()) back(r, "fehler", "Team nicht gefunden.");

  const clash = overlappingWith(db, { resourceId, start, end });
  const res = db.insert(reservations).values({ resourceId, teamId, purpose, start, end, requestedBy: user.id }).returning().get();
  revalidatePath(URL);

  const who = teamName(teamId) ?? user.name;
  notify(approverIdsWith(db, user.id), {
    title: `Neue Reservierungsanfrage: ${resourceName(resourceId)}`,
    body: `${who} – ${purpose}, ${formatRange(start, end)}${clash.length ? " ⚠ Überschneidung" : ""}`,
    url: `${URL}#r${res.id}`,
    tag: `reservierung-${res.id}`,
  });
  back(
    `${r.split("#")[0]}#r${res.id}`,
    "ok",
    clash.length
      ? "Wunsch eingetragen – Achtung: überschneidet sich mit einer anderen Reservierung. Er wartet auf Zusage."
      : "Wunsch eingetragen. Er wartet auf Zusage.",
  );
}

export async function decideReservationAction(f: FormData) {
  const user = asActor(await requireUser());
  const r = ret(f);
  if (!canApprove(user)) back(r, "fehler", "Dir fehlt die Berechtigung „Reservierungen“.");
  const id = Number(f.get("id"));
  const decision = str(f, "decision");
  if (decision !== "zusagen" && decision !== "ablehnen") back(r, "fehler", "Unklare Entscheidung – bitte nochmal versuchen.");
  const approve = decision === "zusagen";
  const note = str(f, "note").slice(0, 200) || null;
  const res = db.select().from(reservations).where(eq(reservations.id, id)).get();
  if (!res || res.status === "storniert") back(r, "fehler", "Reservierung nicht gefunden.");
  if (approve) {
    const clash = overlappingWith(db, res).filter((x) => x.status === "bestaetigt");
    if (clash.length) back(r, "fehler", `Überschneidet sich mit einer bestätigten Reservierung (${formatRange(clash[0].start, clash[0].end)}).`);
  }
  db.update(reservations)
    .set({ status: approve ? "bestaetigt" : "abgelehnt", decidedBy: user.id, decidedAt: new Date().toISOString(), decisionNote: note })
    .where(eq(reservations.id, id))
    .run();
  revalidatePath(URL);
  if (res.requestedBy && res.requestedBy !== user.id)
    notify([res.requestedBy], {
      title: `${resourceName(res.resourceId)}: ${approve ? "zugesagt ✓" : "abgelehnt"}`,
      body: `${res.purpose}, ${formatRange(res.start, res.end)}${note ? ` – ${note}` : ""} (${user.name})`,
      url: `${URL}#r${id}`,
      tag: `reservierung-${id}`,
    });
  back(r, "ok", approve ? "Reservierung zugesagt." : "Reservierung abgelehnt.");
}

export async function approveReservationAction(f: FormData) {
  f.set("decision", "zusagen");
  return decideReservationAction(f);
}

export async function rejectReservationAction(f: FormData) {
  f.set("decision", "ablehnen");
  return decideReservationAction(f);
}

export async function cancelReservationAction(f: FormData) {
  const user = asActor(await requireUser());
  const r = ret(f);
  if (!canUseReservations(db, user) && !canApprove(user)) back(r, "fehler", "Keine Berechtigung.");
  const id = Number(f.get("id"));
  const res = db.select().from(reservations).where(eq(reservations.id, id)).get();
  if (!res) back(r, "fehler", "Reservierung nicht gefunden.");
  const own = res.requestedBy === user.id;
  if (!own && !canApprove(user)) back(r, "fehler", "Nur der Antragsteller oder Berechtigte können stornieren.");
  db.update(reservations).set({ status: "storniert", decidedBy: user.id, decidedAt: new Date().toISOString() }).where(eq(reservations.id, id)).run();
  revalidatePath(URL);
  const informed = own ? (res.status === "bestaetigt" ? approverIdsWith(db, user.id) : []) : res.requestedBy ? [res.requestedBy] : [];
  notify(informed, {
    title: `${resourceName(res.resourceId)}: Reservierung storniert`,
    body: `${res.purpose}, ${formatRange(res.start, res.end)} (${user.name})`,
    url: URL,
    tag: `reservierung-${id}`,
  });
  back(r, "ok", "Reservierung storniert.");
}
