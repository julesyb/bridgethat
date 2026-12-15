import { describe, expect, it } from 'vitest';
import { addPlayed, newSession, roundOver } from '../scorePad';
import { honorsIn, newRubber, rubberPad, rubberScore } from '../rubber';

describe('rubber', () => {
  it('puts a part-score below the line and gives no bonus for it', () => {
    const r = rubberScore({ level: 2, strain: 'H', doubled: 0 }, 9, 'S', newRubber());
    expect(r.points).toBe(90); // 60 below, 30 above
    expect(r.state.parts.NS).toBe(60);
    expect(r.state.games.NS).toBe(0);
  });
  it('makes game from two part-scores and wipes both sides', () => {
    let r = newRubber();
    r = rubberScore({ level: 2, strain: 'H', doubled: 0 }, 8, 'S', r).state;
    r = rubberScore({ level: 1, strain: 'NT', doubled: 0 }, 7, 'E', r).state;
    const g = rubberScore({ level: 2, strain: 'C', doubled: 0 }, 8, 'N', r);
    expect(g.points).toBe(40);
    expect(g.state.games).toEqual({ NS: 1, EW: 0 });
    expect(g.state.parts).toEqual({ NS: 0, EW: 0 });
  });
  it('pays 700 for two games to none and 500 for two to one', () => {
    const game = { level: 3, strain: 'NT' as const, doubled: 0 as const };
    let s = newSession('rubber');
    s = addPlayed(s, 1, { ...game, declarer: 'S', vul: false }, 9);
    expect(s.we).toBe(100);
    expect(roundOver(s)).toBe(false);
    const two = addPlayed(s, 2, { ...game, declarer: 'N', vul: true }, 9);
    expect(two.we).toBe(100 + 100 + 700);
    expect(roundOver(two)).toBe(true);
    let t = addPlayed(s, 2, { ...game, declarer: 'E', vul: false }, 9);
    t = addPlayed(t, 3, { ...game, declarer: 'W', vul: true }, 9);
    expect(t.they).toBe(100 + 100 + 500);
    expect(roundOver(t)).toBe(true);
  });
  it('scores undertricks by whether the declaring side has a game', () => {
    let s = newSession('rubber');
    s = addPlayed(s, 1, { level: 3, strain: 'NT', doubled: 0, declarer: 'S', vul: false }, 9);
    s = addPlayed(s, 2, { level: 4, strain: 'S', doubled: 0, declarer: 'S', vul: true }, 8);
    expect(s.they).toBe(200);
    s = addPlayed(s, 3, { level: 4, strain: 'S', doubled: 0, declarer: 'E', vul: false }, 8);
    expect(s.we).toBe(100 + 100);
  });
});

describe('honors', () => {
  const card = (suit: 'S' | 'H' | 'D' | 'C', rank: number) => ({ suit, rank });
  const fill = (n: number) => Array.from({ length: n }, (_, i) => card('C', 2 + (i % 8)));
  it('scores 100 for four top trumps, 150 for five, 150 for four aces at notrump', () => {
    const four = { N: fill(13), E: [...[14, 13, 12, 10].map((r) => card('S', r)), ...fill(9)], S: [card('S', 11), ...fill(12)], W: fill(13) };
    expect(honorsIn(four, 'S')).toEqual({ side: 'EW', seat: 'E', points: 100 });
    expect(honorsIn(four, 'H')).toBeNull();
    const five = { ...four, E: [...[14, 13, 12, 11, 10].map((r) => card('S', r)), ...fill(8)], S: fill(13) };
    expect(honorsIn(five, 'S')?.points).toBe(150);
    const aces = { ...four, S: [card('S', 14), card('H', 14), card('D', 14), card('C', 14), ...fill(9)], E: fill(13) };
    expect(honorsIn(aces, 'NT')).toEqual({ side: 'NS', seat: 'S', points: 150 });
  });
  it('goes to the side that held them, even defending, and does not count towards game', () => {
    const deal = { N: fill(13), E: [...[14, 13, 12, 10].map((r) => card('S', r)), ...fill(9)], S: fill(13), W: fill(13) };
    const s = addPlayed(newSession('rubber'), 1, { level: 2, strain: 'S', declarer: 'S', vul: false, deal }, 8);
    expect(s.rows![0]).toMatchObject({ we: 60, they: 100 });
    expect(s.parts).toEqual({ NS: 60, EW: 0 });
    expect(addPlayed(newSession('chicago'), 1, { level: 2, strain: 'S', declarer: 'S', vul: false, deal }, 8).rows![0].they).toBe(0);
  });
});

describe('rubber pad: above and below the line', () => {
  it('splits a rubber the way a paper pad does', () => {
    let s = newSession('rubber');
    s = addPlayed(s, 1, { level: 2, strain: 'H', doubled: 0, declarer: 'S', vul: false }, 9); // 60 below, 30 above
    s = addPlayed(s, 2, { level: 4, strain: 'S', doubled: 0, declarer: 'E', vul: false }, 7); // 3 down: 150 above for us
    s = addPlayed(s, 3, { level: 1, strain: 'NT', doubled: 1, declarer: 'N', vul: false }, 7); // 80 below: game. 50 insult above
    s = addPlayed(s, 4, { level: 6, strain: 'C', doubled: 0, declarer: 'S', vul: true }, 12); // 120 below, 750 slam + 700 rubber
    const pad = rubberPad(s.rows!);
    expect(pad.games.map((g) => g.map((e) => [e.side, e.points]))).toEqual([[['NS', 60], ['NS', 80]], [['NS', 120]]]);
    expect(pad.above.map((e) => [e.side, e.kind, e.points])).toEqual([
      ['NS', 'over', 30], ['NS', 'down', 150], ['NS', 'insult', 50], ['NS', 'slam', 750], ['NS', 'rubber', 700],
    ]);
    const sum = (side: 'NS' | 'EW') => [...pad.above, ...pad.games.flat()].filter((e) => e.side === side).reduce((n, e) => n + e.points, 0);
    expect(sum('NS')).toBe(s.we);
    expect(sum('EW')).toBe(s.they);
  });
});
