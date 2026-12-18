"use server";

import { asActor } from "@/db/audit";
import { and, eq, isNull, ne, notInArray, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  closures,
  clubs,
  fields,
  matches,
  seasons,
  teams,
  teamTrainers,
  trainingSlots,
  users,
  venueMappings,
  venues,
} from "@/db/schema";
import { invalidateUserSessions, requireAdmin, requireUser } from "@/lib/auth";
import { hallFieldIds } from "@/lib/data";
import { canManageHalls } from "@/lib/permissions";
import { conflicts } from "@/lib/conflicts";
import { isMaskAllowed, maskLabel } from "@/lib/fieldParts";
import { back, safeReturnTo } from "@/lib/flash";
import { syncMatches } from "@/lib/fussballde/sync";
import { generatePassword, hashPassword } from "@/lib/password";
import { isValidDate, isValidTime, toMinutes, WEEKDAYS } from "@/lib/time";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(f.get(k));
const optStr = (f: FormData, k: string) => str(f, k) || null;
const ret = (f: FormData, fallback: string) => safeReturnTo(f.get("returnTo"), fallback);
const done = (path: string, msg: string): never => {
  revalidatePath("/", "layout");
  back(path, "ok", msg);
};

// ───────────── Trainer / Benutzer ─────────────

export async function createUserAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/trainer");
  const name = str(f, "name");
  const email = str(f, "email").toLowerCase();
  const role = str(f, "role") === "ADMIN" ? "ADMIN" : "TRAINER";
  const clubId = num(f, "clubId") || null;
  const teamIds = f.getAll("teamIds").map(Number).filter(Boolean);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) back(r, "fehler", "Bitte Name und gültige E-Mail angeben.");
  if (db.select().from(users).where(eq(users.email, email)).get()) back(r, "fehler", `Die E-Mail ${email} ist bereits vergeben.`);
  const password = generatePassword();
  const user = db
    .insert(users)
    .values({ name, email, phone: optStr(f, "phone"), role, clubId, passwordHash: await hashPassword(password), mustChangePassword: true })
    .returning()
    .get();
  for (const teamId of teamIds) db.insert(teamTrainers).values({ teamId, userId: user.id }).onConflictDoNothing().run();
  done(r, `${name} angelegt. Startpasswort für ${name} (${email}): ${password} – bitte weitergeben, es wird nur jetzt angezeigt.`);
}

export async function updateUserAction(f: FormData) {
  const admin = asActor(await requireAdmin());
  const r = ret(f, "/admin/trainer");
  const id = num(f, "id");
  const role = str(f, "role") === "ADMIN" ? "ADMIN" : "TRAINER";
  if (id === admin.id && role !== "ADMIN") back(r, "fehler", "Du kannst dir selbst die Admin-Rolle nicht entziehen.");
  const email = str(f, "email").toLowerCase();
  if (db.select().from(users).where(and(eq(users.email, email), ne(users.id, id))).get()) back(r, "fehler", "E-Mail bereits vergeben.");
  db.update(users)
    .set({ name: str(f, "name"), email, phone: optStr(f, "phone"), role, clubId: num(f, "clubId") || null, canApproveReservations: f.get("canApproveReservations") === "on", canManageHalls: f.get("canManageHalls") === "on" })
    .where(eq(users.id, id))
    .run();
  const teamIds = f.getAll("teamIds").map(Number).filter(Boolean);
  db.delete(teamTrainers).where(eq(teamTrainers.userId, id)).run();
  for (const teamId of teamIds) db.insert(teamTrainers).values({ teamId, userId: id }).onConflictDoNothing().run();
  // Haupttrainer-Eintrag bei Teams entfernen, denen der Trainer nicht mehr zugeordnet ist
  db.update(teams)
    .set({ headTrainerId: null })
    .where(and(eq(teams.headTrainerId, id), teamIds.length ? notInArray(teams.id, teamIds) : undefined))
    .run();
  done(r, "Trainer gespeichert.");
}

export async function resetPasswordAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/trainer");
  const id = num(f, "id");
  const user = db.select().from(users).where(eq(users.id, id)).get();
  if (!user) back(r, "fehler", "Benutzer nicht gefunden.");
  const password = generatePassword();
  db.update(users).set({ passwordHash: await hashPassword(password), mustChangePassword: true }).where(eq(users.id, id)).run();
  invalidateUserSessions(id);
  done(r, `Neues Startpasswort für ${user.name} (${user.email}): ${password}`);
}

export async function deleteUserAction(f: FormData) {
  const admin = asActor(await requireAdmin());
  const r = ret(f, "/admin/trainer");
  const id = num(f, "id");
  if (id === admin.id) back(r, "fehler", "Du kannst dich nicht selbst löschen.");
  db.delete(users).where(eq(users.id, id)).run();
  done(r, "Trainer gelöscht.");
}

// ───────────── Vereine ─────────────

export async function saveClubAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/vereine");
  const id = num(f, "id");
  const values = {
    name: str(f, "name"),
    shortName: str(f, "shortName"),
    fussballDeClubId: optStr(f, "fussballDeClubId"),
    color: /^#[0-9a-f]{6}$/i.test(str(f, "color")) ? str(f, "color") : "#64748b",
    sortOrder: num(f, "sortOrder") || 0,
  };
  if (!values.name || !values.shortName) back(r, "fehler", "Name und Kurzname sind Pflicht.");
  if (id) db.update(clubs).set(values).where(eq(clubs.id, id)).run();
  else db.insert(clubs).values(values).run();
  done(r, `Verein ${values.shortName} gespeichert.`);
}

export async function deleteClubAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/vereine");
  const id = num(f, "id");
  if (db.select().from(teams).where(eq(teams.clubId, id)).get()) back(r, "fehler", "Der Verein hat noch Teams – bitte zuerst die Teams löschen.");
  db.delete(clubs).where(eq(clubs.id, id)).run();
  done(r, "Verein gelöscht.");
}

// ───────────── Teams ─────────────

export async function saveTeamAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/teams");
  const id = num(f, "id");
  const values = {
    clubId: num(f, "clubId"),
    name: str(f, "name"),
    ageGroup: optStr(f, "ageGroup"),
    fussballDeTeamId: optStr(f, "fussballDeTeamId"),
    matchDurationMin: num(f, "matchDurationMin") ? Math.min(Math.max(num(f, "matchDurationMin"), 30), 600) : 0,
    sortOrder: num(f, "sortOrder") || 0,
  };
  if (!values.name || !values.clubId) back(r, "fehler", "Name und Verein sind Pflicht.");
  const teamId = id
    ? (db.update(teams).set(values).where(eq(teams.id, id)).run(), id)
    : db.insert(teams).values(values).returning().get().id;
  // Spiele diesem Team zuordnen
  db.update(matches).set({ teamId: null }).where(eq(matches.teamId, teamId)).run();
  if (values.fussballDeTeamId) {
    db.update(matches)
      .set({ teamId })
      .where(or(eq(matches.homeFdTeamId, values.fussballDeTeamId), eq(matches.awayFdTeamId, values.fussballDeTeamId)))
      .run();
  }
  done(r, `Team ${values.name} gespeichert.`);
}

export async function deleteTeamAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/teams");
  db.delete(teams).where(eq(teams.id, num(f, "id"))).run();
  done(r, "Team gelöscht (inkl. Wochenplan-Einträgen).");
}

// ───────────── Plätze ─────────────

export async function saveVenueAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/plaetze");
  const id = num(f, "id");
  const values = { name: str(f, "name"), address: optStr(f, "address"), sortOrder: num(f, "sortOrder") || 0 };
  if (!values.name) back(r, "fehler", "Name fehlt.");
  if (id) db.update(venues).set(values).where(eq(venues.id, id)).run();
  else db.insert(venues).values(values).run();
  done(r, "Sportstätte gespeichert.");
}

export async function saveFieldAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/plaetze");
  const id = num(f, "id");
  const division = [1, 2, 4].includes(num(f, "division")) ? num(f, "division") : 1;
  const surface = (["Rasen", "Kunstrasen", "Halle", "Sonstiges"] as const).find((s) => s === str(f, "surface")) ?? "Kunstrasen";
  const values = {
    venueId: num(f, "venueId"),
    name: str(f, "name"),
    surface,
    division,
    sortOrder: num(f, "sortOrder") || 0,
    active: f.get("active") === "on",
  };
  if (!values.name || !values.venueId) back(r, "fehler", "Name und Sportstätte sind Pflicht.");
  if (id) {
    const invalid = db
      .select()
      .from(trainingSlots)
      .where(eq(trainingSlots.fieldId, id))
      .all()
      .filter((s) => !isMaskAllowed(s.quarterMask, division));
    if (invalid.length) back(r, "fehler", `${invalid.length} Wochenplan-Einträge nutzen eine Teilung, die dann nicht mehr erlaubt wäre.`);
    db.update(fields).set(values).where(eq(fields.id, id)).run();
  } else db.insert(fields).values(values).run();
  done(r, `Platz ${values.name} gespeichert.`);
}

export async function deleteFieldAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/plaetze");
  db.delete(fields).where(eq(fields.id, num(f, "id"))).run();
  done(r, "Platz gelöscht.");
}

// ───────────── Saisons & Sperrzeiten ─────────────

export async function saveSeasonAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/saisons");
  const id = num(f, "id");
  const values = { name: str(f, "name"), startDate: str(f, "startDate"), endDate: str(f, "endDate") };
  if (!values.name || !isValidDate(values.startDate) || !isValidDate(values.endDate) || values.endDate < values.startDate)
    back(r, "fehler", "Bitte Name und gültigen Zeitraum angeben.");
  if (id) db.update(seasons).set(values).where(eq(seasons.id, id)).run();
  else db.insert(seasons).values(values).run();
  done(r, "Saison gespeichert.");
}

export async function copySeasonAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/saisons");
  const fromId = num(f, "fromId");
  const toId = num(f, "toId");
  if (!fromId || !toId || fromId === toId) back(r, "fehler", "Bitte zwei verschiedene Saisons wählen.");
  if (db.select().from(trainingSlots).where(eq(trainingSlots.seasonId, toId)).get())
    back(r, "fehler", "Die Ziel-Saison hat bereits einen Wochenplan.");
  const src = db.select().from(trainingSlots).where(eq(trainingSlots.seasonId, fromId)).all();
  for (const s of src) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id, ...rest } = s;
    db.insert(trainingSlots).values({ ...rest, seasonId: toId, validFrom: null, validTo: null }).run();
  }
  done(r, `${src.length} Einträge kopiert. Befristungen (z. B. Winterzeit) bitte neu setzen.`);
}

export async function deleteSeasonAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/saisons");
  db.delete(seasons).where(eq(seasons.id, num(f, "id"))).run();
  done(r, "Saison inkl. Wochenplan gelöscht.");
}

export async function createClosureAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/saisons");
  const values = {
    startDate: str(f, "startDate"),
    endDate: str(f, "endDate") || str(f, "startDate"),
    fieldId: num(f, "fieldId") || null,
    reason: str(f, "reason"),
  };
  if (!isValidDate(values.startDate) || !isValidDate(values.endDate) || values.endDate < values.startDate || !values.reason)
    back(r, "fehler", "Bitte Zeitraum und Grund angeben.");
  db.insert(closures).values(values).run();
  done(r, "Sperrzeit angelegt.");
}

export async function deleteClosureAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/saisons");
  db.delete(closures).where(eq(closures.id, num(f, "id"))).run();
  done(r, "Sperrzeit gelöscht.");
}

// ───────────── Wochenplan ─────────────

/**
 * Wochenplan-Einträge dürfen Admins ändern, Hallenadmins aber nur solche in Hallen
 * (sowohl der bisherige als auch der neue Platz muss eine Halle sein).
 */
async function requireSlotEditor(r: string, ...fieldIds: (number | undefined)[]) {
  const user = asActor(await requireUser());
  if (user.role === "ADMIN") return user;
  if (!canManageHalls(user)) back(r, "fehler", "Keine Berechtigung.");
  const halls = hallFieldIds();
  if (!fieldIds.every((id) => id != null && halls.has(id))) back(r, "fehler", "Als Hallenadmin kannst du nur Hallenzeiten ändern.");
  return user;
}

const slotFieldId = (id: number) => (id ? db.select({ fieldId: trainingSlots.fieldId }).from(trainingSlots).where(eq(trainingSlots.id, id)).get()?.fieldId : undefined);

export async function saveSlotAction(f: FormData) {
  const r = ret(f, "/admin/wochenplan");
  const id = num(f, "id");
  await requireSlotEditor(r, num(f, "fieldId"), ...(id ? [slotFieldId(id)] : []));
  const values = {
    seasonId: num(f, "seasonId"),
    teamId: num(f, "teamId"),
    fieldId: num(f, "fieldId"),
    quarterMask: num(f, "quarterMask"),
    weekday: num(f, "weekday"),
    startTime: str(f, "startTime"),
    endTime: str(f, "endTime"),
    kind: str(f, "kind") === "spielbetrieb" ? ("spielbetrieb" as const) : ("training" as const),
    validFrom: optStr(f, "validFrom"),
    validTo: optStr(f, "validTo"),
    note: optStr(f, "note"),
  };
  if (!values.seasonId || !values.teamId || !values.fieldId || values.weekday < 1 || values.weekday > 7)
    back(r, "fehler", "Bitte Saison, Team, Platz und Wochentag wählen.");
  if (!isValidTime(values.startTime) || !isValidTime(values.endTime) || toMinutes(values.endTime) <= toMinutes(values.startTime))
    back(r, "fehler", "Bitte gültige Uhrzeiten angeben.");
  if ((values.validFrom && !isValidDate(values.validFrom)) || (values.validTo && !isValidDate(values.validTo)))
    back(r, "fehler", "Ungültiges Datum bei der Befristung.");
  const field = db.select().from(fields).where(eq(fields.id, values.fieldId)).get();
  if (!field || !isMaskAllowed(values.quarterMask, field.division))
    back(r, "fehler", `Dieser Platzteil (${maskLabel(values.quarterMask)}) ist auf ${field?.name ?? "dem Platz"} nicht möglich.`);

  // Konflikte im Wochenplan (gleicher Tag, Platz, Zeit, Platzteil, überlappende Gültigkeit)
  const others = db
    .select({ slot: trainingSlots, teamName: teams.name })
    .from(trainingSlots)
    .innerJoin(teams, eq(teams.id, trainingSlots.teamId))
    .where(and(eq(trainingSlots.seasonId, values.seasonId), eq(trainingSlots.weekday, values.weekday), eq(trainingSlots.fieldId, values.fieldId)))
    .all()
    .filter(({ slot }) => slot.id !== id)
    .filter(({ slot }) => (slot.validFrom ?? "0000") <= (values.validTo ?? "9999") && (values.validFrom ?? "0000") <= (slot.validTo ?? "9999"))
    .filter(({ slot }) => conflicts({ ...slot, date: "x" }, { ...values, date: "x" }));

  if (others.length && f.get("force") !== "on") {
    const list = others.map((o) => `${o.teamName} ${o.slot.startTime}–${o.slot.endTime} (${maskLabel(o.slot.quarterMask)})`).join(", ");
    back(r, "fehler", `Überschneidung am ${WEEKDAYS[values.weekday - 1]}: ${list}. Zum bewussten Teilen „trotzdem speichern“ anhaken.`);
  }
  if (id) db.update(trainingSlots).set(values).where(eq(trainingSlots.id, id)).run();
  else db.insert(trainingSlots).values(values).run();
  done(r, "Wochenplan-Eintrag gespeichert.");
}

export async function deleteSlotAction(f: FormData) {
  const r = ret(f, "/admin/wochenplan");
  await requireSlotEditor(r, slotFieldId(num(f, "id")));
  db.delete(trainingSlots).where(eq(trainingSlots.id, num(f, "id"))).run();
  done(r, "Eintrag gelöscht.");
}

// ───────────── Spiele & Spielorte ─────────────

export async function runImportAction(f: FormData) {
  await requireAdmin(); // Import wird bewusst nicht protokolliert
  const r = ret(f, "/admin/spiele");
  const result = await syncMatches(db);
  revalidatePath("/", "layout");
  back(
    r,
    result.ok ? "ok" : "fehler",
    `Import ${result.ok ? "erfolgreich" : "mit Fehlern"}: ${result.created} neu, ${result.updated} geändert, ${result.cancelled} abgesetzt. ${result.messages.join(" · ")}`,
  );
}

export async function saveVenueMappingAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/spiele");
  const venueKey = str(f, "venueKey");
  const choice = str(f, "fieldId");
  const ignore = choice === "ignore";
  const fieldId = ignore ? null : Number(choice) || null;
  const quarterMask = num(f, "quarterMask") || 15;
  db.update(venueMappings).set({ fieldId, ignore, quarterMask }).where(eq(venueMappings.venueKey, venueKey)).run();
  // bestehende Spiele an diesem Spielort aktualisieren (außer manuell angepasste)
  db.update(matches)
    .set({ fieldId, quarterMask })
    .where(and(eq(matches.venueKey, venueKey), eq(matches.manualOverride, false)))
    .run();
  done(r, "Spielort-Zuordnung gespeichert.");
}

export async function saveMatchAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/spiele");
  const id = num(f, "id");
  if (f.get("reset") === "1") {
    db.update(matches).set({ manualOverride: false }).where(eq(matches.id, id)).run();
    done(r, "Manuelle Anpassung entfernt – beim nächsten Import werden die fussball.de-Daten übernommen.");
  }
  const kickoffTime = str(f, "kickoffTime");
  const date = str(f, "date");
  if (!isValidDate(date) || !isValidTime(kickoffTime)) back(r, "fehler", "Ungültiges Datum/Uhrzeit.");
  const fieldId = num(f, "fieldId") || null;
  const quarterMask = num(f, "quarterMask") || 15;
  if (fieldId) {
    const field = db.select().from(fields).where(eq(fields.id, fieldId)).get();
    if (!field || !isMaskAllowed(quarterMask, field.division)) back(r, "fehler", "Platzteil auf diesem Platz nicht möglich.");
  }
  db.update(matches)
    .set({
      date,
      kickoffTime,
      durationMin: Math.min(Math.max(num(f, "durationMin") || 120, 15), 600),
      fieldId,
      quarterMask,
      status: str(f, "status") === "abgesetzt" ? "abgesetzt" : "geplant",
      manualOverride: true,
    })
    .where(eq(matches.id, id))
    .run();
  done(r, "Spiel angepasst (wird beim Import nicht mehr überschrieben).");
}

/** Alle noch nicht zugeordneten Spielorte auf „fremder Platz (ignorieren)“ setzen. */
export async function ignoreAllOpenVenuesAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/spiele");
  const res = db
    .update(venueMappings)
    .set({ ignore: true, fieldId: null })
    .where(and(isNull(venueMappings.fieldId), eq(venueMappings.ignore, false)))
    .run();
  done(r, `${res.changes} Spielorte als fremder Platz markiert.`);
}

/** Trainer-Import aus Google-Kontakten: legt Zugänge ohne angezeigtes Passwort an (Passwort später über „Passwort neu“ erzeugen). */
export async function importTrainersAction(f: FormData) {
  asActor(await requireAdmin());
  const r = ret(f, "/admin/trainer");
  let rows: { name: string; email: string; phone: string; club: string | null }[] = [];
  try {
    rows = JSON.parse(str(f, "rows"));
  } catch {
    back(r, "fehler", "Importdaten konnten nicht gelesen werden.");
  }
  const clubIdByShort = new Map(db.select().from(clubs).all().map((c) => [c.shortName, c.id]));
  let created = 0, skipped = 0;
  for (const row of rows.slice(0, 500)) {
    const email = String(row.email ?? "").trim().toLowerCase();
    const name = String(row.name ?? "").trim().slice(0, 100);
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || db.select().from(users).where(eq(users.email, email)).get()) {
      skipped++;
      continue;
    }
    db.insert(users)
      .values({
        name,
        email,
        phone: String(row.phone ?? "").trim().slice(0, 40) || null,
        role: "TRAINER",
        clubId: (row.club && clubIdByShort.get(row.club)) || null,
        passwordHash: await hashPassword(generatePassword()),
        mustChangePassword: true,
      })
      .run();
    created++;
  }
  done(r, `${created} Trainer angelegt${skipped ? `, ${skipped} übersprungen (ohne gültige E-Mail oder schon vorhanden)` : ""}. Passwörter bei Bedarf über „Passwort neu“ erzeugen.`);
}
