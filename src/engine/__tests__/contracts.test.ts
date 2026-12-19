import { describe, expect, it } from 'vitest';
import { bestContract, ContractStudy } from '../contracts';
import { duplicateScore } from '../scoring';
import { dealHands, makeRng } from '../cards';
import { ddTricks } from '../dds';
import { newPlay } from '../play';

const pts = (n: number, level: number, strain: 'C' | 'D' | 'H' | 'S' | 'NT') => duplicateScore({ level, strain, doubled: 0 }, n, false);

describe('bestContract', () => {
  it('prefers the game that makes, at its lowest level', () => {
    expect(bestContract({ S: 10, H: 11, NT: 9, C: 8, D: 6 }, pts)).toMatchObject({ level: 4, strain: 'H' });
    expect(bestContract({ S: 9, NT: 9 }, pts)).toMatchObject({ level: 3, strain: 'NT', points: 400 });
    expect(bestContract({ S: 12, NT: 11 }, pts)).toMatchObject({ level: 6, strain: 'S' });
  });
  it('only counts contracts that outbid theirs', () => {
    expect(bestContract({ H: 7, S: 9 }, pts, { level: 2, strain: 'S' })).toMatchObject({ level: 3, strain: 'S' });
    expect(bestContract({ H: 8, C: 8 }, pts, { level: 2, strain: 'D' })).toMatchObject({ level: 2, strain: 'H' });
    expect(bestContract({ H: 7 }, pts, { level: 2, strain: 'S' })).toBeNull();
  });
  it('is null when nothing makes', () => {
    expect(bestContract({ S: 6, H: 5, NT: null }, pts)).toBeNull();
  });
});

describe('ContractStudy', () => {
  it('agrees with a straight solve from whichever partner declares better', () => {
    const deal = dealHands(makeRng(11));
    const s = new ContractStudy(deal, 'S');
    while (!s.run(50));
    for (const strain of ['S', 'NT'] as const) {
      const south = ddTricks(newPlay(deal, strain, 'S'), 1e9)!;
      const north = ddTricks(newPlay(deal, strain, 'N'), 1e9)!;
      expect(s.tricks[strain]).toBe(Math.max(south, north));
      expect(s.by[strain]).toBe(south >= north ? 'S' : 'N');
    }
    expect(Object.keys(s.tricks)).toHaveLength(5);
  }, 120000);
  it('finds the better partner when the opening lead makes a difference', () => {
    // a deal where one partner as declarer takes more tricks than the other in some denomination
    for (let seed = 1; seed < 40; seed++) {
      const deal = dealHands(makeRng(seed));
      const diff = (['C', 'D', 'H', 'S', 'NT'] as const).find((st) => ddTricks(newPlay(deal, st, 'S'), 1e9) !== ddTricks(newPlay(deal, st, 'N'), 1e9));
      if (!diff) continue;
      const s = new ContractStudy(deal, 'S');
      while (!s.run(50));
      const south = ddTricks(newPlay(deal, diff, 'S'), 1e9)!;
      const north = ddTricks(newPlay(deal, diff, 'N'), 1e9)!;
      expect(s.tricks[diff]).toBe(Math.max(south, north));
      expect(s.by[diff]).toBe(south > north ? 'S' : 'N');
      return;
    }
    throw new Error('no deal where the declaring partner matters');
  }, 240000);
  it('keeps a known total for the seat that played it and still tries the partner', () => {
    const deal = dealHands(makeRng(11));
    const s = new ContractStudy(deal, 'S', { H: 0 });
    while (!s.run(50));
    expect(s.tricks.H).toBe(ddTricks(newPlay(deal, 'H', 'N'), 1e9));
  }, 120000);
  it('knows every denomination from its natural declarer before checking the partners', () => {
    const deal = dealHands(makeRng(11));
    const s = new ContractStudy(deal, 'S');
    while (!s.ready) s.run(50);
    expect(s.done).toBe(false);
    expect(Object.keys(s.tricks)).toHaveLength(5);
    // spades from the partner with more spades, no trumps from the partner with more points
    const spades = (seat: 'N' | 'S') => deal[seat].filter((c) => c.suit === 'S').length;
    const spadeSeat = spades('N') > spades('S') ? 'N' : 'S';
    expect(s.tricksFor('S', spadeSeat)).toBe(ddTricks(newPlay(deal, 'S', spadeSeat), 1e9));
    const early = { ...s.tricks };
    while (!s.run(50));
    // the check from the other side only ever adds tricks
    for (const st of ['C', 'D', 'H', 'S', 'NT'] as const) expect(s.tricks[st]!).toBeGreaterThanOrEqual(early[st]!);
  }, 120000);
  it('takes the preferred contract on a tie', () => {
    const pts = (n: number, level: number) => (n - 6) * 20 + (level >= 5 ? 300 : 0);
    expect(bestContract({ C: 8 }, pts)).toMatchObject({ level: 1, strain: 'C' });
    expect(bestContract({ C: 8 }, pts, undefined, { level: 2, strain: 'C' })).toMatchObject({ level: 2, strain: 'C', points: 40 });
    // a preference never beats more points
    expect(bestContract({ C: 11 }, pts, undefined, { level: 2, strain: 'C' })).toMatchObject({ level: 5, strain: 'C' });
  });
});
