import Link from "next/link";
import { and, desc, eq, lt, type SQL } from "drizzle-orm";
import { Empty, PageHeader } from "@/components/ui";
import { db } from "@/db";
import { RETENTION_MONTHS } from "@/db/audit";
import { auditLog, clubs, fields, teams, users, venues } from "@/db/schema";
import { readParams, type SP } from "@/lib/searchParams";

export const metadata = { title: "Änderungsprotokoll" };

const TABLES: Record<string, string> = {
  users: "Benutzer",
  clubs: "Verein",
  teams: "Team",
  team_trainers: "Trainerzuordnung",
  venues: "Anlage",
  fields: "Platz",
  seasons: "Saison",
  closures: "Sperrzeit",
  training_slots: "Trainingszeit",
  slot_cancellations: "Trainingsabsage",
  bookings: "Buchung",
  matches: "Spiel",
  venue_mappings: "Spielort-Zuordnung",
  resources: "Raum/Bus",
  reservations: "Reservierung",
  team_photos: "Teamfoto",
};
const OPS = { insert: ["angelegt", "text-green-700"], update: ["geändert", "text-amber-700"], delete: ["gelöscht", "text-red-700"] } as const;
const WEEKDAYS = ["", "Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const PAGE = 100;

type Row = Record<string, unknown>;

export default async function ProtokollPage({ searchParams }: { searchParams: SP }) {
  const { get } = await readParams(searchParams);
  const fUser = get("user");
  const fTbl = get("tbl");
  const before = Number(get("vor")) || 0;

  const names = {
    team_id: new Map(db.select({ id: teams.id, n: teams.name }).from(teams).all().map((r) => [r.id, r.n])),
    field_id: new Map(db.select({ id: fields.id, n: fields.name }).from(fields).all().map((r) => [r.id, r.n])),
    club_id: new Map(db.select({ id: clubs.id, n: clubs.shortName }).from(clubs).all().map((r) => [r.id, r.n])),
    venue_id: new Map(db.select({ id: venues.id, n: venues.name }).from(venues).all().map((r) => [r.id, r.n])),
    user_id: new Map(db.select({ id: users.id, n: users.name }).from(users).all().map((r) => [r.id, r.n])),
  };
  const fmt = (k: string, v: unknown): string => {
    if (v === null || v === undefined || v === "") return "–";
    if (k in names) return names[k as keyof typeof names].get(Number(v)) ?? `#${v}`;
    if (k === "weekday") return WEEKDAYS[Number(v)] ?? String(v);
    return String(v);
  };
  const label = (tbl: string, r: Row | null): string => {
    if (!r) return "";
    const parts = [r.name, r.team_id && fmt("team_id", r.team_id), r.date, r.weekday && fmt("weekday", r.weekday), r.start_time && `${r.start_time}–${r.end_time ?? ""}`, r.field_id && fmt("field_id", r.field_id), r.home_team_name && `${r.home_team_name} – ${r.away_team_name}`, r.reason, r.start_date && `${r.start_date} – ${r.end_date}`];
    return parts.filter(Boolean).join(" · ") || `#${r.id ?? ""}`;
  };

  const where: SQL[] = [];
  if (fUser) where.push(eq(auditLog.userId, Number(fUser)));
  if (fTbl) where.push(eq(auditLog.tbl, fTbl));
  if (before) where.push(lt(auditLog.id, before));
  const rows = db.select().from(auditLog).where(where.length ? and(...where) : undefined).orderBy(desc(auditLog.id)).limit(PAGE).all();
  const actors = db.selectDistinct({ id: auditLog.userId, name: auditLog.userName }).from(auditLog).all();
  const q = (p: Record<string, string | number | undefined>) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries({ user: fUser, tbl: fTbl, ...p })) if (v) s.set(k, String(v));
    return `/admin/protokoll${s.size ? `?${s}` : ""}`;
  };
  const dt = (iso: string) =>
    new Date(iso).toLocaleString("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="space-y-4">
      <PageHeader title="Änderungsprotokoll" subtitle={`Alle Änderungen von Trainern und Admins, ${RETENTION_MONTHS} Monate aufbewahrt. Automatische Importe werden nicht protokolliert.`} />
      <form className="flex flex-wrap items-end gap-2 text-sm" action="/admin/protokoll">
        <div>
          <label className="label">Wer</label>
          <select className="input" name="user" defaultValue={fUser ?? ""}>
            <option value="">alle</option>
            {actors.map((a) => (
              <option key={a.id ?? 0} value={a.id ?? ""}>{a.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Bereich</label>
          <select className="input" name="tbl" defaultValue={fTbl ?? ""}>
            <option value="">alle</option>
            {Object.entries(TABLES).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <button className="btn">Filtern</button>
      </form>
      {rows.length === 0 ? (
        <Empty>Keine Einträge.</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => {
            const b: Row | null = r.before ? JSON.parse(r.before) : null;
            const a: Row | null = r.after ? JSON.parse(r.after) : null;
            const keys = r.op === "update" && a && b ? Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])) : [];
            const [opText, opColor] = OPS[r.op];
            return (
              <li key={r.id} className="card p-3 text-sm">
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <span className="text-slate-500 tabular-nums">{dt(r.at)}</span>
                  <Link href={q({ user: r.userId ?? undefined, vor: undefined })} className="font-medium hover:underline">{r.userName ?? "–"}</Link>
                  <span>
                    {TABLES[r.tbl] ?? r.tbl} <span className={`font-medium ${opColor}`}>{opText}</span>
                  </span>
                  <span className="text-slate-700">{label(r.tbl, a ?? b)}</span>
                </div>
                {keys.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-slate-600">
                    {keys.map((k) => (
                      <li key={k}>
                        <span className="text-slate-500">{k}:</span> <span className="line-through">{fmt(k, b?.[k])}</span> → <span className="text-slate-900">{fmt(k, a?.[k])}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {rows.length === PAGE && (
        <Link className="btn" href={q({ vor: rows[rows.length - 1].id })}>Ältere Einträge</Link>
      )}
    </div>
  );
}
