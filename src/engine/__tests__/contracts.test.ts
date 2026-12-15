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
  it('agrees with a straight solve', () => {
    const deal = dealHands(makeRng(11));
    const s = new ContractStudy(deal, 'S');
    while (!s.run(50));
    expect(s.tricks.S).toBe(ddTricks(newPlay(deal, 'S', 'S'), 1e9));
    expect(Object.keys(s.tricks)).toHaveLength(5);
  }, 120000);
  it('takes the preferred contract on a tie', () => {
    const pts = (n: number, level: number) => (n - 6) * 20 + (level >= 5 ? 300 : 0);
    expect(bestContract({ C: 8 }, pts)).toMatchObject({ level: 1, strain: 'C' });
    expect(bestContract({ C: 8 }, pts, undefined, { level: 2, strain: 'C' })).toMatchObject({ level: 2, strain: 'C', points: 40 });
    // a preference never beats more points
    expect(bestContract({ C: 11 }, pts, undefined, { level: 2, strain: 'C' })).toMatchObject({ level: 5, strain: 'C' });
  });
});
