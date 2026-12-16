import { applyClaim, dealTable, emptyTable, finishAuction, robotMove, seatToAct, startTable, ROBOT, type Table } from '../table';
import { auctionOver } from '../../engine/auction';
import { sideOf } from '../../engine/cards';
import { canClaimAll } from '../../engine/coach';
import { isOver } from '../../engine/play';
import type { SeatMap } from '../seating';

const robots: SeatMap = { N: null, E: null, S: null, W: null };

/** Robots play until declarer's side is on lead with only sure winners left; null if the hand never gets there. */
function toClaim(t: Table): Table | null {
  let cur = t;
  for (let i = 0; i < 400; i++) {
    if (cur.phase === 'auction' && cur.auction && auctionOver(cur.auction)) {
      const next = finishAuction(cur)!;
      if (next.phase !== 'play') return null;
      cur = next;
      continue;
    }
    if (cur.phase === 'play' && cur.play) {
      if (isOver(cur.play)) return null;
      const seat = seatToAct(cur)!;
      if (sideOf(seat) === sideOf(cur.play.declarer) && canClaimAll(cur.play)) return cur;
    }
    cur = robotMove(cur)!;
  }
  return null;
}

describe('live table: claim', () => {
  it('plays the hand out and writes it on the sheet, only for whoever plays declarer\'s cards', () => {
    let found: Table | null = null;
    let t = startTable(emptyTable('c'), robots, 'chicago');
    for (let k = 0; k < 40 && !found; k++) {
      found = toClaim(t);
      t = dealTable(t, robots);
    }
    expect(found).not.toBeNull();
    const at = found!;
    // someone who doesn't play declarer's cards can't claim
    expect(applyClaim(at, 'someone-else')).toBeNull();
    const done = applyClaim(at, ROBOT)!;
    expect(isOver(done.play!)).toBe(true);
    // every trick left went to declarer
    const left = 13 - at.play!.tricks.length;
    expect(done.play!.declarerTricks).toBe(at.play!.declarerTricks + left);
    expect(done.score!.rows!.length).toBe(at.score!.rows!.length + 1);
    // and a finished hand can't be claimed again
    expect(applyClaim(done, ROBOT)).toBeNull();
  });

  it('refuses a claim before every card left is a winner', () => {
    const t = startTable(emptyTable('d'), robots, 'chicago');
    expect(applyClaim(t, ROBOT)).toBeNull();
  });
});
