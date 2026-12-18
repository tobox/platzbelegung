/**
 * Haupt- und Cotrainer.
 * Ein Team hat höchstens einen Haupttrainer (teams.head_trainer_id); alle anderen zugeordneten Trainer sind Cotrainer.
 * Ist nur ein Trainer zugeordnet, gilt er automatisch als Haupttrainer. Ein eingetragener Haupttrainer zählt nur,
 * solange er dem Team noch zugeordnet ist.
 */
export function effectiveHeadId(headTrainerId: number | null | undefined, trainerIds: number[]): number | null {
  if (headTrainerId != null && trainerIds.includes(headTrainerId)) return headTrainerId;
  return trainerIds.length === 1 ? trainerIds[0] : null;
}

/** Mehrere Trainer, aber keiner als Haupttrainer festgelegt. */
export const headMissing = (headTrainerId: number | null | undefined, trainerIds: number[]) =>
  trainerIds.length > 1 && effectiveHeadId(headTrainerId, trainerIds) == null;

/** Haupttrainer zuerst, danach die übrigen alphabetisch. */
export function sortTrainers<T extends { id: number; name: string }>(list: T[], headId: number | null): T[] {
  return [...list].sort((a, b) => Number(b.id === headId) - Number(a.id === headId) || a.name.localeCompare(b.name, "de"));
}
