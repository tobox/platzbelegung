/**
 * Vereinsfilter der Spiele-Liste (/spiele).
 * Wert: "alle", "tsv-jfv" (Sammeloption) oder die ID eines Vereins.
 * Gespeichert beim angemeldeten Nutzer (users.match_club_filter), sonst im Cookie.
 */
export const MATCH_CLUB_COOKIE = "spiele_verein";
export const ALL = "alle";
export const TSV_JFV = "tsv-jfv";

type Club = { id: number; name: string; shortName: string; fussballDeClubId: string | null };

/** Vereine, deren Spiele von fussball.de kommen (nur die sind als Filter sinnvoll). */
export const filterableClubs = <C extends Club>(clubs: C[]) => clubs.filter((c) => c.fussballDeClubId);

export function matchClubOptions(clubs: Club[]) {
  return [
    { value: ALL, label: "Alle Vereine" },
    { value: TSV_JFV, label: "TSV + JFV" },
    ...filterableClubs(clubs).map((c) => ({ value: String(c.id), label: c.name })),
  ];
}

/** Gültiger Filterwert oder "alle". */
export function normalizeMatchClubFilter(value: string | null | undefined, clubs: Club[]): string {
  return value && matchClubOptions(clubs).some((o) => o.value === value) ? value : ALL;
}

/** Vereins-IDs zum Filterwert; null = keine Einschränkung. */
export function matchClubIds(value: string, clubs: Club[]): number[] | null {
  if (value === TSV_JFV) return clubs.filter((c) => c.shortName === "TSV" || c.shortName === "JFV").map((c) => c.id);
  const id = Number(value);
  return value !== ALL && Number.isInteger(id) && clubs.some((c) => c.id === id) ? [id] : null;
}
