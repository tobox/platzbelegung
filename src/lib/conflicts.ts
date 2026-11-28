import { toMinutes } from "./time";

export interface Occupation {
  fieldId: number;
  date: string;
  startTime: string;
  endTime: string;
  quarterMask: number;
}

export function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

export function masksOverlap(a: number, b: number): boolean {
  return (a & b) !== 0;
}

export function conflicts(a: Occupation, b: Occupation): boolean {
  return (
    a.fieldId === b.fieldId &&
    a.date === b.date &&
    masksOverlap(a.quarterMask, b.quarterMask) &&
    timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)
  );
}

export function findConflicts<T extends Occupation>(candidate: Occupation, existing: T[]): T[] {
  return existing.filter((e) => conflicts(candidate, e));
}
