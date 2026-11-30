export const ADMIN_LINKS = [
  ["/admin", "Übersicht"],
  ["/admin/trainer", "Trainer"],
  ["/admin/teams", "Teams"],
  ["/admin/wochenplan", "Wochenplan & Export"],
  ["/admin/saisons", "Saisons & Sperrzeiten"],
  ["/admin/plaetze", "Plätze"],
  ["/admin/spiele", "Spiele & Import"],
  ["/admin/vereine", "Vereine"],
] as const;

export interface NavGroup {
  label: string;
  short?: string;
  href?: string;
  items?: readonly (readonly [string, string])[];
}

export function mainNav(user: { role: string } | null): NavGroup[] {
  const groups: NavGroup[] = [
    { label: "Platzbelegung", short: "Belegung", items: [["/", "Woche"], ["/heute", "Heute"]] },
    { label: "Spiele", href: "/spiele" },
  ];
  if (user) groups.push({ label: "Trainer", items: [["/trainer", "Mein Bereich"], ["/reservierungen", "Reservierungen"]] });
  groups.push({ label: "Infos", items: [["/teams", "Teams"], ["/karte", "Plätze & Anfahrt"], ["/faq", "FAQ"]] });
  if (user?.role === "ADMIN") groups.push({ label: "Verwaltung", short: "Admin", items: ADMIN_LINKS });
  return groups;
}
