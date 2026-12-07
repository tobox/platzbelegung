import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { SlotForm } from "@/components/SlotForm";
import { Card, Empty, Flash, PageHeader, ReturnTo, TabLink } from "@/components/ui";
import { db } from "@/db";
import { seasons, trainingSlots } from "@/db/schema";
import { conflicts } from "@/lib/conflicts";
import { getCurrentSeason, getMasterData, HALL_VENUE } from "@/lib/data";
import { maskLabel } from "@/lib/fieldParts";
import { readParams, type SP } from "@/lib/searchParams";
import { formatDate, today, WEEKDAYS } from "@/lib/time";
import { deleteSlotAction, saveSlotAction } from "@/app/actions/admin";

/**
 * Wochenplan-Editor. `hallsOnly`: nur die Hallen (für Hallenadmins unter /hallen/wochenplan), ohne Excel-Exporte.
 */
export async function WeeklyPlan({ searchParams, basePath, hallsOnly = false }: { searchParams: SP; basePath: string; hallsOnly?: boolean }) {
  const { get } = await readParams(searchParams);
  const allSeasons = db.select().from(seasons).orderBy(desc(seasons.startDate)).all();
  const seasonId = Number(get("saison")) || getCurrentSeason(today())?.id || allSeasons[0]?.id;
  const dayFilter = Number(get("tag")) || undefined;
  const editId = Number(get("bearbeiten")) || undefined;
  const master = getMasterData();
  const { clubs, teams } = master;
  const hallVenueIds = new Set(master.venues.filter((v) => v.name === HALL_VENUE).map((v) => v.id));
  const fields = hallsOnly ? master.fields.filter((f) => hallVenueIds.has(f.venueId)) : master.fields;
  const fieldFilter = fields.find((f) => f.id === Number(get("platz")))?.id;
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const fieldById = new Map(fields.map((f) => [f.id, f]));

  if (!seasonId) {
    return <Empty>Bitte zuerst unter „Saisons“ eine Saison anlegen.</Empty>;
  }

  const qs = (p: Record<string, number | undefined>) => {
    const q = new URLSearchParams({ saison: String(seasonId) });
    const merged = { platz: fieldFilter, tag: dayFilter, ...p };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, String(v));
    return `${basePath}?${q}`;
  };
  const returnTo = qs({});

  const slots = db
    .select()
    .from(trainingSlots)
    .where(
      and(
        eq(trainingSlots.seasonId, seasonId),
        fieldFilter ? eq(trainingSlots.fieldId, fieldFilter) : hallsOnly ? inArray(trainingSlots.fieldId, fields.map((f) => f.id)) : undefined,
        dayFilter ? eq(trainingSlots.weekday, dayFilter) : undefined,
      ),
    )
    .orderBy(asc(trainingSlots.weekday), asc(trainingSlots.fieldId), asc(trainingSlots.startTime))
    .all();

  const overlapping = (s: (typeof slots)[number]) =>
    slots.some(
      (o) =>
        o.id !== s.id &&
        o.weekday === s.weekday &&
        (o.validFrom ?? "0000") <= (s.validTo ?? "9999") &&
        (s.validFrom ?? "0000") <= (o.validTo ?? "9999") &&
        conflicts({ ...o, date: "x" }, { ...s, date: "x" }),
    );

  const teamOptions = clubs.flatMap((c) =>
    teams.filter((t) => t.clubId === c.id).map((t) => ({ id: t.id, label: t.name })),
  );
  // eindeutige Adresse je Aufruf: alte, vom Browser zwischengespeicherte Exporte werden nicht mehr verwendet
  const stamp = Date.now();
  const fieldOptions = fields.map((f) => ({ id: f.id, name: f.name, division: f.division }));

  return (
    <div className="space-y-4">
      <PageHeader
        title={hallsOnly ? "Hallen-Wochenplan" : "Wochenplan"}
        subtitle={hallsOnly ? "Feste Hallenzeiten je Saison – für alle Teams" : "Feste Trainingszeiten je Saison"}
        actions={
          !hallsOnly && <>
            <a className="btn-secondary btn-sm" href={`/admin/wochenplan/export?saison=${seasonId}&vereine=TSV,JFV&stand=${stamp}`}>⬇ Excel (RWI-Liste TSV + JFV)</a>
            <a className="btn-secondary btn-sm" href={`/admin/wochenplan/export?saison=${seasonId}&vereine=${clubs.map((c) => c.shortName).join(",")}&stand=${stamp}`}>⬇ Excel (alle Vereine)</a>
            <a className="btn-secondary btn-sm" href={`/admin/wochenplan/trainer-export?stand=${stamp}`}>⬇ Trainerliste (Excel)</a>
          </>
        }
      />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      <div className="flex flex-wrap items-center gap-1">
        {allSeasons.map((s) => <TabLink key={s.id} href={`${basePath}?saison=${s.id}`} active={s.id === seasonId}>{s.name}</TabLink>)}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <TabLink href={qs({ tag: undefined })} active={!dayFilter}>Alle Tage</TabLink>
        {WEEKDAYS.map((d, i) => <TabLink key={d} href={qs({ tag: i + 1 })} active={dayFilter === i + 1}>{d.slice(0, 2)}</TabLink>)}
        <span className="mx-1 h-5 w-px bg-slate-300" />
        <TabLink href={qs({ platz: undefined })} active={!fieldFilter}>{hallsOnly ? "Alle Hallen" : "Alle Plätze"}</TabLink>
        {fields.map((f) => <TabLink key={f.id} href={qs({ platz: f.id })} active={fieldFilter === f.id}>{f.name.replace(/\s*\(.*\)/, "")}</TabLink>)}
      </div>

      <Card title="Neuer Eintrag">
        <SlotForm action={saveSlotAction} seasonId={seasonId} returnTo={returnTo} fields={fieldOptions} teams={teamOptions} defaults={{ fieldId: fieldFilter, weekday: dayFilter }} />
      </Card>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Tag</th><th>Zeit</th><th>Platz</th><th>Team</th><th>Hinweise</th><th /></tr></thead>
          <tbody>
            {slots.length === 0 && <tr><td colSpan={6}><Empty>Keine Einträge.</Empty></td></tr>}
            {slots.map((s) => {
              const team = teamById.get(s.teamId);
              const club = team ? clubById.get(team.clubId) : undefined;
              if (editId === s.id)
                return (
                  <tr key={s.id} id={`e${s.id}`} className="scroll-mt-4 bg-slate-50">
                    <td colSpan={6}>
                      <SlotForm action={saveSlotAction} seasonId={seasonId} returnTo={`${returnTo}#e${s.id}`} fields={fieldOptions} teams={teamOptions} slot={s} cancelHref={`${returnTo}#e${s.id}`} />
                    </td>
                  </tr>
                );
              const clash = overlapping(s);
              return (
                <tr key={s.id} id={`e${s.id}`} className={`scroll-mt-4 ${clash ? "bg-amber-50/60" : ""}`}>
                  <td>{WEEKDAYS[s.weekday - 1]}</td>
                  <td className="font-mono text-xs whitespace-nowrap">{s.startTime}–{s.endTime}</td>
                  <td>{fieldById.get(s.fieldId)?.name}<div className="text-xs text-slate-500">{maskLabel(s.quarterMask)}</div></td>
                  <td>
                    <span className="mr-1.5 inline-block size-2.5 rounded-full" style={{ background: club?.color }} />
                    {team?.name}
                  </td>
                  <td className="text-xs text-slate-600">
                    {[
                      s.kind === "spielbetrieb" ? "reserviert für Heimspiele" : null,
                      s.validFrom ? `ab ${formatDate(s.validFrom, { weekday: undefined, year: "2-digit" })}` : null,
                      s.validTo ? `bis ${formatDate(s.validTo, { weekday: undefined, year: "2-digit" })}` : null,
                      s.note,
                      clash ? "⚠ Überschneidung" : null,
                    ].filter(Boolean).join(" · ")}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <a className="btn-secondary btn-sm" href={`${returnTo}&bearbeiten=${s.id}#e${s.id}`}>Bearbeiten</a>{" "}
                    <form action={deleteSlotAction} className="inline">
                      <ReturnTo path={returnTo} />
                      <input type="hidden" name="id" value={s.id} />
                      <ConfirmSubmit className="btn-danger btn-sm" message={`Wochenplan-Eintrag ${team?.name ?? ""} ${WEEKDAYS[s.weekday - 1]} ${s.startTime}–${s.endTime} wirklich löschen?`}>Löschen</ConfirmSubmit>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
