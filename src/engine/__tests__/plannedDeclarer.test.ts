/**
 * Hard and Expert declarers plan by simulation from trick one (robots.ts, plannedCard).
 */
import { describe, it, expect } from 'vitest';
import { parseHand, makeRng, sideOf, type Deal } from '../cards';
import { newPlay, playCard, botCard, isOver, type PlayState } from '../play';
import { robotCard, distinctCards } from '../robots';

const deal = (n: string, e: string, s: string, w: string): Deal => ({ N: parseHand(n), E: parseHand(e), S: parseHand(s), W: parseHand(w) });

describe('distinct cards', () => {
  it('touching cards count once, and so do cards with only played cards between them', () => {
    const d = deal('432.432.2.AK5432', 'QJT9.QJT.JT9.QJ9', 'AK5.AK5.AKQ54.76', '876.9876.8763.T8');
    const st = { ...newPlay(d, 'NT', 'S'), turn: 'S' as const, leader: 'S' as const };
    const picks = distinctCards(st, st.hands.S).map((c) => `${c.suit}${c.rank}`);
    // spades A K 5: A-K touch; hearts the same; diamonds AKQ touch, 5-4 touch; clubs 7-6 touch
    expect(picks.sort()).toEqual(['C6', 'D12', 'D4', 'H13', 'H5', 'S13', 'S5'].sort());
  });
});

describe('a declarer who plans', () => {
  // 5NT: dummy's clubs run only if declarer ducks a round first, as dummy has no other entry
  const d = deal('432.432.2.AK5432', 'QJT9.QJT.JT9.QJ9', 'AK5.AK5.AKQ54.76', '876.9876.8763.T8');
  const playOut = (declarerCard: (st: PlayState) => ReturnType<typeof botCard>) => {
    let st = newPlay(d, 'NT', 'S', { level: 5 });
    while (!isOver(st)) st = playCard(st, sideOf(st.turn) === sideOf(st.declarer) ? declarerCard(st) : botCard(st));
    return st.declarerTricks;
  };

  it('the standard robot cashes the clubs and goes down', () => {
    expect(playOut(botCard)).toBeLessThan(11);
  });

  it('the Hard robot ducks a club and makes it', () => {
    const rng = makeRng(1);
    expect(playOut((st) => robotCard(st, 'advanced', rng, () => 0))).toBeGreaterThanOrEqual(11);
  });

  it('the Expert robot too', () => {
    const rng = makeRng(2);
    expect(playOut((st) => robotCard(st, 'expert', rng, () => 0))).toBeGreaterThanOrEqual(11);
  });
});
