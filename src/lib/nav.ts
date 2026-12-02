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

export function mainNav(user: { role: string } | null, opts: { reservations?: boolean } = {}): NavGroup[] {
  const groups: NavGroup[] = [
    {
      label: "Belegungen",
      items: [
        ["/", "Plätze"],
        ["/hallen", "Hallen (Winter)"],
        ["/hallen/weihnachten", "GGEW-Halle Weihnachtsferien"],
        ...(user && opts.reservations ? ([["/raeume", "Räume"], ["/bus", "Bus"]] as const) : []),
        // Kabinen folgen
      ],
    },
    { label: "Spiele", href: "/spiele" },
  ];
  if (user) groups.push({ label: "Mein Bereich", short: "Trainer", href: "/trainer" });
  groups.push({
    label: "Infos",
    items: [
      ["/funktionen", "So funktioniert's"],
      ...(user ? ([["/trainer/hilfe", "Hilfe für Trainer"]] as const) : []),
      ["/teams", "Teams"], ["/karte", "Plätze & Anfahrt"], ["/hallen-karte", "Hallen & Anfahrt"], ["/app", "App"], ["/neue-spieler", "Neue Spieler / Spielerwechsel"],
      ["/kooperationen", "Kooperationen"],
      ["/feedback", "Feedback"],
    ],
  });
  if (user?.role === "ADMIN") groups.push({ label: "Verwaltung", short: "Admin", items: ADMIN_LINKS });
  return groups;
}
