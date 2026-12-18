import ExcelJS from "exceljs";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clubs, teamTrainers, teams, users } from "@/db/schema";
import { effectiveHeadId, sortTrainers } from "@/lib/headTrainer";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, today } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Excel-Export: Trainer je Team mit Kontaktdaten (nur Admin). */
export async function GET() {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return new Response("Nicht berechtigt", { status: 403 });

  const allTeams = db
    .select({ team: teams, club: clubs })
    .from(teams)
    .innerJoin(clubs, eq(clubs.id, teams.clubId))
    .orderBy(asc(clubs.sortOrder), asc(teams.name))
    .all()
    .filter((r) => !r.team.name.startsWith("Spielbetrieb"));
  const links = db
    .select({ teamId: teamTrainers.teamId, userId: users.id, name: users.name, phone: users.phone, email: users.email })
    .from(teamTrainers)
    .innerJoin(users, eq(users.id, teamTrainers.userId))
    .orderBy(asc(users.name))
    .all();

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Trainer", { pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.columns = [{ width: 10 }, { width: 26 }, { width: 26 }, { width: 20 }, { width: 34 }];
  const title = ws.addRow([`Trainerliste – Stand ${formatDate(today(), { weekday: undefined, year: "numeric" })}`]);
  title.font = { bold: true, size: 13 };
  ws.mergeCells(title.number, 1, title.number, 5);
  const head = ws.addRow(["Verein", "Team", "Trainer", "Telefon", "E-Mail"]);
  head.font = { bold: true };
  head.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } }));
  ws.views = [{ state: "frozen", ySplit: 2 }];
  ws.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: 5 } };

  const thin = { style: "thin" as const };
  for (const { team, club } of allTeams) {
    const own = links.filter((l) => l.teamId === team.id).map((l) => ({ ...l, id: l.userId }));
    const trainers = sortTrainers(own, effectiveHeadId(team.headTrainerId, own.map((l) => l.id)));
    const first = ws.rowCount + 1;
    if (!trainers.length) ws.addRow([club.shortName, team.name, "– kein Trainer hinterlegt –"]).getCell(3).font = { italic: true, color: { argb: "FF6B7280" } };
    for (const t of trainers) {
      const row = ws.addRow([club.shortName, team.name, t.name, t.phone ?? "", t.email]);
      row.getCell(5).value = { text: t.email, hyperlink: `mailto:${t.email}` };
      row.getCell(5).font = { color: { argb: "FF1D4ED8" }, underline: true };
    }
    for (let i = first; i <= ws.rowCount; i++)
      for (let c = 1; c <= 5; c++) {
        const cell = ws.getCell(i, c);
        cell.alignment = { vertical: "top", wrapText: true };
        cell.border = { left: thin, right: thin, top: thin, bottom: thin };
      }
  }

  // Trainer, die in keinem der obigen Teams stehen (noch keinem Team zugeordnet
  // oder nur Spielbetrieb-Teams), sonst fehlten sie in der Liste.
  const listed = new Set(links.filter((l) => allTeams.some((t) => t.team.id === l.teamId)).map((l) => l.userId));
  const clubName = new Map(db.select().from(clubs).all().map((c) => [c.id, c.shortName]));
  const unassigned = db
    .select()
    .from(users)
    .orderBy(asc(users.name))
    .all()
    .filter((u) => u.role === "TRAINER" && !listed.has(u.id));
  for (const u of unassigned) {
    const row = ws.addRow([u.clubId ? (clubName.get(u.clubId) ?? "") : "", "– ohne Team –", u.name, u.phone ?? "", u.email]);
    row.getCell(2).font = { italic: true, color: { argb: "FF6B7280" } };
    row.getCell(5).value = { text: u.email, hyperlink: `mailto:${u.email}` };
    row.getCell(5).font = { color: { argb: "FF1D4ED8" }, underline: true };
    for (let c = 1; c <= 5; c++) {
      const cell = row.getCell(c);
      cell.alignment = { vertical: "top", wrapText: true };
      cell.border = { left: thin, right: thin, top: thin, bottom: thin };
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Trainerliste_${today()}.xlsx"`,
      // Apache auf dem Server hängt sonst max-age=2592000 an: Browser lieferte wochenlang die alte Datei
      "Cache-Control": "private, no-store, max-age=0",
      Expires: "0",
    },
  });
}
