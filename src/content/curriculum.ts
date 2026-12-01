/** Path order, unlocking rules and lookups. Progress is gated: lessons in order, then a unit Final Test to open the next unit. */
import { units } from './index';
import type { DrillId, Lesson, Step, Unit } from './types';
import type { PathMode, Progress } from '../progress';

export const PASS_MARK = 0.8;

/** 0.8 -> "80%" */
export const pct = (x: number) => `${Math.round(x * 100)}%`;

export interface PathUnit {
  unit: Unit;
  lessons: Lesson[];
}

export function pathUnits(mode: PathMode): PathUnit[] {
  return units
    .map((unit) => ({ unit, lessons: mode === 'deep' ? unit.lessons : unit.lessons.filter((l) => l.core) }))
    .filter((u) => u.lessons.length > 0);
}

export function flatLessons(mode: PathMode): Lesson[] {
  return pathUnits(mode).flatMap((u) => u.lessons);
}

export function findLesson(id: string): { lesson: Lesson; unit: Unit } | null {
  for (const unit of units) for (const lesson of unit.lessons) if (lesson.id === id) return { lesson, unit };
  return null;
}

export function findUnitOfLesson(lessonId: string): Unit | null {
  return units.find((u) => u.lessons.some((l) => l.id === lessonId)) ?? null;
}

export function findUnit(id: string): Unit | null {
  return units.find((u) => u.id === id) ?? null;
}

/** Step kinds taught in-seat at the card table (everything else is an off-table quiz question). */
export const TABLE_KINDS: ReadonlySet<Step['kind']> = new Set(['teach', 'table', 'bid', 'pickcard']);

/** Graded, remembered by spaced repetition. */
export const isQuestion = (s: Step) => s.kind !== 'teach' && s.kind !== 'drill' && s.kind !== 'table';

export function lessonDone(p: Progress, id: string) {
  return !!p.lessons[id]?.done;
}

export function unitTestPassed(p: Progress, unitId: string) {
  return !!p.unitTests[unitId]?.passed;
}

export function unitUnlocked(p: Progress, unitId: string): boolean {
  if (p.unlockAll) return true;
  const pu = pathUnits(p.path);
  const i = pu.findIndex((u) => u.unit.id === unitId);
  if (i <= 0) return true;
  return unitTestPassed(p, pu[i - 1].unit.id);
}

export function lessonUnlocked(p: Progress, lessonId: string): boolean {
  if (p.unlockAll || lessonDone(p, lessonId)) return true;
  const pu = pathUnits(p.path).find((u) => u.lessons.some((l) => l.id === lessonId));
  if (!pu) return true; // not on this path: reachable from Browse
  if (!unitUnlocked(p, pu.unit.id)) return false;
  const i = pu.lessons.findIndex((l) => l.id === lessonId);
  return i === 0 || lessonDone(p, pu.lessons[i - 1].id);
}

export function unitTestUnlocked(p: Progress, unitId: string): boolean {
  if (p.unlockAll) return true;
  const pu = pathUnits(p.path).find((u) => u.unit.id === unitId);
  return !!pu && pu.lessons.every((l) => lessonDone(p, l.id));
}

export type NextUp =
  | { type: 'lesson'; lesson: Lesson; unit: Unit }
  | { type: 'test'; unit: Unit }
  | { type: 'done' };

export function nextUp(p: Progress): NextUp {
  for (const pu of pathUnits(p.path)) {
    for (const l of pu.lessons) if (!lessonDone(p, l.id)) return { type: 'lesson', lesson: l, unit: pu.unit };
    if (!unitTestPassed(p, pu.unit.id)) return { type: 'test', unit: pu.unit };
  }
  return { type: 'done' };
}

/** First lesson (Deep Dive order) that uses a drill. Finishing it unlocks the drill in Modes. */
export function drillLesson(drill: DrillId): Lesson | null {
  for (const u of units) for (const l of u.lessons) if (l.steps.some((s) => s.kind === 'drill' && s.drill === drill)) return l;
  return null;
}

export function drillUnlocked(p: Progress, drill: DrillId): boolean {
  if (p.unlockAll) return true;
  const l = drillLesson(drill);
  if (!l || lessonDone(p, l.id)) return true;
  // Quick Start skips some lessons: passing that unit's Final Test unlocks its drills too.
  const u = findUnitOfLesson(l.id);
  return !!u && unitTestPassed(p, u.id);
}

/** SRS keys of every question in a lesson. */
export function lessonKeys(l: Lesson): string[] {
  return l.steps.map((s, i) => (isQuestion(s) ? `${l.id}#${i}` : null)).filter((x): x is string => !!x);
}

export function stepForKey(key: string): { step: Step; lesson: Lesson; unit: Unit } | null {
  const [lid, idx] = key.split('#');
  const f = findLesson(lid);
  if (!f) return null;
  const step = f.lesson.steps[Number(idx)];
  return step && isQuestion(step) ? { step, ...f } : null;
}

export function unitIndex(unitId: string): number {
  return units.findIndex((u) => u.id === unitId);
}
