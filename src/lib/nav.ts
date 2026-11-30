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
    {
      label: "Belegungen",
      // Hallen und Kabinen folgen, sobald es sie gibt
      items: user ? [["/", "Plätze"], ["/raeume", "Räume"], ["/bus", "Bus"]] : [["/", "Plätze"]],
    },
    { label: "Spiele", href: "/spiele" },
  ];
  if (user) groups.push({ label: "Mein Bereich", short: "Trainer", href: "/trainer" });
  groups.push({ label: "Infos", items: [["/teams", "Teams"], ["/karte", "Plätze & Anfahrt"], ["/faq", "FAQ"]] });
  if (user?.role === "ADMIN") groups.push({ label: "Verwaltung", short: "Admin", items: ADMIN_LINKS });
  return groups;
}
