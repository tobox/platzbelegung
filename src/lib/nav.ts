import { canApprove } from "@/lib/reservations";

export const ADMIN_LINKS = [
  ["/admin", "Übersicht"],
  ["/admin/trainer", "Trainer"],
  ["/admin/teams", "Teams"],
  ["/admin/wochenplan", "Wochenplan & Export"],
  ["/admin/saisons", "Saisons & Sperrzeiten"],
  ["/admin/plaetze", "Plätze"],
  ["/admin/spiele", "Spiele & Import"],
  ["/admin/vereine", "Vereine"],
  ["/admin/protokoll", "Protokoll"],
] as const;

export interface NavGroup {
  label: string;
  href?: string;
  items?: readonly (readonly [string, string])[];
}

export function mainNav(user: { role: string; canManageHalls?: boolean; canApproveReservations?: boolean } | null, opts: { reservations?: boolean } = {}): NavGroup[] {
  const groups: NavGroup[] = [
    {
      label: "Belegungen",
      items: [
        ["/", "Plätze"],
        ["/hallen", "Hallen (Winter)"],
        ...(user?.canManageHalls && user.role !== "ADMIN" ? ([["/hallen/wochenplan", "Hallen-Wochenplan"]] as const) : []),
        ...(user && opts.reservations ? ([["/raeume", "Räume"], ["/bus", "Bus"]] as const) : []),
        // Kabinen folgen
      ],
    },
    { label: "Spiele", href: "/spiele" },
  ];
  if (user) groups.push({ label: "Trainer", href: "/trainer" });
  groups.push({
    label: "Infos",
    items: [
      ["/funktionen", "So funktioniert's"],
      ...(user ? ([["/trainer/hilfe", "Hilfe für Trainer"], ["/trainer/leitfaden", "Leitfaden für Trainer"]] as const) : []),
      // vorerst nur mit Berechtigung „Reservierungen“
      ...(canApprove(user) ? ([["/trainer/spielerwechsel", "Position zu Spielerwechseln"]] as const) : []),
      ["/teams", "Teams"], ["/kreistrophy", "Kreistrophy (E-Jugend)"], ["/karte", "Plätze & Anfahrt"], ["/hallen-karte", "Hallen & Anfahrt"], ["/app", "App"], ["/neue-spieler", "Neue Spieler / Spielerwechsel"],
      ["/kooperationen", "Kooperationen"],
      ["/feedback", "Feedback"],
    ],
  });
  if (user?.role === "ADMIN") groups.push({ label: "Admin", items: ADMIN_LINKS });
  return groups;
}
