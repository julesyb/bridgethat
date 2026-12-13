// progress.tsx loads React Native storage; sessions only need its date helpers
vi.mock('../progress', () => ({
  today: () => '2026-12-12',
  dayOffset: () => '2026-12-12',
}));

import { lessonSession, unitTestSession, placementSession } from '../session';
import { findLesson } from '../content/curriculum';
import { units } from '../content/index';
import { DRILL_FOCUS } from '../content/types';
import { generate } from '../engine/drills';
import { makeRng, parseHand, hcp, isBalanced, lengths } from '../engine/cards';
import type { Progress } from '../progress';

const fresh = { lessons: {}, unitTests: {}, items: {}, path: 'deep' } as unknown as Progress;

describe('skill lessons: learn a little, do a lot', () => {
  it('Learn steps come first and the Do reps are hands at the table', () => {
    const s = lessonSession(fresh, 'u04-majors', makeRng(1));
    expect(s.skill).toBe('Open 1♥ or 1♠ with five');
    const phases = s.items.map((it) => it.phase);
    expect(phases).toEqual(['learn', 'learn', 'do', 'do', 'do', 'do', 'do', 'do', 'do', 'do']);
    // Learn is its own page with the rule in large type, not a note beside the table
    for (const it of s.items.filter((x) => x.phase === 'learn')) expect(it.onTable).toBe(false);
    for (const it of s.items.filter((x) => x.phase === 'do')) {
      expect(it.step.kind).toBe('bid');
      expect(it.onTable).toBe(true);
      expect(it.key).toBe('drill:opening');
    }
  });

  it('every Module 4 lesson is a skill lesson', () => {
    const u4 = units.find((u) => u.id === 'u04')!;
    for (const l of u4.lessons) expect(l.skill, l.id).toBeTruthy();
  });

  it('the Module 4 test has a full set of questions from fresh hands', () => {
    const s = unitTestSession(fresh, 'u04', makeRng(2));
    expect(s.items.filter((it) => it.step.kind !== 'teach').length).toBeGreaterThanOrEqual(12);
  });

  it('placement still asks about Module 4', () => {
    const s = placementSession(makeRng(3));
    expect(s.unitOf!.filter((u) => u === 'u04').length).toBe(2);
  });

  it('unknown lessons are not skill lessons by accident', () => {
    expect(findLesson('u01-take-your-seat')!.lesson.skill).toBeUndefined();
  });
});

describe('opening drills, one skill at a time', () => {
  const rng = makeRng(42);
  const many = (focus: string, n = 40) => Array.from({ length: n }, () => generate('opening', rng, focus));

  it('every focus deals without failing', () => {
    for (const f of DRILL_FOCUS.opening!) expect(() => many(f, 30), f).not.toThrow();
  });

  it('open or pass deals 8-14 HCP and answers with the rule', () => {
    for (const q of many('openOrPass')) {
      if (q.kind !== 'mcq') throw new Error('mcq expected');
      const p = hcp(parseHand(q.hand!));
      expect(p).toBeGreaterThanOrEqual(8);
      expect(p).toBeLessThanOrEqual(14);
      if (p >= 12) expect(q.answer).toBe(0);
      if (p <= 9) expect(q.answer).toBe(1);
    }
  });

  it('1NT drill: 1NT exactly when 15-17 and balanced', () => {
    for (const q of many('oneNT')) {
      if (q.kind !== 'bid') throw new Error('bid expected');
      const h = parseHand(q.hand);
      expect(q.answer === '1NT').toBe(isBalanced(h) && hcp(h) >= 15 && hcp(h) <= 17);
    }
  });

  it('fourth seat: the Rule of 15', () => {
    for (const q of many('fourthSeat')) {
      if (q.kind !== 'bid') throw new Error('bid expected');
      const h = parseHand(q.hand);
      expect(q.answer !== 'P').toBe(hcp(h) + lengths(h).S >= 15);
      expect(q.auction?.calls).toEqual(['P', 'P', 'P', '?']);
    }
  });

  it('weak twos open at two, preempts at two or three', () => {
    for (const q of many('weakTwo')) if (q.kind === 'bid') expect(q.answer).toMatch(/^[12][SHDC]$/);
    for (const q of many('preempt')) if (q.kind === 'bid') expect(q.answer).toMatch(/^[23][SHDC]$/);
  });
});
