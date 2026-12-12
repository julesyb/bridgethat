/** Applies a finished session to progress: spaced repetition, XP, lesson/unit completion, daily score. */
import type { Session } from './session';
import type { SessionResult } from './screens/Player';
import { addXp, type Progress } from './progress';
import { recordAnswer } from './srs';
import { PASS_MARK, findUnit } from './content/curriculum';
import { units } from './content/index';
import { t } from './i18n';

export interface Outcome {
  xp: number;
  pct: number;
  passed?: boolean;
  firstTime?: boolean;
  headline: string;
  sub: string;
}

export function applyResult(p0: Progress, s: Session, r: SessionResult): { p: Progress; outcome: Outcome } {
  let p = p0;
  for (const a of r.answers) if (a.key) p = recordAnswer(p, a.key, a.correct);
  const pct = r.total ? r.correct / r.total : 1;
  let xp = 0;
  let headline = t('outcome.round');
  let sub = t('outcome.right', { n: r.correct, total: r.total });
  let passed: boolean | undefined;
  let firstTime: boolean | undefined;

  switch (s.kind) {
    case 'lesson': {
      const id = s.lessonId!;
      const old = p.lessons[id];
      if (s.skill) {
        // a skill is earned by doing it: 80% of the Do reps right, or the lesson stays open with fresh hands
        passed = pct >= PASS_MARK;
        firstTime = passed && !old?.done;
        xp = r.correct * 5 + (firstTime ? 15 : passed ? 5 : 0);
        p = { ...p, lessons: { ...p.lessons, [id]: { done: !!old?.done || passed, best: Math.max(old?.best ?? 0, pct), attempts: (old?.attempts ?? 0) + 1 } } };
        headline = t(passed ? 'outcome.skillLearned' : 'outcome.skillNotYet');
        sub = passed
          ? t('outcome.skillSub', { skill: s.skill, n: r.correct, total: r.total })
          : t('outcome.skillNeed', { n: r.correct, total: r.total, need: Math.ceil(r.total * PASS_MARK) });
        break;
      }
      firstTime = !old?.done;
      xp = r.correct * 5 + (firstTime ? 15 : 5) + (pct === 1 ? 5 : 0);
      p = { ...p, lessons: { ...p.lessons, [id]: { done: true, best: Math.max(old?.best ?? 0, pct), attempts: (old?.attempts ?? 0) + 1 } } };
      headline = t(pct === 1 ? 'outcome.lessonAll' : 'outcome.lesson');
      sub = r.total ? t('outcome.lessonSub', { n: r.correct, total: r.total }) : t('outcome.lessonDone');
      break;
    }
    case 'unitTest': {
      const id = s.unitId!;
      const old = p.unitTests[id];
      passed = pct >= (s.passMark ?? PASS_MARK);
      firstTime = passed && !old?.passed;
      xp = r.correct * 4 + (firstTime ? 50 : passed ? 10 : 0);
      p = { ...p, unitTests: { ...p.unitTests, [id]: { passed: !!old?.passed || passed, best: Math.max(old?.best ?? 0, pct), attempts: (old?.attempts ?? 0) + 1 } } };
      headline = t(passed ? 'outcome.modulePassed' : 'outcome.notPassed');
      sub = passed
        ? t('outcome.nextOpen', { pct: Math.round(pct * 100) })
        : t('outcome.needPct', { pct: Math.round(pct * 100), need: Math.round((s.passMark ?? PASS_MARK) * 100) });
      break;
    }
    case 'testOut': {
      const id = s.unitId!;
      passed = pct >= (s.passMark ?? PASS_MARK);
      xp = r.correct * 3 + (passed ? 30 : 0);
      if (passed) p = completeUnits(p, [id]);
      const u = findUnit(id);
      headline = t(passed ? 'outcome.testedOut' : 'outcome.notTestedOut');
      sub = passed
        ? t('outcome.testedOutSub', { pct: Math.round(pct * 100), n: u?.number ?? '' })
        : t('outcome.notTestedOutSub', { pct: Math.round(pct * 100) });
      break;
    }
    case 'placement': {
      // walk units in order; placed at the first unit with a miss
      const perUnit = new Map<string, boolean>();
      r.answers.forEach((a, idx) => {
        const uid = s.unitOf?.[answerIndexToItem(s, idx)] ?? null;
        if (!uid) return;
        perUnit.set(uid, (perUnit.get(uid) ?? true) && a.correct);
      });
      const known: string[] = [];
      for (const u of units) {
        if (perUnit.get(u.id) === true) known.push(u.id);
        else break;
      }
      p = completeUnits(p, known);
      const start = units[known.length];
      xp = 10 + r.correct * 2;
      headline = t(known.length ? 'outcome.placed' : 'outcome.fromStart');
      sub = known.length
        ? t('outcome.placedSub', { n: known.length, start: start?.number ?? known.length, title: start?.title ?? t('outcome.advanced') })
        : t('outcome.fromStartSub');
      break;
    }
    case 'review':
      xp = r.correct * 3 + 5;
      headline = t('outcome.review');
      sub = t('outcome.reviewSub', { n: r.correct, total: r.total });
      break;
    default:
      xp = r.correct * 2 + 2;
      p = { ...p, rounds: { played: p.rounds.played + 1, best: Math.max(p.rounds.best, r.correct) } };
  }
  p = addXp(p, xp);
  return { p, outcome: { xp, pct, passed, firstTime, headline, sub } };
}

/** Answers only exist for question items; map answer n to its item index. */
function answerIndexToItem(s: Session, n: number): number {
  let seen = -1;
  for (let i = 0; i < s.items.length; i++) {
    if (s.items[i].step.kind !== 'teach') seen++;
    if (seen === n) return i;
  }
  return -1;
}

/** Mark every lesson in these units done and their Final Tests passed. */
export function completeUnits(p: Progress, unitIds: string[]): Progress {
  const lessons = { ...p.lessons };
  const unitTests = { ...p.unitTests };
  for (const id of unitIds) {
    const u = findUnit(id);
    if (!u) continue;
    for (const l of u.lessons) lessons[l.id] = { done: true, best: lessons[l.id]?.best ?? 0, attempts: lessons[l.id]?.attempts ?? 0 };
    unitTests[id] = { passed: true, best: Math.max(unitTests[id]?.best ?? 0, 0.8), attempts: unitTests[id]?.attempts ?? 0 };
  }
  return { ...p, lessons, unitTests };
}
