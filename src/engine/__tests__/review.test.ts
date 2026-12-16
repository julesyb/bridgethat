import { describe, expect, it } from 'vitest';
import { dealHands, makeRng, sideOf } from '../cards';
import { auctionOver, robotCall, toCall, type Auction } from '../auction';
import { freshDeal, setupFromAuction } from '../setup';
import { botCard, isOver, newPlay, playCard, type PlayState } from '../play';
import { explainReview, reviewDecision, tricksCost, type DecisionReview } from '../coach';
import type { Card } from '../cards';
import type { PlaySetup } from '../setup';
import { replayHand, reviewAuction } from '../review';

describe('learn from your hands', () => {
  it("reviews each of South's calls and matches the coach when South bid like the coach", () => {
    const deal = dealHands(makeRng(7));
    let a: Auction = { dealer: 'N', calls: [] };
    while (!auctionOver(a)) a = { ...a, calls: [...a.calls, robotCall(deal[toCall(a)], a)] };
    const r = reviewAuction(deal.S, a);
    expect(r.length).toBe(a.calls.filter((_, i) => ['N', 'E', 'S', 'W'][i % 4] === 'S').length);
    expect(r.every((x) => x.mine === x.coach)).toBe(true);
    expect(r.every((x) => x.why.length > 0)).toBe(true);
  });

  it('replays a logged hand to the same final position', () => {
    for (let seed = 1; seed < 30; seed++) {
      const f = { ...freshDeal(1), deal: dealHands(makeRng(seed)) };
      let a: Auction = { dealer: 'N', calls: [] };
      while (!auctionOver(a)) a = { ...a, calls: [...a.calls, robotCall(f.deal[toCall(a)], a)] };
      const setup = setupFromAuction(f, a);
      if (!setup) continue;
      let st = newPlay(setup.deal, setup.strain, setup.declarer!);
      while (!isOver(st)) st = playCard(st, botCard(st));
      const cards = st.tricks.flatMap((t) => t.cards.map((c) => c.card));
      const back = replayHand({ date: '2026-12-02', setup, cards, score: 0 });
      expect(back.final.declarerTricks).toBe(st.declarerTricks);
      expect(back.decisions.length).toBe(back.defending ? 13 : 26);
      return;
    }
  });

  it("collects South's own cards when defending", () => {
    const deal = dealHands(makeRng(3));
    const setup: PlaySetup = { deal, level: 3, strain: 'NT', vul: false, declarer: 'E' };
    let st = newPlay(deal, 'NT', 'E');
    while (!isOver(st)) st = playCard(st, botCard(st));
    const cards = st.tricks.flatMap((t) => t.cards.map((x) => x.card));
    const back = replayHand({ date: '2026-12-02', setup, cards, score: 0 });
    expect(back.defending).toBe(true);
    expect(back.final.declarerTricks).toBe(st.declarerTricks);
    expect(back.decisions.length).toBe(13);
    expect(back.decisions.every((d) => d.before.turn === 'S')).toBe(true);
  });
});

const card = (s: string): Card => ({ suit: s[0] as Card['suit'], rank: '23456789TJQKA'.indexOf(s[1]) + 2 });
const cardsOf = (...xs: string[]) => xs.map(card);

describe('defender reviews', () => {
  // East declares notrump with 7 tricks in. South is on lead in a two-card ending.
  // Cashing the ♥A drops North's ♥K, and South's ♥2 then wins the last trick: declarer takes no more.
  // Leading the ♥2 lets North's ♥K win, but North must then lead the ♠2 to East's ♠A: declarer takes one more.
  const position = (): PlayState => ({
    hands: { S: cardsOf('HA', 'H2'), N: cardsOf('HK', 'S2'), E: cardsOf('H3', 'SA'), W: cardsOf('D2', 'D3') },
    trump: null,
    declarer: 'E',
    leader: 'S',
    turn: 'S',
    trick: [],
    tricks: [],
    declarerTricks: 7,
    defenderTricks: 4,
  });

  it('flags a defender card that lets declarer take more tricks', () => {
    const r = reviewDecision({ before: position(), card: card('H2') })!;
    expect(r.defending).toBe(true);
    expect(r.bestTotal).toBe(7);
    expect(r.afterTotal).toBe(8);
    expect(tricksCost(r)).toBe(1);
    expect(r.better).toEqual(card('HA'));
    expect(explainReview(r, 9)).toBe('Trick 1: you played ♥2. The ♥A would have held declarer to 7 tricks; the ♥2 let them take 8.');
  });

  it('does not flag the best defensive card', () => {
    const r = reviewDecision({ before: position(), card: card('HA') })!;
    expect(r.defending).toBe(true);
    expect(tricksCost(r)).toBe(0);
    expect(r.better).toBeUndefined();
  });

  it('says when the card let the contract make', () => {
    const r: DecisionReview = { trickIndex: 8, seat: 'S', card: card('H7'), bestTotal: 8, afterTotal: 9, better: card('HA'), defending: true };
    expect(explainReview(r, 9)).toBe(
      'Trick 9: you played ♥7. The ♥A would have held declarer to 8 tricks; the ♥7 let them take 9. That was the difference between beating the contract and letting it make.',
    );
  });

  it('keeps the declarer reviews as they were', () => {
    const r: DecisionReview = { trickIndex: 3, seat: 'S', card: card('S2'), bestTotal: 10, afterTotal: 9 };
    expect(tricksCost(r)).toBe(1);
    expect(explainReview(r, 10)).toContain('cost a trick');
  });
});

describe('hands played from any seat', () => {
  it('turns a hand so the player sits South, and it replays the same', async () => {
    const { asSouth } = await import('../review');
    const { seatAt } = await import('../auction');
    for (let seed = 1; seed < 20; seed++) {
      const f = { ...freshDeal(1), deal: dealHands(makeRng(seed)) };
      let a: Auction = { dealer: 'E', calls: [] };
      while (!auctionOver(a)) a = { ...a, calls: [...a.calls, robotCall(f.deal[toCall(a)], a)] };
      const setup = setupFromAuction(f, a);
      if (!setup) continue;
      let st = newPlay(setup.deal, setup.strain, setup.declarer!);
      while (!isOver(st)) st = playCard(st, botCard(st));
      const cards = st.tricks.flatMap((tr) => tr.cards.map((pc) => pc.card));
      for (const you of ['W', 'N', 'E'] as const) {
        const turned = asSouth(setup, you);
        expect(turned.deal.S).toEqual(setup.deal[you]);
        expect(turned.vul).toBe(setup.vul);
        // the player's own calls are South's now
        const mine = a.calls.filter((_, i) => seatAt(a, i) === you);
        expect(turned.auction!.calls.filter((_, i) => seatAt(turned.auction!, i) === 'S')).toEqual(mine);
        // your side declares in the turned hand exactly when it did at the table
        expect(sideOf(turned.declarer!) === 'NS').toBe(sideOf(setup.declarer!) === sideOf(you));
        const back = replayHand({ date: '2026-12-16', setup: turned, cards, score: 0 });
        expect(back.final.declarerTricks).toBe(st.declarerTricks);
      }
      expect(asSouth(setup, 'S')).toBe(setup);
    }
  });

  it('counts trumps out from declarer\'s two hands when East-West declare', async () => {
    const { liveCount } = await import('../coach');
    const deal = dealHands(makeRng(3));
    const st = newPlay(deal, 'S', 'E');
    const theirs = [...deal.N, ...deal.S].filter((c) => c.suit === 'S').length;
    expect(liveCount(st, 4).trumpsOut).toBe(theirs);
  });
});
