import { eq } from "drizzle-orm";
import type { DB } from "./index";
import { clubs, fields, seasons, venueMappings, venues } from "./schema";
import { normalizeVenue } from "@/lib/fussballde/normalize";
import { SEASON } from "./seed-data/training-2026-27";

export const CLUBS = [
  { name: "JFV Bensheim/Auerbach", shortName: "JFV", fussballDeClubId: "01HALJP6DG000000VV0AG80NVUC71QUU", color: "#d4a000" },
  { name: "TSV Auerbach", shortName: "TSV", fussballDeClubId: "00ES8GNA0G000001VV0AG08LVUPGND5I", color: "#cc0001" },
  { name: "FC 07 Bensheim", shortName: "FC07", fussballDeClubId: "00ES8GNA0G000003VV0AG08LVUPGND5I", color: "#6b7280" },
  { name: "FC Italia/SKV Amed Bensheim", shortName: "Italia", fussballDeClubId: "00ES8GNA0G000005VV0AG08LVUPGND5I", color: "#c55a11" },
  { name: "FSG Bensheim", shortName: "FSG", fussballDeClubId: "00ES8GNA0G000004VV0AG08LVUPGND5I", color: "#4f81bd" },
  { name: "VfR Fehlheim", shortName: "Fehlheim", fussballDeClubId: null, color: "#15803d" },
];

type FieldSeed = {
  key: string;
  name: string;
  surface: "Rasen" | "Kunstrasen";
  division: 1 | 2 | 4;
  venues: string[];
};

export const VENUES: { name: string; address: string | null; fields: FieldSeed[] }[] = [
  {
    name: "Weiherhaus",
    address: "Dammstr. 123 / Saarstr. 56, 64625 Bensheim",
    fields: [
      { key: "STADION", name: "Stadion", surface: "Rasen", division: 2, venues: ["Rasenplatz, RP Bensheim (Weiherhaus), Dammstr. 123, 64625 Bensheim"] },
      { key: "FC07_KR", name: "Kunstrasen FC 07 (KR1)", surface: "Kunstrasen", division: 4, venues: ["Kunstrasenplatz, KR1 Bensheim (Weiherhaus), Dammstr. 123, 64625 Bensheim"] },
      { key: "TSV_KR", name: "Kunstrasen TSV (KR2)", surface: "Kunstrasen", division: 4, venues: ["Kunstrasenplatz, KR2 Bensheim (Weiherhaus), Saarstr. 56, 64625 Bensheim"] },
      { key: "TSV_KSF", name: "Kleinspielfeld TSV (F5KR)", surface: "Kunstrasen", division: 1, venues: ["Kunstrasenplatz, F5KR Bensheim (Weiherhaus), Saarstr. 56, 64625 Bensheim"] },
      { key: "FC07_KSF", name: "Kleinspielfeld FC07", surface: "Kunstrasen", division: 1, venues: [] },
      { key: "UEBUNGSWIESE", name: "Übungswiese", surface: "Rasen", division: 4, venues: [] },
    ],
  },
  {
    name: "Berliner Ring",
    address: "Berliner Ring 114–116, 64625 Bensheim",
    fields: [
      { key: "ITALIA_KR", name: "Kunstrasen Italia", surface: "Kunstrasen", division: 4, venues: ["Kunstrasenplatz, KR Bensheim (Italia), Berliner Ring 116, 64625 Bensheim"] },
      { key: "FSG_KR", name: "Kunstrasen FSG (Berliner Ring)", surface: "Kunstrasen", division: 4, venues: ["Kunstrasenplatz, KR Bensheim (Berliner Ring), Berliner Ring 114, 64625 Bensheim"] },
      { key: "FSG_RP1", name: "Rasen FSG (RP1)", surface: "Rasen", division: 4, venues: ["Rasenplatz, RP1 Bensheim (Berliner Ring), Berliner Ring 114, 64625 Bensheim"] },
      { key: "FSG_TR", name: "Trainingsrasen FSG", surface: "Rasen", division: 4, venues: [] },
    ],
  },
];

/** Legt Vereine, Plätze, Spielort-Zuordnungen und die aktuelle Saison an (idempotent). */
export function seedBaseData(db: DB) {
  db.transaction((tx) => {
    CLUBS.forEach((c, i) => {
      const exists = tx.select().from(clubs).where(eq(clubs.name, c.name)).get();
      if (!exists) tx.insert(clubs).values({ ...c, sortOrder: i }).run();
    });

    VENUES.forEach((v, vi) => {
      let venue = tx.select().from(venues).where(eq(venues.name, v.name)).get();
      if (!venue) venue = tx.insert(venues).values({ name: v.name, address: v.address, sortOrder: vi }).returning().get();
      v.fields.forEach((f, fi) => {
        let field = tx.select().from(fields).where(eq(fields.name, f.name)).get();
        if (!field) {
          field = tx
            .insert(fields)
            .values({ venueId: venue.id, name: f.name, surface: f.surface, division: f.division, sortOrder: vi * 10 + fi })
            .returning()
            .get();
        }
        for (const text of f.venues) {
          tx.insert(venueMappings)
            .values({ venueKey: normalizeVenue(text), venueText: text, fieldId: field.id })
            .onConflictDoNothing()
            .run();
        }
      });
    });

    if (!tx.select().from(seasons).get()) tx.insert(seasons).values(SEASON).run();
  });
}
