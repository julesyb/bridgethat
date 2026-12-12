import { describe, expect, it } from 'vitest';
import { generate } from '../drills';

function makeRng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Cards in one suit of a hand written "AKQ.JT9.876.5432" (spades first). */
const suitLen = (hand: string, idx: number) => (hand.split('.')[idx] === '-' ? 0 : hand.split('.')[idx].length);
const SYM = ['♠', '♥', '♦', '♣'];

describe('card counting drills', () => {
  it('trumps out: 13, less North-South trumps, less the trumps East-West have played', () => {
    const rng = makeRng(11);
    for (let i = 0; i < 200; i++) {
      const q = generate('trumpsOut', rng) as { prompt: string; answer: number; diagram: { N: string; S: string; contract: string } };
      const idx = SYM.findIndex((s) => q.diagram.contract.includes(s));
      const ours = suitLen(q.diagram.N, idx) + suitLen(q.diagram.S, idx);
      const rounds = q.prompt.split('\n').filter((l) => l.startsWith('Round'));
      const played = rounds.reduce((n, l) => n + (l.split(SYM[idx]).length - 1), 0);
      expect(q.answer).toBe(13 - ours - played);
      expect(q.answer).toBeGreaterThanOrEqual(0);
    }
  });

  it('after a show-out: the other defender holds the rest', () => {
    const rng = makeRng(12);
    for (let i = 0; i < 200; i++) {
      const q = generate('suitLeft', rng) as { prompt: string; answer: number; diagram: { N: string; S: string } };
      const rounds = q.prompt.split('\n').filter((l) => l.startsWith('Round'));
      const idx = SYM.findIndex((s) => rounds[0].includes(s));
      const ours = suitLen(q.diagram.N, idx) + suitLen(q.diagram.S, idx);
      // the last round shown is the show-out, so the short hand held one fewer than the rounds shown
      expect(rounds[rounds.length - 1]).toContain('shows out');
      expect(q.answer).toBe(13 - ours - (rounds.length - 1));
    }
  });

  it('their shape: the four suits add up to 13', () => {
    const rng = makeRng(13);
    for (let i = 0; i < 200; i++) {
      const q = generate('shape', rng) as { prompt: string; answer: number };
      const facts = q.prompt.split('\n').slice(0, 3);
      const shown = facts.map((f) => (f.includes('first round') ? 0 : f.includes('one round') ? 1 : Number(f.match(/followed to (\d+)/)![1])));
      expect(shown.reduce((a, b) => a + b, 0) + q.answer).toBe(13);
    }
  });

  it('their points: never negative, never more than the range allows', () => {
    const rng = makeRng(14);
    for (let i = 0; i < 200; i++) {
      const q = generate('pointsLeft', rng) as { answer: number };
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThanOrEqual(20);
    }
  });
});
