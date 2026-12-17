import Link from "next/link";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { and, asc, eq, gte, inArray, lt } from "drizzle-orm";
import { Card, Empty, Flash, PageHeader, ReturnTo } from "@/components/ui";
import { db } from "@/db";
import { reservations, resources as resourcesTable, teams as teamsTable, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { ACTIVE_STATUSES, canApprove, canUseReservations, formatRange, overlappingWith, STATUS_LABEL } from "@/lib/reservations";
import { readParams, type SP } from "@/lib/searchParams";
import { addDays, eachDay, formatDate, isValidDate, startOfWeek, today } from "@/lib/time";
import { cancelReservationAction, approveReservationAction, rejectReservationAction, requestReservationAction } from "@/app/actions/reservations";

export type ReservationKind = "alle" | "bus" | "raeume";

const KIND: Record<ReservationKind, { base: string; title: string; subtitle: string }> = {
  alle: { base: "/reservierungen", title: "Reservierungen", subtitle: "Fußballbus und Räume – Wünsche eintragen, Zusage durch Berechtigte" },
  bus: { base: "/bus", title: "Fußballbus", subtitle: "Wünsche eintragen, Zusage durch Berechtigte" },
  raeume: { base: "/raeume", title: "Räume", subtitle: "Besprechungsräume und Bereich unter dem Balkon – Zusage durch Berechtigte" },
};

const isBus = (name: string) => /bus/i.test(name);

export async function ReservationsView({ searchParams, kind }: { searchParams: SP; kind: ReservationKind }) {
  const K = KIND[kind];
  const user = await requireUser();
  if (!canUseReservations(db, user))
    return (
      <div className="mx-auto max-w-xl space-y-3">
        <PageHeader title={KIND[kind].title} />
        <div className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">
          Bus und Räume können derzeit nur von Trainerinnen und Trainern des TSV Auerbach und der JFV Bensheim/Auerbach reserviert werden.
        </div>
      </div>
    );
  const { get } = await readParams(searchParams);
  const w = get("woche");
  const weekStart = startOfWeek(w && isValidDate(w) ? w : today());
  const weekEnd = addDays(weekStart, 7);
  const days = eachDay(weekStart, addDays(weekStart, 6));
  const returnTo = `${K.base}?woche=${weekStart}`;
  const approver = canApprove(user);

  const resources = db
    .select()
    .from(resourcesTable)
    .orderBy(asc(resourcesTable.sortOrder), asc(resourcesTable.name))
    .all()
    .filter((r) => kind === "alle" || (kind === "bus") === isBus(r.name));
  const shownIds = new Set(resources.map((r) => r.id));
  const allTeams = db.select().from(teamsTable).orderBy(asc(teamsTable.name)).all().filter((t) => !t.name.startsWith("Spielbetrieb"));
  const myTeams = allTeams.filter((t) => user.teamIds.includes(t.id));
  const otherTeams = allTeams.filter((t) => !user.teamIds.includes(t.id));
  const resById = new Map(resources.map((r) => [r.id, r]));
  const teamById = new Map(allTeams.map((t) => [t.id, t]));
  const userById = new Map(db.select({ id: users.id, name: users.name }).from(users).all().map((u) => [u.id, u.name]));
  // angeklickte Belegung: Details und Kontakt des Anlegenden (Seite ist nur für angemeldete Trainer erreichbar)
  const selId = Number(get("r"));
  const selected = selId
    ? db.select().from(reservations).where(and(eq(reservations.id, selId), inArray(reservations.status, [...ACTIVE_STATUSES]))).get()
    : undefined;
  const selRes = selected && shownIds.has(selected.resourceId) ? selected : undefined;
  const contact = selRes?.requestedBy
    ? db.select({ name: users.name, phone: users.phone, email: users.email }).from(users).where(eq(users.id, selRes.requestedBy)).get()
    : undefined;

  const inWeek = db
    .select()
    .from(reservations)
    .where(and(inArray(reservations.status, [...ACTIVE_STATUSES]), lt(reservations.start, `${weekEnd}T00:00`), gte(reservations.end, `${weekStart}T00:00`)))
    .orderBy(asc(reservations.start))
    .all()
    .filter((r) => shownIds.has(r.resourceId));
  const now = `${today()}T00:00`;
  const pending = approver
    ? db.select().from(reservations).where(and(inArray(reservations.status, ["angefragt"]), gte(reservations.end, now))).orderBy(asc(reservations.start)).all().filter((r) => shownIds.has(r.resourceId))
    : [];
  const mine = db
    .select()
    .from(reservations)
    .where(gte(reservations.end, now))
    .orderBy(asc(reservations.start))
    .all()
    .filter((r) => r.requestedBy === user.id && shownIds.has(r.resourceId));

  const label = (r: (typeof inWeek)[number]) => (r.teamId ? teamById.get(r.teamId)?.name : undefined) ?? userById.get(r.requestedBy ?? 0) ?? r.purpose;
  const cellEntries = (resourceId: number, day: string) =>
    inWeek.filter((r) => r.resourceId === resourceId && r.start < `${addDays(day, 1)}T00:00` && r.end > `${day}T00:00`);
  const time = (r: (typeof inWeek)[number], day: string) => {
    const s = r.start.startsWith(day) ? r.start.slice(11) : "00:00";
    const e = r.end.startsWith(day) ? r.end.slice(11) : "23:59";
    if (s === "00:00" && e === "23:59") return "ganztägig";
    return `${s === "00:00" && !r.start.startsWith(day) ? "…" : s}–${e === "23:59" && !r.end.startsWith(day) ? "…" : e}`;
  };

  return (
    <div className="space-y-5">
      <PageHeader title={K.title} subtitle={K.subtitle} />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      {kind !== "alle" && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {kind === "bus" ? (
            <>Hinweis: Hier wird nur der <b>Fußballbus</b> reserviert. Der <b>Vereinsbus</b> kann ausschließlich über die </>
          ) : (
            <>Hinweis: Hier werden nur die aufgeführten Räume reserviert. <b>Alle anderen Räumlichkeiten</b> können ausschließlich über die </>
          )}
          <a href="https://tsv-auerbach.org/" target="_blank" rel="noopener noreferrer" className="font-medium underline">Geschäftsstelle</a>{" "}
          {kind === "bus" ? "gebucht" : "reserviert"} werden.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Link className="btn-secondary btn-sm" href={`${K.base}?woche=${addDays(weekStart, -7)}`}>← Vorwoche</Link>
        <Link className="btn-secondary btn-sm" href={K.base}>Heute</Link>
        <Link className="btn-secondary btn-sm" href={`${K.base}?woche=${addDays(weekStart, 7)}`}>Nächste Woche →</Link>
        <span className="text-sm font-medium">
          {formatDate(weekStart, { weekday: undefined })} – {formatDate(addDays(weekStart, 6), { weekday: undefined })}
        </span>
        <span className="ml-auto flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><span className="size-3 rounded-sm bg-slate-500" /> bestätigt</span>
          <span className="inline-flex items-center gap-1"><span className="res-pending size-3 rounded-sm border border-slate-400" /> angefragt</span>
        </span>
      </div>

      {selRes && (
        <div id="reservierung" className="scroll-mt-4">
          <Card
            title="Reservierung"
            actions={<a href={returnTo} className="btn-secondary btn-sm" aria-label="Details schließen">✕ Schließen</a>}
          >
            <Entry r={selRes} res={resById.get(selRes.resourceId)} label={label(selRes)} />
            {selRes.decisionNote && <p className="mt-1 text-xs text-slate-600">Bemerkung: {selRes.decisionNote}</p>}
            <div className="mt-3 border-t border-slate-100 pt-3 text-sm">
              {contact ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span className="min-w-40 flex-1">
                    <span className="block text-xs text-slate-500">Angelegt von</span>
                    <span className="font-medium">{contact.name}</span>
                  </span>
                  {contact.phone && (
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="btn-secondary btn-sm">📞 {contact.phone}</a>
                  )}
                  <a href={`mailto:${contact.email}`} className="btn-secondary btn-sm">✉ E-Mail</a>
                </div>
              ) : (
                <span className="text-slate-500">Der Anlegende ist nicht mehr bekannt.</span>
              )}
            </div>
          </Card>
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className={`table table-fixed ${resources.length > 2 ? "min-w-[720px]" : ""}`}>
          <thead>
            <tr>
              <th className="w-24">Tag</th>
              {resources.map((r) => (
                <th key={r.id}><span className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: r.color }} />{r.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d} className={d === today() ? "bg-amber-50/50" : ""}>
                <td className="align-top text-sm font-medium whitespace-nowrap">{formatDate(d, { weekday: "short", day: "2-digit", month: "2-digit", year: undefined })}</td>
                {resources.map((res) => (
                  <td key={res.id} className="align-top">
                    <div className="space-y-1">
                      {cellEntries(res.id, d).map((r) => (
                        <a
                          key={r.id}
                          href={`${returnTo}&r=${r.id}#reservierung`}
                          title={`${r.purpose} – ${STATUS_LABEL[r.status]}`}
                          className={`block rounded px-1.5 py-1 text-xs leading-tight ${r.status === "bestaetigt" ? (isLight(res.color) ? "text-slate-900" : "text-white") : "res-pending border text-slate-800"}`}
                          style={r.status === "bestaetigt" ? { background: res.color } : { borderColor: res.color }}
                        >
                          <span className="font-mono">{time(r, d)}</span> <strong>{label(r)}</strong>
                          <span className="block truncate opacity-90">{label(r) === r.purpose ? "" : r.purpose}{r.status === "angefragt" ? " · wartet auf Zusage" : ""}</span>
                        </a>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Neuen Wunsch eintragen">
          <form action={requestReservationAction} className="grid gap-3 sm:grid-cols-2">
            <ReturnTo path={returnTo} />
            <div>
              <label className="label">Was?</label>
              <select className="input" name="resourceId" required defaultValue={resources.length === 1 ? resources[0].id : ""}>
                <option value="" disabled>bitte wählen</option>
                {resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Team</label>
              <select className="input" name="teamId" defaultValue={myTeams[0]?.id ?? ""}>
                <option value="">– ohne Team –</option>
                {myTeams.length > 0 && <optgroup label="Meine Teams">{myTeams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>}
                <optgroup label="Weitere Teams">{otherTeams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>
              </select>
            </div>
            <div>
              <label className="label">Beginn</label>
              <input className="input" type="datetime-local" name="start" required defaultValue={`${weekStart < today() ? today() : weekStart}T09:00`} />
            </div>
            <div>
              <label className="label">Ende</label>
              <input className="input" type="datetime-local" name="end" required defaultValue={`${weekStart < today() ? today() : weekStart}T12:00`} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Zweck</label>
              <input className="input" name="purpose" required maxLength={200} placeholder="z. B. Auswärtsspiel in Darmstadt, Elternabend …" />
            </div>
            <div className="sm:col-span-2">
              <button className="btn">Wunsch eintragen</button>
              <span className="ml-2 text-xs text-slate-500">Wird erst nach Zusage durch einen Berechtigten verbindlich.</span>
            </div>
          </form>
        </Card>

        {approver && (
          <Card title={`Offene Anfragen (${pending.length})`}>
            {pending.length === 0 ? <Empty>Keine offenen Anfragen.</Empty> : (
              <ul className="divide-y divide-slate-100">
                {pending.map((r) => {
                  const clash = overlappingWith(db, r);
                  return (
                    <li key={r.id} id={`r${r.id}`} className="scroll-mt-4 py-3">
                      <Entry r={r} res={resById.get(r.resourceId)} label={label(r)} by={userById.get(r.requestedBy ?? 0)} />
                      {clash.length > 0 && (
                        <p className="mt-1 text-xs text-amber-700">
                          ⚠ Überschneidung mit {clash.map((c) => `${label(c)} (${formatRange(c.start, c.end)}, ${STATUS_LABEL[c.status]})`).join("; ")}
                        </p>
                      )}
                      <form action={approveReservationAction} className="mt-2 flex flex-wrap items-center gap-2">
                        <ReturnTo path={`${returnTo}#r${r.id}`} />
                        <input type="hidden" name="id" value={r.id} />
                        <input className="input max-w-56 py-1 text-sm" name="note" placeholder="Bemerkung (optional)" maxLength={200} />
                        <button className="btn btn-sm">Zusagen</button>
                        <ConfirmSubmit className="btn-danger btn-sm" formAction={rejectReservationAction} message={`Reservierung „${label(r)}“ (${formatRange(r.start, r.end)}) wirklich ablehnen?`}>Ablehnen</ConfirmSubmit>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}

        <Card title="Meine Wünsche">
          {mine.length === 0 ? <Empty>Noch keine anstehenden Wünsche.</Empty> : (
            <ul className="divide-y divide-slate-100">
              {mine.map((r) => (
                <li key={r.id} id={approver && r.status === "angefragt" ? undefined : `r${r.id}`} className="scroll-mt-4 py-3">
                  <Entry r={r} res={resById.get(r.resourceId)} label={label(r)} />
                  {r.decisionNote && <p className="mt-1 text-xs text-slate-600">Bemerkung: {r.decisionNote}</p>}
                  {(r.status === "angefragt" || r.status === "bestaetigt") && (
                    <CancelButton id={r.id} returnTo={returnTo} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        {approver && (
          <Card title="Bestätigte Reservierungen dieser Woche">
            {inWeek.filter((r) => r.status === "bestaetigt").length === 0 ? <Empty>Keine.</Empty> : (
              <ul className="divide-y divide-slate-100">
                {inWeek.filter((r) => r.status === "bestaetigt").map((r) => (
                  <li key={r.id} className="py-3">
                    <Entry r={r} res={resById.get(r.resourceId)} label={label(r)} by={userById.get(r.requestedBy ?? 0)} />
                    <CancelButton id={r.id} returnTo={returnTo} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

function Entry({ r, res, label, by }: { r: typeof reservations.$inferSelect; res?: { name: string; color: string }; label: string; by?: string }) {
  const badge = {
    angefragt: "bg-amber-100 text-amber-800",
    bestaetigt: "bg-green-100 text-green-800",
    abgelehnt: "bg-red-100 text-red-800",
    storniert: "bg-slate-100 text-slate-600",
  }[r.status];
  return (
    <div className="text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-block size-2.5 rounded-full" style={{ background: res?.color }} />
        <strong>{res?.name}</strong>
        <span className={`rounded-full px-2 py-0.5 text-xs ${badge}`}>{STATUS_LABEL[r.status]}</span>
      </div>
      <div className="mt-0.5">{formatRange(r.start, r.end)} · <strong>{label}</strong> · {r.purpose}</div>
      {by && <div className="text-xs text-slate-500">angefragt von {by}</div>}
    </div>
  );
}

function CancelButton({ id, returnTo }: { id: number; returnTo: string }) {
  return (
    <form action={cancelReservationAction} className="mt-2">
      <ReturnTo path={returnTo} />
      <input type="hidden" name="id" value={id} />
      <ConfirmSubmit className="btn-secondary btn-sm" message="Diese Reservierung wirklich stornieren?">Stornieren</ConfirmSubmit>
    </form>
  );
}

/** Helle Farben (z. B. Gelb) brauchen dunkle Schrift. */
function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}
