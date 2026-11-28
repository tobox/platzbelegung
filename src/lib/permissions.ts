export interface PermUser {
  role: "ADMIN" | "TRAINER";
  teamIds: number[];
}

/** Darf der Benutzer für dieses Team Trainings absagen / Plätze buchen? */
export function canManageTeam(user: PermUser | null | undefined, teamId: number | null | undefined): boolean {
  if (!user || teamId == null) return false;
  return user.role === "ADMIN" || user.teamIds.includes(teamId);
}

export const isAdmin = (user: PermUser | null | undefined) => user?.role === "ADMIN";
