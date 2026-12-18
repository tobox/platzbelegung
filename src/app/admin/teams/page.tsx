import { count } from "drizzle-orm";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { Card, Flash, PageHeader, ReturnTo, TabLink } from "@/components/ui";
import { db } from "@/db";
import { matches, teamTrainers, trainingSlots, type Team } from "@/db/schema";
import { headMissing } from "@/lib/headTrainer";
import { getMasterData } from "@/lib/data";
import { readParams, type SP } from "@/lib/searchParams";
import { deleteTeamAction, saveTeamAction } from "../../actions/admin";

export const metadata = { title: "Teams verwalten" };

/** fussball.de-Teams eines Vereins, die in importierten Spielen vorkommen */
function knownFdTeams(clubId: number) {
  const out = new Map<string, string>();
  for (const m of db.select().from(matches).all()) {
    if (m.homeClubId === clubId && m.homeFdTeamId) out.set(m.homeFdTeamId, `${m.homeTeamName} (${m.ageGroup ?? "?"})`);
    if (m.awayClubId === clubId && m.awayFdTeamId) out.set(m.awayFdTeamId, `${m.awayTeamName} (${m.ageGroup ?? "?"})`);
  }
  return [...out].sort((a, b) => a[1].localeCompare(b[1], "de"));
}

function TeamForm({ team, clubId, clubs, fdTeams, returnTo }: { team?: Team; clubId: number; clubs: { id: number; shortName: string }[]; fdTeams: [string, string][]; returnTo: string }) {
  return (
    <form action={saveTeamAction} className="grid gap-3 sm:grid-cols-6">
      <ReturnTo path={returnTo} />
      {team && <input type="hidden" name="id" value={team.id} />}
      <div>
        <label className="label">Verein</label>
        <select className="input" name="clubId" defaultValue={team?.clubId ?? clubId}>
          {clubs.map((c) => <option key={c.id} value={c.id}>{c.shortName}</option>)}
        </select>
      </div>
      <div><label className="label">Name</label><input className="input" name="name" defaultValue={team?.name} required /></div>
      <div><label className="label">Altersklasse</label><input className="input" name="ageGroup" defaultValue={team?.ageGroup ?? ""} placeholder="z. B. D-Junioren" /></div>
      <div className="sm:col-span-2">
        <label className="label">Team auf fussball.de (für Spielzuordnung)</label>
        <select className="input" name="fussballDeTeamId" defaultValue={team?.fussballDeTeamId ?? ""}>
          <option value="">– keine –</option>
          {team?.fussballDeTeamId && !fdTeams.some(([id]) => id === team.fussballDeTeamId) && (
            <option value={team.fussballDeTeamId}>{team.fussballDeTeamId}</option>
          )}
          {fdTeams.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <div><label className="label">Belegung je Spiel (Min.)</label><input className="input" name="matchDurationMin" type="number" min={30} max={600} placeholder="automatisch" title="Inkl. 30 Min. vor Anpfiff. Leer = automatisch nach Altersklasse." defaultValue={team?.matchDurationMin || ""} /></div>
      <div className="flex gap-2 sm:col-span-6">
        <button className="btn">{team ? "Speichern" : "Team anlegen"}</button>
        {team && <a href={returnTo} className="btn-secondary">Abbrechen</a>}
      </div>
    </form>
  );
}

export default async function TeamsAdminPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const { clubs, teams } = getMasterData();
  const clubId = Number(get("verein")) || clubs[0]?.id;
  const editId = Number(get("bearbeiten")) || undefined;
  const returnTo = `/admin/teams?verein=${clubId}`;
  const list = teams.filter((t) => t.clubId === clubId);
  const fdTeams = knownFdTeams(clubId);
  const slotCount = new Map(db.select({ teamId: trainingSlots.teamId, n: count() }).from(trainingSlots).groupBy(trainingSlots.teamId).all().map((r) => [r.teamId, r.n]));
  const trainerIds = new Map<number, number[]>();
  for (const r of db.select().from(teamTrainers).all()) trainerIds.set(r.teamId, [...(trainerIds.get(r.teamId) ?? []), r.userId]);
  const fdLabel = new Map(fdTeams);

  return (
    <div className="space-y-4">
      <PageHeader title="Teams" subtitle="Mannschaften je Verein und Zuordnung zu fussball.de" />
      <Flash ok={get("ok")} fehler={get("fehler")} />
      <div className="flex flex-wrap gap-1">
        {clubs.map((c) => <TabLink key={c.id} href={`/admin/teams?verein=${c.id}`} active={c.id === clubId}>{c.shortName}</TabLink>)}
      </div>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Team</th><th>Altersklasse</th><th>fussball.de</th><th>Slots</th><th>Trainer</th><th /></tr></thead>
          <tbody>
            {list.map((t) =>
              editId === t.id ? (
                <tr key={t.id} id={`e${t.id}`} className="scroll-mt-4 bg-slate-50"><td colSpan={6}><TeamForm team={t} clubId={clubId} clubs={clubs} fdTeams={fdTeams} returnTo={`${returnTo}#e${t.id}`} /></td></tr>
              ) : (
                <tr key={t.id} id={`e${t.id}`} className="scroll-mt-4">
                  <td className="font-medium"><a className="hover:underline" href={`/teams/${t.id}`}>{t.name}</a></td>
                  <td>{t.ageGroup ?? "–"}</td>
                  <td className="text-xs">{t.fussballDeTeamId ? fdLabel.get(t.fussballDeTeamId) ?? "verknüpft" : <span className="text-slate-400">–</span>}</td>
                  <td>{slotCount.get(t.id) ?? 0}</td>
                  <td>
                    {trainerIds.get(t.id)?.length ?? 0}
                    {headMissing(t.headTrainerId, trainerIds.get(t.id) ?? []) && (
                      <a href={`/teams/${t.id}`} className="ml-2 whitespace-nowrap text-xs text-amber-700 hover:underline" title="Mehrere Trainer, aber kein Haupttrainer festgelegt">⚠ ohne Haupttrainer</a>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <a className="btn-secondary btn-sm" href={`${returnTo}&bearbeiten=${t.id}#e${t.id}`}>Bearbeiten</a>{" "}
                    <form action={deleteTeamAction} className="inline">
                      <ReturnTo path={returnTo} />
                      <input type="hidden" name="id" value={t.id} />
                      <ConfirmSubmit className="btn-danger btn-sm" message={`Team „${t.name}“ wirklich löschen? Alle Wochenplan-Einträge und Trainerzuordnungen des Teams werden mit gelöscht.`}>Löschen</ConfirmSubmit>
                    </form>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <Card title="Neues Team">
        <TeamForm clubId={clubId} clubs={clubs} fdTeams={fdTeams} returnTo={returnTo} />
      </Card>
    </div>
  );
}
