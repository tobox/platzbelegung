import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { EntryList } from "@/components/EntryList";
import { Card, Empty, Flash, PageHeader, ReturnTo } from "@/components/ui";
import { db } from "@/db";
import { teams, teamTrainers, trainingSlots, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCurrentSeason, getMasterData, getOccupancy, hallFieldIds } from "@/lib/data";
import { maskLabel } from "@/lib/fieldParts";
import { canManageTeam } from "@/lib/permissions";
import { readParams, type SP } from "@/lib/searchParams";
import { ktTeamName } from "@/lib/kreistrophy";
import Link from "next/link";
import { getTeamPhoto, photoUrl } from "@/lib/teamPhotos";
import { TeamPhoto } from "@/components/TeamPhoto";
import { addDays, formatDate, today, WEEKDAYS } from "@/lib/time";
import { cancelTrainingAction, undoCancelAction } from "../../actions/trainer";
import type { Metadata } from "next";
import { clubs as clubsTable } from "@/db/schema";
import { JsonLd } from "@/components/JsonLd";
import { pageUrl } from "@/lib/structuredData";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const id = Number((await params).id);
  const team = db.select().from(teams).where(eq(teams.id, id)).get();
  if (!team) return { title: "Team nicht gefunden" };
  const club = db.select({ name: clubsTable.name }).from(clubsTable).where(eq(clubsTable.id, team.clubId)).get();
  const who = [team.ageGroup, club?.name].filter(Boolean).join(", ");
  return {
    title: team.name,
    description: `${team.name}${who ? ` (${who})` : ""}: Trainingszeiten, Trainer, nächste Trainings und Spiele.`,
  };
}

export default async function TeamPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const id = Number((await params).id);
  const { get } = await readParams(searchParams);
  const team = db.select().from(teams).where(eq(teams.id, id)).get();
  if (!team) notFound();
  const user = await getCurrentUser();
  const { clubs, fields } = getMasterData();
  const club = clubs.find((c) => c.id === team.clubId);
  const fieldById = new Map(fields.map((f) => [f.id, f]));
  const season = getCurrentSeason(today());
  const slots = season
    ? db
        .select()
        .from(trainingSlots)
        .where(and(eq(trainingSlots.teamId, id), eq(trainingSlots.seasonId, season.id)))
        .orderBy(asc(trainingSlots.weekday), asc(trainingSlots.startTime))
        .all()
    : [];
  const trainers = db
    .select({ id: users.id, name: users.name, email: users.email, phone: users.phone, phonePublic: users.phonePublic })
    .from(teamTrainers)
    .innerJoin(users, eq(users.id, teamTrainers.userId))
    .where(eq(teamTrainers.teamId, id))
    .all();

  const publicTrainers = trainers.filter((t) => t.phonePublic && t.phone);

  const from = today();
  const occ = (await getOccupancy(from, addDays(from, 28))).filter((e) => e.teamId === id);
  const hallIds = hallFieldIds();
  const manage = canManageTeam(user, id);
  // Hallenadmins dürfen Hallentermine aller Teams absagen
  const canEdit = (fieldId: number) => manage || canManageTeam(user, id, { hall: hallIds.has(fieldId) });
  const anyEditable = manage || occ.some((e) => canEdit(e.fieldId));
  const returnTo = `/teams/${id}`;
  const photo = getTeamPhoto(id, season?.id);
  const ktName = ktTeamName(club?.shortName, team.name);

  return (
    <div className="space-y-5">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SportsTeam",
          name: team.name,
          sport: "Soccer",
          url: pageUrl(`/teams/${id}`),
          ...(team.ageGroup ? { audience: { "@type": "PeopleAudience", audienceType: team.ageGroup } } : {}),
          ...(club ? { memberOf: { "@type": "SportsOrganization", name: club.name } } : {}),
        }}
      />
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <span className="size-3.5 rounded-full" style={{ background: club?.color }} />
            {team.name}
          </span>
        }
        subtitle={[club?.name, team.ageGroup].filter(Boolean).join(" · ")}
        actions={
          ktName && (
            <Link href={`/kreistrophy?team=${encodeURIComponent(ktName)}`} className="btn-secondary btn-sm">🏆 Kreistrophy</Link>
          )
        }
      />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      <TeamPhoto
        teamId={id}
        teamName={team.name}
        canEdit={manage && !!season}
        photo={photo ? { large: photoUrl(photo.file), small: photoUrl(photo.file, true), width: photo.width, height: photo.height } : null}
      />
      <Card title="Trainer">
        {!user ? (
          <>
            {publicTrainers.length > 0 && (
              <ul className="mb-2 divide-y divide-slate-100">
                {publicTrainers.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
                    <span className="min-w-40 flex-1 font-medium">{t.name}</span>
                    <a href={`tel:${t.phone!.replace(/[^\d+]/g, "")}`} className="btn-secondary btn-sm">📞 {t.phone}</a>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-sm text-slate-500">
              {publicTrainers.length > 0 ? "Weitere Kontaktdaten" : "Namen und Kontaktdaten der Trainer"} sind nur nach dem <a href={`/login?next=${returnTo}`} className="text-brand-700 underline">Anmelden</a> sichtbar.
            </p>
          </>
        ) : trainers.length === 0 ? (
          <Empty>Für dieses Team ist noch kein Trainer eingetragen.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {trainers.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
                <span className="min-w-40 flex-1 font-medium">{t.name}</span>
                {t.phone && (
                  <a href={`tel:${t.phone.replace(/[^\d+]/g, "")}`} className="btn-secondary btn-sm">📞 {t.phone}</a>
                )}
                <a href={`mailto:${t.email}`} className="btn-secondary btn-sm">✉ E-Mail</a>
                <a href={`/teams/${id}/kontakt/${t.id}`} className="btn-secondary btn-sm" data-umami-event="Kontakt speichern">👤 Kontakt speichern</a>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title={`Wochenplan ${season?.name ?? ""}`}>
        {slots.length === 0 ? (
          <Empty>Keine festen Trainingszeiten.</Empty>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Tag</th><th>Zeit</th><th>Platz</th><th>Hinweis</th></tr>
            </thead>
            <tbody>
              {slots.map((s) => (
                <tr key={s.id}>
                  <td>{WEEKDAYS[s.weekday - 1]}</td>
                  <td className="font-mono text-xs">{s.startTime}–{s.endTime}</td>
                  <td>{fieldById.get(s.fieldId)?.name} · {maskLabel(s.quarterMask)}</td>
                  <td className="text-xs text-slate-500">
                    {[s.kind === "spielbetrieb" ? "reserviert für Heimspiele" : null,
                      s.validFrom || s.validTo ? `gilt ${s.validFrom ? `ab ${formatDate(s.validFrom, { weekday: undefined, year: "2-digit" })}` : ""} ${s.validTo ? `bis ${formatDate(s.validTo, { weekday: undefined, year: "2-digit" })}` : ""}` : null,
                      s.note].filter(Boolean).join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <div>
        <h2 className="mb-2 text-sm font-semibold">Nächste 4 Wochen</h2>
        {occ.length ? (
          <EntryList
            entries={occ}
            fields={fields}
            clubs={clubs}
            actions={
              anyEditable
                ? (e) =>
                    e.kind === "training" && !e.reserved && canEdit(e.fieldId) ? (
                      e.cancelled ? (
                        !e.takenOver && (
                          <form action={undoCancelAction}>
                            <ReturnTo path={returnTo} />
                            <input type="hidden" name="cancellationId" value={e.cancellationId} />
                            <button className="btn-secondary btn-sm">Zurücknehmen</button>
                          </form>
                        )
                      ) : (
                        <form action={cancelTrainingAction} className="flex gap-1">
                          <ReturnTo path={returnTo} />
                          <input type="hidden" name="slotId" value={e.slotId} />
                          <input type="hidden" name="date" value={e.date} />
                          <input className="input w-36" name="reason" placeholder="Grund" maxLength={200} />
                          <ConfirmSubmit className="btn-danger btn-sm" message={`Training am ${formatDate(e.date)} ${e.startTime}–${e.endTime} wirklich absagen und den Platz freigeben?`}>Absagen</ConfirmSubmit>
                        </form>
                      )
                    ) : null
                : undefined
            }
          />
        ) : (
          <Empty>Keine Termine.</Empty>
        )}
      </div>
    </div>
  );
}
