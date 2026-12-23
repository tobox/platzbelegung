import { asc } from "drizzle-orm";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { TeamPicker } from "@/components/TeamPicker";
import { Card, Flash, PageHeader, ReturnTo, TabLink } from "@/components/ui";
import { db } from "@/db";
import { teamTrainers, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getMasterData } from "@/lib/data";
import { readParams, type SP } from "@/lib/searchParams";
import { createUserAction, deleteUserAction, resetPasswordAction, updateUserAction } from "../../actions/admin";

export const metadata = { title: "Trainer" };

export default async function TrainerAdminPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const me = await getCurrentUser();
  const { clubs, teams } = getMasterData();
  const clubById = new Map(clubs.map((c) => [c.id, c]));
  const teamById = new Map(teams.map((t) => [t.id, t]));
  const clubFilter = Number(get("verein")) || undefined;
  const editId = Number(get("bearbeiten")) || undefined;

  const assignments = db.select().from(teamTrainers).all();
  const teamsOf = (userId: number) => assignments.filter((a) => a.userId === userId).map((a) => a.teamId);
  const list = db
    .select()
    .from(users)
    .orderBy(asc(users.name))
    .all()
    .filter((u) => !clubFilter || u.clubId === clubFilter || teamsOf(u.id).some((t) => teamById.get(t)?.clubId === clubFilter));
  const returnTo = `/admin/trainer${clubFilter ? `?verein=${clubFilter}` : ""}`;

  return (
    <div className="space-y-4">
      <PageHeader title="Trainer" subtitle="Zugänge anlegen, Teams zuordnen, Passwörter zurücksetzen" />
      <Flash ok={get("ok")} fehler={get("fehler")} />

      <div className="flex flex-wrap gap-1">
        <TabLink href="/admin/trainer" active={!clubFilter}>Alle</TabLink>
        {clubs.map((c) => (
          <TabLink key={c.id} href={`/admin/trainer?verein=${c.id}`} active={clubFilter === c.id}>{c.shortName}</TabLink>
        ))}
      </div>

      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>Name</th><th>E-Mail / Telefon</th><th>Verein</th><th>Team(s)</th><th>Rolle</th><th>Letzter Login</th><th /></tr>
          </thead>
          <tbody>
            {list.map((u) => {
              const club = u.clubId ? clubById.get(u.clubId) : undefined;
              const myTeams = teamsOf(u.id).map((id) => teamById.get(id)).filter(Boolean);
              return editId === u.id ? (
                <tr key={u.id} id={`e${u.id}`} className="scroll-mt-4 bg-slate-50">
                  <td colSpan={7}>
                    <form action={updateUserAction} className="grid gap-3 py-2 md:grid-cols-4">
                      <ReturnTo path={`${returnTo}#e${u.id}`} />
                      <input type="hidden" name="id" value={u.id} />
                      <div><label className="label">Name</label><input className="input" name="name" defaultValue={u.name} required /></div>
                      <div><label className="label">E-Mail</label><input className="input" name="email" type="email" defaultValue={u.email} required /></div>
                      <div><label className="label">Telefon</label><input className="input" name="phone" defaultValue={u.phone ?? ""} /></div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="label">Verein</label>
                          <select className="input" name="clubId" defaultValue={u.clubId ?? ""}>
                            <option value="">–</option>
                            {clubs.map((c) => <option key={c.id} value={c.id}>{c.shortName}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="label">Rolle</label>
                          <select className="input" name="role" defaultValue={u.role}>
                            <option value="TRAINER">Trainer</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-sm md:col-span-4">
                        <input type="checkbox" name="canApproveReservations" defaultChecked={u.canApproveReservations} />
                        Berechtigung <strong>„Reservierungen“</strong> – darf Wünsche für Bus und Räume zusagen/ablehnen und wird bei neuen Anfragen benachrichtigt; sieht außerdem die Seite „Position zu Spielerwechseln“
                      </label>
                      <label className="flex items-center gap-2 text-sm md:col-span-4">
                        <input type="checkbox" name="canManageHalls" defaultChecked={u.canManageHalls} />
                        Berechtigung <strong>„Hallenadmin“</strong> – darf alle Hallenbelegungen ändern (Hallen-Wochenplan, Absagen und Buchungen in den Hallen für alle Teams)
                      </label>
                      <div className="md:col-span-4">
                        <label className="label">Teams</label>
                        <TeamPicker clubs={clubs} teams={teams} selected={teamsOf(u.id)} />
                      </div>
                      <div className="flex gap-2 md:col-span-4">
                        <button className="btn">Speichern</button>
                        <a href={`${returnTo}#e${u.id}`} className="btn-secondary">Abbrechen</a>
                      </div>
                    </form>
                  </td>
                </tr>
              ) : (
                <tr key={u.id} id={`e${u.id}`} className="scroll-mt-4">
                  <td className="font-medium">{u.name}</td>
                  <td className="text-xs">{u.email}<div className="text-slate-500">{u.phone}</div></td>
                  <td>
                    {club ? (
                      <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: club.color }} />{club.shortName}</span>
                    ) : "–"}
                  </td>
                  <td className="max-w-72 text-xs">
                    {myTeams.length ? myTeams.map((t) => t!.name).join(", ") : <span className="text-amber-700">keine</span>}
                  </td>
                  <td>{u.role === "ADMIN" ? <span className="rounded bg-slate-800 px-1.5 py-0.5 text-xs text-white">Admin</span> : "Trainer"}{u.canApproveReservations && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Reservierungen</span>}{u.canManageHalls && <span className="ml-1 rounded bg-sky-100 px-1.5 py-0.5 text-xs text-sky-800">Hallenadmin</span>}</td>
                  <td className="text-xs text-slate-500">
                    {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString("de-DE") : "nie"}
                    {u.mustChangePassword && <div className="text-amber-700">Startpasswort</div>}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <a href={`${returnTo}${returnTo.includes("?") ? "&" : "?"}bearbeiten=${u.id}#e${u.id}`} className="btn-secondary btn-sm">Bearbeiten</a>{" "}
                    <form action={resetPasswordAction} className="inline">
                      <ReturnTo path={returnTo} />
                      <input type="hidden" name="id" value={u.id} />
                      <button className="btn-secondary btn-sm">Passwort neu</button>
                    </form>{" "}
                    {u.id !== me?.id && (
                      <form action={deleteUserAction} className="inline">
                        <ReturnTo path={returnTo} />
                        <input type="hidden" name="id" value={u.id} />
                        <ConfirmSubmit className="btn-danger btn-sm" message={`Zugang von ${u.name} wirklich löschen? Die Person kann sich danach nicht mehr anmelden.`}>Löschen</ConfirmSubmit>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Card title="Neuen Trainer anlegen" actions={<a href="/admin/trainer/import" className="btn-secondary btn-sm">⬆ Aus Google-Kontakten importieren</a>}>
        <form action={createUserAction} className="grid gap-3 md:grid-cols-4">
          <ReturnTo path={returnTo} />
          <div><label className="label">Name</label><input className="input" name="name" required /></div>
          <div><label className="label">E-Mail (Login)</label><input className="input" name="email" type="email" required /></div>
          <div><label className="label">Telefon (optional)</label><input className="input" name="phone" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">Verein</label>
              <select className="input" name="clubId" defaultValue={clubFilter ?? ""}>
                <option value="">–</option>
                {clubs.map((c) => <option key={c.id} value={c.id}>{c.shortName}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Rolle</label>
              <select className="input" name="role"><option value="TRAINER">Trainer</option><option value="ADMIN">Admin</option></select>
            </div>
          </div>
          <div className="md:col-span-4">
            <label className="label">Teams</label>
            <TeamPicker clubs={clubs} teams={teams} />
          </div>
          <div className="md:col-span-4">
            <button className="btn">Anlegen</button>
            <span className="ml-3 text-xs text-slate-500">Ein Startpasswort wird erzeugt und einmalig angezeigt.</span>
          </div>
        </form>
      </Card>
    </div>
  );
}
