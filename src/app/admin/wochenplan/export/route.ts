import ExcelJS from "exceljs";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { clubs, fields, seasons, teams, trainingSlots } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCurrentSeason } from "@/lib/data";
import { buildRwiBlocks, type RwiSlot } from "@/lib/rwiExport";
import { today } from "@/lib/time";

export const dynamic = "force-dynamic";

/** Excel-Export der Trainingszeiten im RWI-Format (nur Admin). ?saison=ID&vereine=TSV,JFV */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return new Response("Nicht berechtigt", { status: 403 });
  const url = new URL(req.url);
  const seasonId = Number(url.searchParams.get("saison")) || getCurrentSeason(today())?.id;
  const season = seasonId ? db.select().from(seasons).where(eq(seasons.id, seasonId)).get() : undefined;
  if (!season) return new Response("Keine Saison", { status: 404 });
  const clubShorts = (url.searchParams.get("vereine") || "TSV,JFV").split(",").map((s) => s.trim()).filter(Boolean);

  const rows = db
    .select({ slot: trainingSlots, team: teams, club: clubs, field: fields })
    .from(trainingSlots)
    .innerJoin(teams, eq(teams.id, trainingSlots.teamId))
    .innerJoin(clubs, eq(clubs.id, teams.clubId))
    .innerJoin(fields, eq(fields.id, trainingSlots.fieldId))
    .where(and(eq(trainingSlots.seasonId, season.id), eq(trainingSlots.kind, "training"), inArray(clubs.shortName, clubShorts)))
    .all()
    .filter((r) => !r.team.name.startsWith("Spielbetrieb"));

  const slots: RwiSlot[] = rows.map((r) => ({
    teamName: r.team.name,
    clubShort: r.club.shortName,
    clubName: r.club.name,
    weekday: r.slot.weekday,
    startTime: r.slot.startTime,
    endTime: r.slot.endTime,
    fieldName: r.field.name,
    validFrom: r.slot.validFrom,
    validTo: r.slot.validTo,
  }));
  const blocks = buildRwiBlocks(slots);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Trainingszeiten", { pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.columns = [{ width: 34 }, { width: 14 }, { width: 16 }, { width: 28 }];
  const title = ws.addRow([`Trainingszeiten ${season.name} – ${clubShorts.join(", ")}`]);
  title.font = { bold: true, size: 13 };
  ws.mergeCells(title.number, 1, title.number, 4);
  const head = ws.addRow(["Mannschaft", "Tag", "Uhrzeit", "Platz"]);
  head.font = { bold: true };
  head.eachCell((c) => (c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } }));
  ws.views = [{ state: "frozen", ySplit: 2 }];

  const thin = { style: "thin" as const }, thick = { style: "medium" as const };
  for (const b of blocks) {
    const first = ws.rowCount + 1;
    for (const r of b.rows) ws.addRow([b.label, r.day, r.time, r.field]);
    const last = ws.rowCount;
    if (last > first) ws.mergeCells(first, 1, last, 1);
    // gleiche aufeinanderfolgende Plätze zusammenfassen
    let runStart = first;
    for (let i = first + 1; i <= last + 1; i++) {
      if (i > last || ws.getCell(i, 4).value !== ws.getCell(runStart, 4).value) {
        if (i - 1 > runStart) ws.mergeCells(runStart, 4, i - 1, 4);
        runStart = i;
      }
    }
    for (let i = first; i <= last; i++)
      for (let c = 1; c <= 4; c++) {
        const cell = ws.getCell(i, c);
        cell.alignment = { vertical: "middle", wrapText: true };
        cell.border = { left: c === 1 ? thick : thin, right: c === 4 ? thick : thin, top: i === first ? thick : thin, bottom: i === last ? thick : thin };
      }
  }

  const buf = await wb.xlsx.writeBuffer();
  const name = `Trainingszeiten_${season.name.replace(/[^\w-]+/g, "_")}.xlsx`;
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      // Apache auf dem Server hängt sonst max-age=2592000 an: Browser lieferte wochenlang die alte Datei
      "Cache-Control": "private, no-store, max-age=0",
      Expires: "0",
    },
  });
}
