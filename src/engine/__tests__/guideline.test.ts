import { describe, expect, it } from 'vitest';
import { compare, guideFor, tierOf, type Guide } from '../guideline';
import type { Card, Deal, Suit } from '../cards';

const hand = (spec: Partial<Record<Suit, number[]>>): Card[] => (Object.entries(spec) as [Suit, number[]][]).flatMap(([suit, ranks]) => ranks.map((rank) => ({ suit, rank })));

describe('guideFor', () => {
  it('points to game in a major with 25 points and an 8-card fit', () => {
    const deal: Deal = {
      N: hand({ S: [14, 13, 5, 4], H: [14, 3, 2], D: [13, 3, 2], C: [4, 3, 2] }), // 14
      S: hand({ S: [12, 11, 3, 2], H: [13, 5, 4], D: [14, 5, 4], C: [12, 6, 5] }), // 12
      E: [],
      W: [],
    };
    expect(guideFor(deal, 'S')).toMatchObject({ points: 26, fit: { suit: 'S', cards: 8 }, tier: 'game', contract: { level: 4, strain: 'S' } });
  });
  it('points to 3NT for game without a major fit, and to nothing under 20 points', () => {
    const deal: Deal = {
      N: hand({ S: [14, 13, 5], H: [14, 3, 2], D: [13, 3, 2, 6], C: [4, 3, 2] }),
      S: hand({ S: [12, 11, 3], H: [13, 5, 4], D: [14, 5, 4, 7], C: [12, 6, 5] }),
      E: hand({ S: [2] }),
      W: hand({ S: [4] }),
    };
    expect(guideFor(deal, 'N').contract).toEqual({ level: 3, strain: 'NT' });
    expect(guideFor(deal, 'E')).toMatchObject({ tier: 'none', contract: null });
  });
  it('sorts contracts into tiers', () => {
    expect(tierOf(3, 'NT')).toBe('game');
    expect(tierOf(4, 'D')).toBe('part');
    expect(tierOf(5, 'C')).toBe('game');
    expect(tierOf(6, 'H')).toBe('slam');
  });
  it('calls a contract too high when it is above the guideline level', () => {
    const part: Guide = { points: 21, fit: { suit: 'C', cards: 9 }, tier: 'part', contract: { level: 2, strain: 'C' } };
    expect(compare(part, 2, 'C')).toBe('right');
    expect(compare(part, 1, 'NT')).toBe('right');
    expect(compare(part, 3, 'C')).toBe('high');
    expect(compare(part, 3, 'NT')).toBe('high');
    const game: Guide = { points: 27, fit: { suit: 'H', cards: 8 }, tier: 'game', contract: { level: 4, strain: 'H' } };
    expect(compare(game, 4, 'H')).toBe('right');
    expect(compare(game, 3, 'NT')).toBe('right');
    expect(compare(game, 5, 'H')).toBe('high');
    expect(compare(game, 2, 'H')).toBe('low');
  });
});
