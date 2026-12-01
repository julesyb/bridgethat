/** Applies a finished session to progress: spaced repetition, XP, lesson/unit completion, daily score. */
import type { Session } from './session';
import type { SessionResult } from './screens/Player';
import { addXp, today, type Progress } from './progress';
import { recordAnswer } from './srs';
import { PASS_MARK, findUnit } from './content/curriculum';
import { units } from './content/index';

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
  let headline = 'Round complete';
  let sub = `${r.correct} of ${r.total} right`;
  let passed: boolean | undefined;
  let firstTime: boolean | undefined;

  switch (s.kind) {
    case 'lesson': {
      const id = s.lessonId!;
      const old = p.lessons[id];
      firstTime = !old?.done;
      xp = r.correct * 5 + (firstTime ? 15 : 5) + (pct === 1 ? 5 : 0);
      p = { ...p, lessons: { ...p.lessons, [id]: { done: true, best: Math.max(old?.best ?? 0, pct), attempts: (old?.attempts ?? 0) + 1 } } };
      headline = pct === 1 ? 'Flawless lesson' : 'Lesson complete';
      sub = r.total ? `${r.correct} of ${r.total} right. Missed ones will come back in your reviews.` : 'Nicely done.';
      break;
    }
    case 'unitTest': {
      const id = s.unitId!;
      const old = p.unitTests[id];
      passed = pct >= (s.passMark ?? PASS_MARK);
      firstTime = passed && !old?.passed;
      xp = r.correct * 4 + (firstTime ? 50 : passed ? 10 : 0);
      p = { ...p, unitTests: { ...p.unitTests, [id]: { passed: !!old?.passed || passed, best: Math.max(old?.best ?? 0, pct), attempts: (old?.attempts ?? 0) + 1 } } };
      headline = passed ? 'Module passed' : 'Not yet';
      sub = passed
        ? `${Math.round(pct * 100)}%. The next module is open.`
        : `${Math.round(pct * 100)}%. You need ${Math.round((s.passMark ?? PASS_MARK) * 100)}%. The questions you missed are now in Review. Brush up and try again.`;
      break;
    }
    case 'testOut': {
      const id = s.unitId!;
      passed = pct >= (s.passMark ?? PASS_MARK);
      xp = r.correct * 3 + (passed ? 30 : 0);
      if (passed) p = completeUnits(p, [id]);
      const u = findUnit(id);
      headline = passed ? 'Tested out' : 'Not this time';
      sub = passed
        ? `${Math.round(pct * 100)}%. Module ${u?.number} is marked complete and the next module is open.`
        : `${Math.round(pct * 100)}%. No harm done: work through the lessons and you'll fly through them.`;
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
      headline = known.length ? 'You placed' : 'Fresh start';
      sub = known.length
        ? `You already know Modules 1 to ${known.length}. You will start at Module ${start?.number ?? known.length}: ${start?.title ?? "the advanced material"}. Earlier modules stay open for review.`
        : "You'll start at the very beginning, which is the best place to build strong habits. It moves quickly.";
      break;
    }
    case 'daily': {
      xp = r.correct * 4 + 10;
      p = { ...p, daily: { ...p.daily, [today()]: Math.max(p.daily[today()] ?? 0, r.correct) } };
      headline = 'Daily challenge done';
      sub = `${r.correct} / ${r.total}. A new set arrives tomorrow.`;
      break;
    }
    case 'review':
      xp = r.correct * 3 + 5;
      headline = 'Review complete';
      sub = `${r.correct} of ${r.total} remembered. Each right answer pushes that question further out.`;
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
