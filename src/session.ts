/** Builds practice sessions: lessons (with warm-up), unit final tests, quick rounds, daily challenge and review. */
import type { DrillId, DrillStep, Lesson, Step, TeachStep } from './content/types';
import { DRILL_IDS } from './content/types';
import { units } from './content/index';
import {
  findLesson, findUnit, isQuestion, TABLE_KINDS, lessonDone, lessonKeys, pathUnits, stepForKey, unitIndex, drillUnlocked, PASS_MARK,
} from './content/curriculum';
import { generate } from './engine/drills';
import { shuffle, type Rng } from './engine/cards';
import { dueKeys } from './srs';
import type { Progress } from './progress';
import { t } from './i18n';

export type SessionStep = Exclude<Step, { kind: 'drill' }>;

export interface SessionItem {
  step: SessionStep;
  /** SRS key for questions ("u02-hcp#4" or "drill:hcp"). */
  key?: string;
  /** Small label above the question, e.g. "Warm-up" or "From Module 2". */
  tag?: string;
  /** true = taught in-seat at the card table, coached; false = quiz, off the table. */
  onTable?: boolean;
  /** Skill lessons: the short Learn part, or the Do part (the reps that earn the skill). */
  phase?: 'learn' | 'do';
}

export type SessionKind = 'lesson' | 'unitTest' | 'testOut' | 'placement' | 'round' | 'review' | 'drill';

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
  /** Skill lessons: what the player can do once the lesson is passed. */
  skill?: string;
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
  return { step: f.step as SessionStep, key, tag: tag ?? t('session.fromModule', { n: f.unit.number }) };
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

function expandSteps(lessonId: string, steps: Step[], rng: Rng): SessionItem[] {
  const out: SessionItem[] = [];
  steps.forEach((s, i) => {
    if (s.kind === 'drill') {
      for (let k = 0; k < s.count; k++) out.push({ step: generate(s.drill, rng, s.focus), key: `drill:${s.drill}`, tag: t('session.freshHand') });
    } else out.push({ step: s, key: isQuestion(s) ? `${lessonId}#${i}` : undefined });
  });
  return out;
}

/** Drill steps (with their focus) in some lessons: where fresh hands for a test or placement come from. */
function drillSteps(lessons: Lesson[]): DrillStep[] {
  return lessons.flatMap((l) => l.steps.filter((s): s is DrillStep => s.kind === 'drill'));
}

const freshItem = (d: DrillStep, rng: Rng, tag?: string): SessionItem => ({ step: generate(d.drill, rng, d.focus), key: `drill:${d.drill}`, tag: tag ?? t('session.freshHand') });

/**
 * A skill lesson: Learn (at most two short steps at the table), then Do, in the order written, every hand you act on
 * at the table. No separate check: the Do reps are the check, and they earn the skill.
 */
function skillSession(lesson: Lesson, unitId: string, warm: SessionItem[], rng: Rng): Session {
  const items: SessionItem[] = warm.map((it) => ({ ...it, tag: t('session.warmUp') }));
  for (const it of expandSteps(lesson.id, lesson.steps, rng)) {
    const learn = it.step.kind === 'teach';
    // Learn is a plain page with the rule in large type; Do happens at the table
    const onTable = !learn && TABLE_KINDS.has(it.step.kind);
    items.push({ ...it, onTable, phase: learn ? 'learn' : 'do', tag: undefined });
  }
  return { kind: 'lesson', title: lesson.title, items, lessonId: lesson.id, unitId, skill: lesson.skill };
}

export function lessonSession(p: Progress, lessonId: string, rng: Rng = Math.random): Session {
  const f = findLesson(lessonId)!;
  const pool = learnedKeys(p).filter((k) => !k.startsWith(lessonId + '#'));
  const warm = pickReview(p, pool, 3, rng)
    .map((k) => keyToItem(k, rng, t('session.warmUp')))
    .filter((x): x is SessionItem => !!x)
    .slice(0, pool.length >= 6 ? 3 : 2);
  if (f.lesson.skill) return skillSession(f.lesson, f.unit.id, warm, rng);
  const items: SessionItem[] = [];
  if (warm.length) {
    items.push(banner(t('session.warmUp'), t('session.warmUpBody')));
    items.push(...warm);
  }
  // authored teach/table/bid/pickcard steps happen at the table; questions and fresh drill hands are the check
  const table: SessionItem[] = [];
  const quiz: SessionItem[] = [];
  for (const it of expandSteps(lessonId, f.lesson.steps, rng)) {
    if (TABLE_KINDS.has(it.step.kind) && !it.key?.startsWith('drill:')) table.push({ ...it, onTable: true });
    else quiz.push(it);
  }
  items.push(...table);
  if (quiz.length) {
    items.push(banner(t('session.check'), t(quiz.length === 1 ? 'session.checkBodyOne' : 'session.checkBody', { n: quiz.length })));
    items.push(...quiz.map((it) => ({ ...it, tag: it.tag ?? t('session.check') })));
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
  // one fresh hand per distinct drill and focus, so every skill in the unit is tested
  const seen = new Set<string>();
  const drills = shuffle(rng, drillSteps(lessons)).filter((d) => {
    const k = `${d.drill}:${d.focus ?? ''}`;
    return seen.has(k) ? false : (seen.add(k), true);
  });

  const ownItems = own.map((k) => keyToItem(k, rng, t('learn.module', { n: unit.number }))).filter((x): x is SessionItem => !!x);
  const olderItems = older.map((k) => keyToItem(k, rng)).filter((x): x is SessionItem => !!x);
  // units taught mostly with fresh hands have few written questions: fresh hands fill the test to 12
  const fill = Math.max(3, 12 - ownItems.length);
  const drillItems = drills.length ? Array.from({ length: fill }, (_, i) => freshItem(drills[i % drills.length], rng)) : [];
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
    title: t('session.finalTest', { n: unit.number }),
    items: [
      banner(t('session.finalTest', { n: unit.number }), t('session.finalTestBody', { title: unit.title, pct: Math.round(PASS_MARK * 100) })),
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
    items.push({ step: generate(d, rng), key: `drill:${d}`, tag: t('session.freshHand') });
  }
  return { kind: 'round', title: t('session.quickRound'), items: shuffle(rng, items).slice(0, count) };
}

export function reviewSession(p: Progress, rng: Rng = Math.random): Session {
  const keys = dueKeys(p).slice(0, 15);
  const items = keys.map((k) => keyToItem(k, rng, t('session.review'))).filter((x): x is SessionItem => !!x);
  return { kind: 'review', title: t('session.review'), items };
}

export function drillSession(drill: DrillId, count = 10, rng: Rng = Math.random): Session {
  const items: SessionItem[] = [];
  for (let i = 0; i < count; i++) items.push({ step: generate(drill, rng), key: `drill:${drill}` });
  return { kind: 'drill', title: t('session.drill'), items, drill };
}

export function dueCount(p: Progress): number {
  return dueKeys(p).length;
}


/** Test out of a unit you haven't reached: same as its Final Test, passing marks the unit complete. */
export function testOutSession(p: Progress, unitId: string, rng: Rng = Math.random): Session {
  const s = unitTestSession(p, unitId, rng);
  const unit = findUnit(unitId)!;
  s.items[0] = banner(t('session.testOutOf', { n: unit.number }), t('session.testOutBody', { title: unit.title, pct: Math.round(PASS_MARK * 100) }));
  return { ...s, kind: 'testOut', title: t('session.testOut', { n: unit.number }) };
}

/**
 * Placement quiz: two recap questions per unit, easiest unit first.
 * You're placed at the first unit where you miss a question.
 */
export function placementSession(rng: Rng = Math.random): Session {
  const items: SessionItem[] = [banner(t('session.placement'), t('session.placementBody'))];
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
    const picked = keys.slice(0, 2).map((k) => keyToItem(k, rng, t('learn.module', { n: u.number }))).filter((x): x is SessionItem => !!x);
    // skill lessons are taught with fresh hands: test those instead
    const fresh = drillSteps(picks);
    for (let k = 0; picked.length < 2 && k < fresh.length; k++) picked.push(freshItem(fresh[k], rng, t('learn.module', { n: u.number })));
    for (const it of picked) {
      items.push(it);
      unitOf.push(u.id);
    }
  }
  return { kind: 'placement', title: t('session.placement'), items, unitOf };
}
