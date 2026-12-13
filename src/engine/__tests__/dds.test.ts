import { makeRng, shuffle, fullDeck, sortHand, nextSeat, sideOf, dealHands, type Card, type Seat, type Suit } from '../cards';
import { ddTricks } from '../dds';
import { beats, newPlay, playCard, botCard, legalCards } from '../play';

/** Plain minimax, no pruning: slow but obviously correct. */
function brute(hands: Record<Seat, Card[]>, trump: Suit | null, decl: Seat, turn: Seat, trick: { seat: Seat; card: Card }[]): number {
  if (hands[turn].length === 0 && trick.length === 0) return 0;
  const led = trick[0]?.card.suit;
  const follow = led ? hands[turn].filter((c) => c.suit === led) : [];
  const legal = follow.length ? follow : hands[turn];
  const max = sideOf(turn) === sideOf(decl);
  let best = max ? -1 : 99;
  for (const c of legal) {
    const h = { ...hands, [turn]: hands[turn].filter((x) => x !== c) };
    const t = [...trick, { seat: turn, card: c }];
    let v: number;
    if (t.length === 4) {
      const w = t.reduce((b, p) => (beats(p.card, b.card, t[0].card.suit, trump) ? p : b));
      v = (sideOf(w.seat) === sideOf(decl) ? 1 : 0) + brute(h, trump, decl, w.seat, []);
    } else v = brute(h, trump, decl, nextSeat(turn), t);
    best = max ? Math.max(best, v) : Math.min(best, v);
  }
  return best;
}

describe('double-dummy solver', () => {
  it('matches brute force on 300 random endings', () => {
    const rng = makeRng(99);
    let checked = 0;
    for (let i = 0; i < 300; i++) {
      const n = 2 + (i % 3);
      const deck = shuffle(rng, fullDeck());
      const hands = { N: sortHand(deck.slice(0, n)), E: sortHand(deck.slice(n, 2 * n)), S: sortHand(deck.slice(2 * n, 3 * n)), W: sortHand(deck.slice(3 * n, 4 * n)) } as Record<Seat, Card[]>;
      const trump = ([null, 'S', 'H', 'D', 'C'] as const)[i % 5];
      const turn = (['N', 'E', 'S', 'W'] as Seat[])[i % 4];
      expect(ddTricks({ hands, trump, declarer: 'S', turn, trick: [] })).toBe(brute(hands, trump, 'S', turn, []));
      checked++;
    }
    expect(checked).toBe(300);
  });

  it('agrees with itself one card deeper: the value of a position is the best value its moves lead to', () => {
    const rng = makeRng(7);
    const strains = ['NT', 'S', 'H', 'D', 'C'] as const;
    for (let i = 0; i < 60; i++) {
      let st = newPlay(dealHands(rng), strains[i % 5], (['N', 'E', 'S', 'W'] as Seat[])[i % 4]);
      // play down to five to eight cards each, sometimes stopping in the middle of a trick
      while (st.tricks.length < 5 + (i % 4)) st = playCard(st, botCard(st));
      for (let k = 0; k < i % 3; k++) st = playCard(st, botCard(st));
      const declSide = sideOf(st.turn) === sideOf(st.declarer);
      const values = legalCards(st.hands[st.turn], st.trick).map((c) => {
        const next = playCard(st, c);
        return next.declarerTricks - st.declarerTricks + ddTricks(next)!;
      });
      expect(ddTricks(st)).toBe(declSide ? Math.max(...values) : Math.min(...values));
    }
  });
  it('solves a whole deal', () => {
    const rng = makeRng(1);
    dealHands(rng);
    const tricks = ddTricks(newPlay(dealHands(rng), 'S', 'S'), 20_000_000);
    expect(tricks).toBe(10);
  });
});
