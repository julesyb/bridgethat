/** Applies a finished session to progress: spaced repetition, XP, lesson/unit completion, daily score. */
import type { Session } from './session';
import type { SessionResult } from './screens/Player';
import { addXp, today, type Progress } from './progress';
import { recordAnswer } from './srs';
import { PASS_MARK } from './content/curriculum';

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
      headline = passed ? 'Unit passed' : 'Not yet';
      sub = passed
        ? `${Math.round(pct * 100)}%. The next unit is open.`
        : `${Math.round(pct * 100)}%. You need ${Math.round((s.passMark ?? PASS_MARK) * 100)}%. The questions you missed are now in Review. Brush up and try again.`;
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
