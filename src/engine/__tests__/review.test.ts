import { describe, expect, it } from 'vitest';
import { dealHands, makeRng } from '../cards';
import { auctionOver, robotCall, toCall, type Auction } from '../auction';
import { freshDeal, setupFromAuction } from '../setup';
import { botCard, isOver, newPlay, playCard } from '../play';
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
      expect(back.decisions.length).toBe(back.defending ? 0 : 26);
      return;
    }
  });
});
