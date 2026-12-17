import { parseHand, parseCard, makeRng, dealHands, sameCard, SEATS, type Deal } from '../cards';
import { newPlay, playCard, botCard, isOver, legalCards, knownVoids, ruffSluffSuits } from '../play';
import { robotCard, sampleHidden, visibleSeats } from '../robots';
import { chooseContract } from '../bidding';

describe('declarer play: drawing trumps', () => {
  it("stops leading trumps once the defenders have none (counted from declarer's own cards)", () => {
    // N-S hold all thirteen spades: there is nothing to draw
    const deal = {
      N: parseHand('5432.Q32.K54.A54'),
      E: parseHand('-.T987.8765.KJT98'),
      S: parseHand('AKQJT9876.AK.A2.-'),
      W: parseHand('-.J654.QJT93.Q7632'),
    };
    const s = { ...newPlay(deal, 'S', 'S'), turn: 'S' as const, leader: 'S' as const };
    expect(botCard(s).suit).not.toBe('S');
  });

  it('draws trumps without the ace when the length is ours and no ruffs are needed', () => {
    const deal = {
      N: parseHand('432.543.K54.A654'),
      E: parseHand('A76.QJT9.QJT.QJT'),
      S: parseHand('KQJT9.AK2.A32.32'),
      W: parseHand('85.876.9876.K987'),
    };
    const s = { ...newPlay(deal, 'S', 'S'), turn: 'S' as const, leader: 'S' as const };
    expect(botCard(s)).toEqual(parseCard('SK')); // top of the sequence, to knock out the ace
  });
});

describe('ruff-sluffs', () => {
  // hearts are trumps; dummy (N) and declarer (S) are both void in clubs, and both show it at trick one
  const deal = {
    N: parseHand('AK32.Q32.AK5432.-'),
    E: parseHand('876.54.76.A65432'),
    S: parseHand('Q54.AKJT98.QJT9.-'),
    W: parseHand('JT9.76.8.KQJT987'),
  };
  let s = newPlay(deal, 'H', 'S');
  for (const c of ['CK', 'S2', 'C2', 'D9']) s = playCard(s, parseCard(c));

  it('knows the voids shown so far', () => {
    expect(s.turn).toBe('W');
    expect(knownVoids(s).S.has('C')).toBe(true);
    expect(ruffSluffSuits(s, 'W')).toEqual(new Set(['C']));
  });

  it("doesn't lead a suit both opponents are out of while they still have trumps", () => {
    expect(botCard(s).suit).not.toBe('C');
  });
});

describe('advanced robots: no peeking', () => {
  // a six-card ending reached by normal bot play
  function ending(seed: number) {
    const rng = makeRng(seed);
    const d = dealHands(rng);
    const c = chooseContract(d.N, d.S);
    let s = newPlay(d, c.strain, c.declarer);
    while (s.hands[s.turn].length > 6) s = playCard(s, botCard(s));
    return s;
  }

  it('samples hidden cards consistent with the voids shown, keeping visible hands', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const s = ending(seed);
      const seen = visibleSeats(s);
      const voids = knownVoids(s);
      const d = sampleHidden(s, makeRng(seed))!;
      for (const x of SEATS) {
        expect(d[x].length).toBe(s.hands[x].length);
        if (seen.includes(x)) expect(d[x]).toEqual(s.hands[x]);
        else d[x].forEach((c) => expect(voids[x].has(c.suit)).toBe(false));
      }
      const all = SEATS.flatMap((x) => d[x]);
      SEATS.flatMap((x) => s.hands[x]).forEach((c) => expect(all.some((k) => sameCard(k, c))).toBe(true));
    }
  });

  it("chooses the same card however the hidden cards actually lie", () => {
    for (let seed = 1; seed <= 10; seed++) {
      const s = ending(seed);
      if (legalCards(s.hands[s.turn], s.trick).length < 2) continue;
      // swap the two hidden hands' cards around, keeping sizes and shown voids
      const hidden = SEATS.filter((x) => !visibleSeats(s).includes(x));
      const alt = sampleHidden(s, makeRng(seed + 99))!;
      const moved = { ...s, hands: { ...s.hands, [hidden[0]]: alt[hidden[0]], [hidden[1]]: alt[hidden[1]] } as Deal };
      expect(robotCard(moved, 'advanced', makeRng(3))).toEqual(robotCard(s, 'advanced', makeRng(3)));
    }
  });

  it('plays out endings legally and quickly', () => {
    const rng = makeRng(5);
    let worst = 0;
    for (let t = 0; t < 8; t++) {
      const d = dealHands(rng);
      const c = chooseContract(d.N, d.S);
      let s = newPlay(d, c.strain, c.declarer);
      while (!isOver(s)) {
        const t0 = Date.now();
        const card = robotCard(s, 'advanced', rng);
        if (s.hands[s.turn].length <= 6) worst = Math.max(worst, Date.now() - t0);
        expect(legalCards(s.hands[s.turn], s.trick).some((x) => sameCard(x, card))).toBe(true);
        s = playCard(s, card);
      }
    }
    expect(worst).toBeLessThan(400); // typically a few ms; generous for slow CI machines
  }, 60_000); // whole hands: a Hard declarer simulates every card (up to 300 ms each), so the hand takes seconds
});
