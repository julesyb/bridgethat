/** Builds practice sessions: lessons (with warm-up), unit final tests, quick rounds, daily challenge and review. */
import type { DrillId, Step, TeachStep } from './content/types';
import { DRILL_IDS } from './content/types';
import { units } from './content/index';
import {
  findLesson, findUnit, isQuestion, lessonDone, lessonKeys, pathUnits, stepForKey, unitIndex, drillUnlocked, PASS_MARK,
} from './content/curriculum';
import { generate, type Question } from './engine/drills';
import { makeRng, shuffle, type Rng } from './engine/cards';
import { dueKeys } from './srs';
import type { Progress } from './progress';
import { today } from './progress';

export type SessionStep = Exclude<Step, { kind: 'drill' }>;

export interface SessionItem {
  step: SessionStep;
  /** SRS key for questions ("u02-hcp#4" or "drill:hcp"). */
  key?: string;
  /** Small label above the question, e.g. "Warm-up" or "From Module 2". */
  tag?: string;
  /** true = taught in-seat at the card table, coached; false = quiz, off the table. */
  onTable?: boolean;
}

export type SessionKind = 'lesson' | 'unitTest' | 'testOut' | 'placement' | 'round' | 'daily' | 'review' | 'drill';

export interface Session {
  kind: SessionKind;
  title: string;
  items: SessionItem[];
  lessonId?: string;
  unitId?: string;
  passMark?: number;
  drill?: DrillId;
  /** placement: which unit each item belongs to */
  unitOf?: (string | null)[];
}

const banner = (title: string, body: string): SessionItem => ({ step: { kind: 'teach', title, body } as TeachStep });

function keyToItem(key: string, rng: Rng, tag?: string): SessionItem | null {
  if (key.startsWith('drill:')) {
    const d = key.slice(6) as DrillId;
    if (!(DRILL_IDS as readonly string[]).includes(d)) return null;
    return { step: generate(d, rng), key, tag };
  }
  const f = stepForKey(key);
  if (!f) return null;
  return { step: f.step as SessionStep, key, tag: tag ?? `From Module ${f.unit.number}` };
}

/** All question keys from lessons you've finished (optionally limited to some units). */
function learnedKeys(p: Progress, unitFilter?: (unitId: string) => boolean): string[] {
  const keys: string[] = [];
  for (const u of units) {
    if (unitFilter && !unitFilter(u.id)) continue;
    for (const l of u.lessons) if (lessonDone(p, l.id)) keys.push(...lessonKeys(l));
  }
  return keys;
}

function learnedDrills(p: Progress): DrillId[] {
  return DRILL_IDS.filter((d) => drillUnlocked(p, d) && hasDrillLesson(d) && p.lessons && Object.keys(p.lessons).length > 0);
}

function hasDrillLesson(d: DrillId) {
  return units.some((u) => u.lessons.some((l) => l.steps.some((s) => s.kind === 'drill' && s.drill === d)));
}

/** Pick n keys favoring due and weak items, then random. */
function pickReview(p: Progress, pool: string[], n: number, rng: Rng): string[] {
  const set = new Set(pool);
  const due = dueKeys(p, (k) => set.has(k));
  const rest = shuffle(rng, pool.filter((k) => !due.includes(k))).sort((a, b) => (p.items[a]?.box ?? 0) - (p.items[b]?.box ?? 0));
  return [...due, ...rest].slice(0, n);
}

const TABLE_KINDS = new Set(['teach', 'table', 'bid', 'pickcard']);

function expandSteps(lessonId: string, steps: Step[], rng: Rng): SessionItem[] {
  const out: SessionItem[] = [];
  steps.forEach((s, i) => {
    if (s.kind === 'drill') {
      for (let k = 0; k < s.count; k++) out.push({ step: generate(s.drill, rng), key: `drill:${s.drill}`, tag: 'Fresh hand' });
    } else out.push({ step: s, key: isQuestion(s) ? `${lessonId}#${i}` : undefined });
  });
  return out;
}

export function lessonSession(p: Progress, lessonId: string, rng: Rng = Math.random): Session {
  const f = findLesson(lessonId)!;
  const pool = learnedKeys(p).filter((k) => !k.startsWith(lessonId + '#'));
  const warm = pickReview(p, pool, 3, rng)
    .map((k) => keyToItem(k, rng, 'Warm-up'))
    .filter((x): x is SessionItem => !!x)
    .slice(0, pool.length >= 6 ? 3 : 2);
  const items: SessionItem[] = [];
  if (warm.length) {
    items.push(banner('Warm-up', 'Before something new, a quick look back at what you already know. Old skills stay sharp when you use them.'));
    items.push(...warm);
    
  }
  const all = expandSteps(lessonId, f.lesson.steps, rng);
  const generated = (it: SessionItem) => it.key?.startsWith('drill:');
  const table = all.filter((it) => TABLE_KINDS.has(it.step.kind) && !generated(it)).map((it) => ({ ...it, onTable: true }));
  const quiz = all.filter((it) => !TABLE_KINDS.has(it.step.kind) || generated(it));
  items.push(...table);
  if (quiz.length) {
    items.push(banner('Check yourself', `Away from the table now. ${quiz.length} quick question${quiz.length === 1 ? '' : 's'} on what you just did. Anything you miss comes back in your reviews.`));
    items.push(...quiz.map((it) => ({ ...it, tag: it.tag ?? 'Check yourself' })));
  }
  return { kind: 'lesson', title: f.lesson.title, items, lessonId, unitId: f.unit.id };
}

export function unitTestSession(p: Progress, unitId: string, rng: Rng = Math.random): Session {
  const unit = findUnit(unitId)!;
  const pu = pathUnits(p.path).find((u) => u.unit.id === unitId);
  const lessons = pu?.lessons ?? unit.lessons;
  const own = shuffle(rng, lessons.flatMap((l) => lessonKeys(l))).slice(0, 12);
  const idx = unitIndex(unitId);
  const olderPool = learnedKeys(p, (id) => unitIndex(id) < idx);
  const older = pickReview(p, olderPool, 4, rng);
  const drills = [...new Set(lessons.flatMap((l) => l.steps.filter((s) => s.kind === 'drill').map((s) => (s as { drill: DrillId }).drill)))].slice(0, 3);

  const ownItems = own.map((k) => keyToItem(k, rng, `Module ${unit.number}`)).filter((x): x is SessionItem => !!x);
  const olderItems = older.map((k) => keyToItem(k, rng)).filter((x): x is SessionItem => !!x);
  const drillItems = drills.map((d) => ({ step: generate(d, rng), key: `drill:${d}`, tag: 'Fresh hand' }) as SessionItem);
  // interleave: every third question is an older or fresh one
  const mixed: SessionItem[] = [];
  const extra = [...olderItems, ...drillItems];
  ownItems.forEach((it, i) => {
    mixed.push(it);
    if (i % 2 === 1 && extra.length) mixed.push(extra.shift()!);
  });
  mixed.push(...extra);
  return {
    kind: 'unitTest',
    title: `Module ${unit.number} Final Test`,
    items: [
      banner(`Module ${unit.number} Final Test`, `Everything from **${unit.title}**, with a few questions from earlier modules mixed back in. Score ${Math.round(PASS_MARK * 100)}% to open the next module. Retake it as often as you like.`),
      ...mixed,
    ],
    unitId,
    passMark: PASS_MARK,
  };
}

export type Difficulty = 'easy' | 'medium' | 'hard';

const EASY_DRILLS: DrillId[] = ['hcp', 'balanced', 'tricksNeeded'];

export function roundSession(p: Progress, count: number, diff: Difficulty, rng: Rng = Math.random): Session {
  const drills = learnedDrills(p).filter((d) => (diff === 'easy' ? EASY_DRILLS.includes(d) : diff === 'medium' ? true : !EASY_DRILLS.includes(d)));
  const usable = drills.length ? drills : EASY_DRILLS;
  const authored = learnedKeys(p, diff === 'easy' ? (id) => unitIndex(id) < 4 : undefined);
  const items: SessionItem[] = [];
  const authoredPick = pickReview(p, authored, Math.ceil(count / 2), rng);
  for (const k of authoredPick) {
    const it = keyToItem(k, rng);
    if (it) items.push(it);
  }
  while (items.length < count) {
    const d = usable[Math.floor(rng() * usable.length)];
    items.push({ step: generate(d, rng), key: `drill:${d}`, tag: 'Fresh hand' });
  }
  return { kind: 'round', title: 'Quick Round', items: shuffle(rng, items).slice(0, count) };
}

export function dailySession(p: Progress): Session {
  const day = today();
  const seed = Number(day.replace(/-/g, ''));
  const rng = makeRng(seed);
  const hard = learnedDrills(p).filter((d) => !EASY_DRILLS.includes(d));
  const pool: DrillId[] = hard.length >= 2 ? hard : ['hcp', 'tricksNeeded', 'balanced', 'opening', 'score'];
  const items: SessionItem[] = [];
  for (let i = 0; i < 10; i++) {
    const d = pool[i % pool.length];
    items.push({ step: generate(d, rng), key: `drill:${d}`, tag: 'Daily challenge' });
  }
  return { kind: 'daily', title: 'Daily Challenge', items: shuffle(rng, items) };
}

export function reviewSession(p: Progress, rng: Rng = Math.random): Session {
  const keys = dueKeys(p).slice(0, 15);
  const items = keys.map((k) => keyToItem(k, rng, 'Review')).filter((x): x is SessionItem => !!x);
  return { kind: 'review', title: 'Review', items };
}

export function drillSession(drill: DrillId, count = 10, rng: Rng = Math.random): Session {
  const items: SessionItem[] = [];
  for (let i = 0; i < count; i++) items.push({ step: generate(drill, rng), key: `drill:${drill}` });
  return { kind: 'drill', title: 'Drill', items, drill };
}

export function dueCount(p: Progress): number {
  return dueKeys(p).length;
}

export type { Question };

/** Test out of a unit you haven't reached: same as its Final Test, passing marks the unit complete. */
export function testOutSession(p: Progress, unitId: string, rng: Rng = Math.random): Session {
  const s = unitTestSession(p, unitId, rng);
  const unit = findUnit(unitId)!;
  s.items[0] = banner(`Test out of Module ${unit.number}`, `Already know **${unit.title}**? Score ${Math.round(PASS_MARK * 100)}% and the whole module is marked complete, so you can jump ahead. Miss it and nothing is lost.`);
  return { ...s, kind: 'testOut', title: `Test out: Module ${unit.number}` };
}

/**
 * Placement quiz: two recap questions per unit, easiest unit first.
 * You're placed at the first unit where you miss a question.
 */
export function placementSession(rng: Rng = Math.random): Session {
  const items: SessionItem[] = [banner('Placement quiz', "Let's find where you should start. Questions get harder as you go. Guess if you're not sure, and tap the X whenever you've had enough: we'll place you based on what you've answered.")];
  const unitOf: (string | null)[] = [null];
  for (const u of units.slice(0, 10)) {
    const core = u.lessons.filter((l) => l.core);
    const src = core.length ? core : u.lessons.slice(0, 2);
    // take the final (recap) question from up to two lessons spread across the unit
    const picks = [src[0], src[src.length - 1]].filter((l, i, a) => l && a.indexOf(l) === i);
    const keys: string[] = [];
    for (const l of picks) {
      const qs = lessonKeys(l).filter((k) => {
        const st = stepForKey(k)?.step;
        return st && st.kind !== 'pickcard';
      });
      if (qs.length) keys.push(qs[qs.length - 1 - Math.floor(rng() * Math.min(2, qs.length))]);
    }
    for (const k of keys.slice(0, 2)) {
      const it = keyToItem(k, rng, `Module ${u.number}`);
      if (it) {
        items.push(it);
        unitOf.push(u.id);
      }
    }
  }
  return { kind: 'placement', title: 'Placement quiz', items, unitOf };
}
