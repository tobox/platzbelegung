export interface PermUser {
  role: "ADMIN" | "TRAINER";
  teamIds: number[];
  /** Berechtigung „Hallenadmin“ */
  canManageHalls?: boolean;
}

/**
 * Darf der Benutzer für dieses Team Trainings absagen / Plätze buchen?
 * `hall`: die Belegung liegt in einer Halle – dann dürfen das auch Hallenadmins.
 */
export function canManageTeam(
  user: PermUser | null | undefined,
  teamId: number | null | undefined,
  opts: { hall?: boolean } = {},
): boolean {
  if (!user || teamId == null) return false;
  return user.role === "ADMIN" || user.teamIds.includes(teamId) || (!!opts.hall && !!user.canManageHalls);
}

export const isAdmin = (user: PermUser | null | undefined) => user?.role === "ADMIN";

/** Darf der Benutzer alle Hallenbelegungen ändern (Admin oder Hallenadmin)? */
export const canManageHalls = (user: Pick<PermUser, "role" | "canManageHalls"> | null | undefined) =>
  !!user && (user.role === "ADMIN" || !!user.canManageHalls);
