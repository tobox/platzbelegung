import Link from "next/link";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { inArray } from "drizzle-orm";
import { BookingForm } from "@/components/BookingForm";
import { Card, ClubBadge, Empty, Flash, PageHeader, ReturnTo } from "@/components/ui";
import { db } from "@/db";
import { teams as teamsTable } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getMasterData, getOccupancy } from "@/lib/data";
import { allowedParts, maskLabel } from "@/lib/fieldParts";
import { activeConflicts, type OccupancyEntry } from "@/lib/occupancy";
import { readParams, type SP } from "@/lib/searchParams";
import { addDays, formatDate, nowTime, today } from "@/lib/time";
import { cancelTrainingAction, createBookingAction, deleteBookingAction, undoCancelAction } from "../actions/trainer";

export const metadata = { title: "Trainer" };

const DAYS_AHEAD = 21;

export default async function TrainerPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const { get } = await readParams(searchParams);
  const { clubs, fields } = getMasterData();
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const fieldById = new Map(fields.map((f) => [f.id, f]));

  const myTeams = user.teamIds.length
    ? db.select().from(teamsTable).where(inArray(teamsTable.id, user.teamIds)).all()
    : [];
  const bookableTeams = myTeams.map((t) => ({ id: t.id, name: t.name, clubShort: clubById.get(t.clubId)?.shortName ?? "" }));

  const from = today();
  const to = addDays(from, DAYS_AHEAD);
  const now = nowTime();
  const occ = (await getOccupancy(from, to)).filter((e) => e.date > from || e.endTime > now);
  const mine = occ.filter((e) => e.kind !== "match" && e.teamId != null && user.teamIds.includes(e.teamId) && !e.reserved);
  const free = occ.filter((e) => e.cancelled && !e.takenOver && !(e.teamId != null && user.teamIds.includes(e.teamId)));
  const returnTo = "/trainer";

  const where = (e: OccupancyEntry) => `${fieldById.get(e.fieldId)?.name} · ${maskLabel(e.quarterMask)}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Hallo ${user.name.split(" ")[0]}`}
        actions={
          <div className="flex gap-2">
            <Link href="/trainer/leitfaden" className="btn-secondary btn-sm">📘 Leitfaden</Link>
            <Link href="/trainer/hilfe" className="btn-secondary btn-sm">❓ Hilfe</Link>
          </div>
        }
        subtitle={
          myTeams.length ? (
            <span className="flex flex-wrap gap-x-3 gap-y-1">
              Deine Teams:
              {myTeams.map((t) => (
                <Link key={t.id} href={`/teams/${t.id}`} className="hover:underline">
                  <ClubBadge name={t.name} color={clubById.get(t.clubId)?.color ?? "#999"} />
                </Link>
              ))}
            </span>
          ) : (
            "Dir ist noch kein Team zugeordnet – bitte wende dich an die Platzverwaltung."
          )
        }
      />
      <Flash ok={get("ok")} fehler={get("fehler")} />

      <Card title={`Meine nächsten Trainings (${DAYS_AHEAD} Tage)`}>
        {mine.length === 0 ? (
          <Empty>Keine Trainings in den nächsten {DAYS_AHEAD} Tagen.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {mine.map((e) => (
              <li key={e.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
                <div className="w-36 shrink-0">
                  <div className="font-medium">{formatDate(e.date)}</div>
                  <div className="font-mono text-xs text-slate-500">{e.startTime}–{e.endTime}</div>
                </div>
                <div className="min-w-48 flex-1">
                  <div className={e.cancelled ? "text-slate-400 line-through" : "font-medium"}>{e.title}</div>
                  <div className="text-xs text-slate-500">{where(e)}{e.kind === "booking" && " · Zusatztermin"}</div>
                </div>
                {e.kind === "training" && !e.cancelled && (
                  <form action={cancelTrainingAction} className="flex flex-wrap items-center gap-2">
                    <ReturnTo path={returnTo} />
                    <input type="hidden" name="slotId" value={e.slotId} />
                    <input type="hidden" name="date" value={e.date} />
                    <input className="input w-44" name="reason" placeholder="Grund (optional)" maxLength={200} />
                    <ConfirmSubmit className="btn-danger btn-sm" message={`Training „${e.title}“ am ${formatDate(e.date)} ${e.startTime}–${e.endTime} wirklich absagen und den Platz freigeben?`}>Absagen &amp; freigeben</ConfirmSubmit>
                  </form>
                )}
                {e.kind === "training" && e.cancelled && (
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                      abgesagt{e.cancelReason ? `: ${e.cancelReason}` : ""}
                      {e.takenOver && " · Platz neu vergeben"}
                    </span>
                    {!e.takenOver && (
                      <form action={undoCancelAction}>
                        <ReturnTo path={returnTo} />
                        <input type="hidden" name="cancellationId" value={e.cancellationId} />
                        <button className="btn-secondary btn-sm">Absage zurücknehmen</button>
                      </form>
                    )}
                  </div>
                )}
                {e.kind === "booking" && (
                  <form action={deleteBookingAction}>
                    <ReturnTo path={returnTo} />
                    <input type="hidden" name="bookingId" value={e.bookingId} />
                    <ConfirmSubmit className="btn-danger btn-sm" message="Diese Buchung wirklich löschen?">Buchung löschen</ConfirmSubmit>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Freie Plätze durch Absagen anderer Teams">
        {free.length === 0 ? (
          <Empty>Aktuell sind keine Trainingszeiten freigegeben.</Empty>
        ) : (
          <ul className="divide-y divide-slate-100">
            {free.map((e) => {
              const field = fieldById.get(e.fieldId)!;
              const parts = allowedParts(field.division).filter((p) => (p.mask & ~e.quarterMask) === 0);
              const sharedWith = activeConflicts(occ, e);
              return (
                <li key={e.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
                  <div className="w-36 shrink-0">
                    <div className="font-medium">{formatDate(e.date)}</div>
                    <div className="font-mono text-xs text-slate-500">{e.startTime}–{e.endTime}</div>
                  </div>
                  <div className="min-w-48 flex-1">
                    <div className="font-medium">{where(e)}</div>
                    <div className="text-xs text-slate-500">
                      frei durch Absage von {e.title}
                      {e.cancelReason ? ` (${e.cancelReason})` : ""}
                    </div>
                    {sharedWith.length > 0 && (
                      <div className="text-xs text-amber-700">
                        teilweise belegt: {sharedWith.map((o) => `${o.title} ${o.startTime}–${o.endTime} (${maskLabel(o.quarterMask)})`).join(", ")}
                      </div>
                    )}
                  </div>
                  {bookableTeams.length > 0 && (
                    <form action={createBookingAction} className="flex flex-wrap items-center gap-2">
                      <ReturnTo path={returnTo} />
                      <input type="hidden" name="date" value={e.date} />
                      <input type="time" name="startTime" className="input w-24" step={900} min={e.startTime} max={e.endTime} defaultValue={e.startTime} aria-label="Von" />
                      <input type="time" name="endTime" className="input w-24" step={900} min={e.startTime} max={e.endTime} defaultValue={e.endTime} aria-label="Bis" />
                      <input type="hidden" name="fieldId" value={e.fieldId} />
                      <input type="hidden" name="sourceCancellationId" value={e.cancellationId} />
                      <select name="teamId" className="input w-40" aria-label="Team">
                        {bookableTeams.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                      <select name="quarterMask" className="input w-40" aria-label="Platzteil">
                        {parts.map((p) => (
                          <option key={p.mask} value={p.mask}>{p.label}</option>
                        ))}
                      </select>
                      <button className="btn btn-sm">Übernehmen</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {bookableTeams.length > 0 && (
        <Card title="Platz für einen Zusatztermin buchen">
          <BookingForm
            action={createBookingAction}
            fields={fields.filter((f) => f.active).map((f) => ({ id: f.id, name: f.name, division: f.division }))}
            teams={bookableTeams}
            returnTo={returnTo}
            defaultDate={from}
          />
          <p className="mt-3 text-xs text-slate-500">
            Tipp: In der <Link href="/" className="underline">Wochenansicht</Link> siehst du, wo gerade etwas frei ist.
          </p>
        </Card>
      )}
    </div>
  );
}
