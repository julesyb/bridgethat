import { dealTable, emptyTable, finishAuction, robotMove, seatToAct, startTable, type Table } from '../table';
import { auctionOver } from '../../engine/auction';
import { isOver } from '../../engine/play';
import { roundOver } from '../../engine/scorePad';
import { robotCall } from '../../engine/auction';
import { chicagoDeal } from '../../engine/chicago';
import type { SeatMap } from '../seating';

const robots: SeatMap = { N: null, E: null, S: null, W: null };

/** Robots in every seat play one hand to the end (or pass it out, which deals the next one). */
function playHand(t: Table): Table {
  let cur = t;
  const hand = cur.hand;
  for (let i = 0; i < 400; i++) {
    if (cur.phase === 'auction' && cur.auction && auctionOver(cur.auction)) {
      cur = finishAuction(cur)!;
      if (cur.hand !== hand) return cur; // passed out: the next deal is on the table
      continue;
    }
    if (cur.phase === 'play' && cur.play && isOver(cur.play)) return cur;
    if (!seatToAct(cur)) break;
    cur = robotMove(cur)!;
  }
  return cur;
}

describe('live table: score sheet', () => {
  it('Chicago: four deals with the round dealer and vulnerability, written once each, then a new round', () => {
    let t = startTable(emptyTable('e'), robots, 'chicago');
    expect(t.score?.mode).toBe('chicago');
    for (let k = 0; k < 4; k++) {
      // a passed-out deal is dealt again by the same dealer, so keep going until this deal is played
      while (true) {
        expect(t.auction!.dealer).toBe(chicagoDeal(k).dealer);
        expect(t.fresh!.vul).toBe(chicagoDeal(k).vul);
        const before = t.score!.rows!.length;
        const next = playHand(t);
        if (next.phase === 'play') {
          expect(next.score!.rows!.length).toBe(before + 1);
          t = next;
          break;
        }
        expect(next.score!.rows!.length).toBe(before);
        t = next;
      }
      if (k < 3) t = dealTable(t, robots);
    }
    expect(roundOver(t.score!)).toBe(true);
    const { we, they } = t.score!;
    expect(we + they).toBe(t.score!.rows!.reduce((n, r) => n + r.we + r.they, 0));
    // the next deal starts a fresh round
    t = dealTable(t, robots);
    expect(t.score!.rows).toEqual([]);
    expect(t.auction!.dealer).toBe('N');
  });

  it('rubber: plays on until a side has two games, then starts a new rubber', () => {
    let t = startTable(emptyTable('e'), robots, 'rubber');
    for (let i = 0; i < 60 && !roundOver(t.score!); i++) {
      t = playHand(t);
      if (t.phase === 'play' && !roundOver(t.score!)) t = dealTable(t, robots);
    }
    const g = t.score!.games!;
    expect(Math.max(g.NS, g.EW)).toBe(2);
    t = dealTable(t, robots);
    expect(t.score!.games).toEqual({ NS: 0, EW: 0 });
    expect(t.score!.rows).toEqual([]);
  });

  it('a table without a score sheet has none after dealing', () => {
    const t = dealTable(emptyTable('e'), robots);
    expect(t.score).toBeUndefined();
  });
});

describe('live table: bidding system', () => {
  it("the computer players bid the host's system", () => {
    // find an opening where Standard and Acol differ (a balanced 12-14 is 1NT in Acol, a suit in Standard)
    for (let i = 0; i < 200; i++) {
      const t = startTable(emptyTable('e' + i), robots, 'chicago', 'acol');
      const s = startTable(emptyTable('e' + i), robots, 'chicago', 'standard');
      const same = { ...s, fresh: t.fresh, auction: t.auction };
      const a = robotMove(t)!.auction!.calls[0];
      const b = robotMove(same)!.auction!.calls[0];
      expect(t.system).toBe('acol');
      if (a !== b) {
        expect(a).toBe(robotCall(t.fresh!.deal[t.auction!.dealer], t.auction!, 'acol'));
        return;
      }
    }
    throw new Error('no deal where the systems differ');
  });
});
