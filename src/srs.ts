/**
 * Spaced repetition (Leitner boxes). Every question you answer gets a box:
 * right answers move it up (seen again in 1, 3, 7, 14, 30 days), a miss drops it to box 0 (due today).
 */
import type { ItemRecord, Progress } from './progress';
import { dayOffset, today } from './progress';

export const INTERVALS = [0, 1, 3, 7, 14, 30];

export function recordAnswer(p: Progress, key: string, correct: boolean): Progress {
  const old: ItemRecord = p.items[key] ?? { box: 0, due: today(), seen: 0, misses: 0 };
  const box = correct ? Math.min(INTERVALS.length - 1, old.box + 1) : 0;
  const rec: ItemRecord = { box, due: dayOffset(INTERVALS[box]), seen: old.seen + 1, misses: old.misses + (correct ? 0 : 1) };
  const drillKey = key.startsWith('drill:') ? key.slice(6) : null;
  return {
    ...p,
    items: { ...p.items, [key]: rec },
    answered: p.answered + 1,
    correct: p.correct + (correct ? 1 : 0),
    drills: drillKey
      ? { ...p.drills, [drillKey]: { played: (p.drills[drillKey]?.played ?? 0) + 1, correct: (p.drills[drillKey]?.correct ?? 0) + (correct ? 1 : 0) } }
      : p.drills,
  };
}

export function isDue(r: ItemRecord | undefined): boolean {
  return !!r && r.due <= today();
}

/** Keys due today, weakest (lowest box, most misses) first. */
export function dueKeys(p: Progress, filter?: (key: string) => boolean): string[] {
  return Object.entries(p.items)
    .filter(([k, r]) => isDue(r) && (!filter || filter(k)))
    .sort(([, a], [, b]) => a.box - b.box || b.misses - a.misses || a.due.localeCompare(b.due))
    .map(([k]) => k);
}

/** 0..1 mastery for a set of keys (average box / max). Unseen counts as 0. */
export function mastery(p: Progress, keys: string[]): number {
  if (!keys.length) return 0;
  const max = INTERVALS.length - 1;
  return keys.reduce((t, k) => t + (p.items[k]?.box ?? 0) / max, 0) / keys.length;
}
