import { applyCall, applyPlay, comeBack, controllerOf, stepOut, markSlow, replaceWithRobot, waitingOn, dealTable, emptyTable, finishAuction, isNewer, robotMove, seatToAct, ROBOT, type Table } from '../table';
import { toCall } from '../../engine/auction';
import { legalCards } from '../../engine/play';
import { dealHands, makeRng, type Seat } from '../../engine/cards';
import type { Player, SeatMap } from '../seating';

const player = (id: string, host = false): Player => ({ id, name: id, host, joinedAt: 0 });
const seats = (m: Partial<Record<Seat, string>>): SeatMap => ({
  N: m.N ? player(m.N) : null,
  E: m.E ? player(m.E) : null,
  S: m.S ? player(m.S, true) : null,
  W: m.W ? player(m.W) : null,
});
const fresh = (board: number) => ({ deal: dealHands(makeRng(board * 101)), board });

/** Run robots, and pass for any person, until the auction ends. */
function passItOut(t: Table, pass: (seat: Seat) => string, robotsPass = false): Table {
  let cur = t;
  while (seatToAct(cur)) {
    const seat = seatToAct(cur)!;
    cur = controllerOf(cur, seat) === ROBOT && !robotsPass ? robotMove(cur)! : applyCall(cur, seat, 'P', pass(seat))!;
  }
  return cur;
}

describe('live table: auction', () => {
  const t0 = dealTable(emptyTable('e1'), seats({ S: 'host', W: 'amy' }), fresh(1)); // board 1: North deals

  it('opens the auction with the board dealer', () => {
    expect(t0.phase).toBe('auction');
    expect(t0.auction).toEqual({ dealer: 'N', calls: [] });
    expect(t0.hand).toBe(1);
  });

  it('accepts a call only from the person in that seat, on their turn, when legal', () => {
    const t1 = robotMove(t0)!; // North is a robot
    expect(t1.auction!.calls).toHaveLength(1);
    expect(robotMove(t1)).not.toBeNull(); // East is a robot too
    const t2 = robotMove(t1)!;
    expect(toCall(t2.auction!)).toBe('S');
    expect(applyCall(t2, 'S', 'P', 'amy')).toBeNull(); // not amy's seat
    expect(applyCall(t2, 'W', 'P', 'amy')).toBeNull(); // not West's turn
    expect(applyCall(t2, 'S', '8NT', 'host')).toBeNull(); // not a call
    const t3 = applyCall(t2, 'S', 'P', 'host')!;
    expect(t3.rev).toBe(t2.rev + 1);
    expect(robotMove(t3)).toBeNull(); // West is a person
  });

  it('deals the next board when all four pass', () => {
    const allPass = passItOut(dealTable(emptyTable('e1'), seats({ S: 'host', E: 'a', W: 'b', N: 'c' }), fresh(3)), (s) => ({ S: 'host', E: 'a', W: 'b', N: 'c' })[s]);
    const next = finishAuction(allPass)!;
    expect(next.phase).toBe('auction');
    expect(next.fresh!.board).toBe(4);
    expect(next.hand).toBe(2);
  });

  it('starts the play with the contract that was bid, any seat declaring', () => {
    // board 2: East deals, a robot opens 1 spade and everyone passes; East declares
    let t = dealTable(emptyTable('e1'), seats({ S: 'host' }), fresh(2));
    t = applyCall(t, 'E', '1S', ROBOT)!;
    t = passItOut(t, (s) => (s === 'S' ? 'host' : ROBOT), true);
    expect(finishAuction(t)).toBeTruthy();
    const played = finishAuction(t)!;
    expect(played.phase).toBe('play');
    expect(played.setup).toMatchObject({ declarer: 'E', level: 1, strain: 'S' });
    expect(played.play!.turn).toBe('S'); // the opening lead is South's
    expect(controllerOf(played, 'W')).toBe(ROBOT);
  });
});

describe('live table: who plays which seat', () => {
  const playing = (declarer: Seat, m: Partial<Record<Seat, string>>): Table => ({
    ...emptyTable('e'),
    phase: 'play',
    seats: seats(m),
    setup: { deal: fresh(1).deal, level: 3, strain: 'NT', vul: false, declarer },
    play: null,
  });

  it('declarer plays dummy, as at a real table', () => {
    expect(controllerOf(playing('S', { S: 'host' }), 'N')).toBe('host');
    expect(controllerOf(playing('S', { S: 'host', N: 'amy' }), 'N')).toBe('host'); // amy is dummy: South plays her cards
    expect(controllerOf(playing('N', { S: 'host', N: 'amy' }), 'S')).toBe('amy'); // and the other way round
    expect(controllerOf(playing('E', { S: 'host' }), 'N')).toBe(ROBOT);
    expect(controllerOf(playing('S', { S: 'host', N: 'amy' }), 'S')).toBe('host');
  });

  it("a robot declarer plays an empty dummy; a guest declarer plays theirs", () => {
    expect(controllerOf(playing('N', { S: 'host' }), 'S')).toBe('host'); // the host sits in dummy's seat
    expect(controllerOf(playing('E', { S: 'host' }), 'W')).toBe(ROBOT);
    expect(controllerOf(playing('E', { S: 'host', E: 'amy' }), 'W')).toBe('amy');
  });

  it('robots play a whole hand through to the end, refusing cards out of turn', () => {
    let t = dealTable(emptyTable('e'), seats({}), fresh(2));
    t = applyCall(t, 'E', '3NT', ROBOT)!;
    t = passItOut(t, () => ROBOT);
    const p = finishAuction(t)!;
    expect(p.phase).toBe('play');
    const wrong = (['N', 'E', 'S', 'W'] as Seat[]).find((s) => s !== p.play!.turn)!;
    expect(applyPlay(p, wrong, p.play!.hands[wrong][0], ROBOT)).toBeNull();
    let cur = p;
    for (let i = 0; i < 52; i++) cur = robotMove(cur)!;
    expect(cur.play!.tricks).toHaveLength(13);
    expect(seatToAct(cur)).toBeNull();
    expect(robotMove(cur)).toBeNull();
  });

  it('accepts a legal card from the seat owner only', () => {
    let t = dealTable(emptyTable('e'), seats({ S: 'host', E: 'amy', W: 'bob', N: 'cat' }), fresh(7));
    t = passItOut(t, (s) => ({ S: 'host', E: 'amy', W: 'bob', N: 'cat' })[s]);
    // nobody bid: try a hand where someone opens instead
    expect(finishAuction(t)!.phase).toBe('auction');
    let u = dealTable(emptyTable('e'), seats({ S: 'host', E: 'amy', W: 'bob', N: 'cat' }), fresh(7));
    const ids: Record<Seat, string> = { S: 'host', E: 'amy', W: 'bob', N: 'cat' };
    u = applyCall(u, toCall(u.auction!), '1NT', ids[toCall(u.auction!)])!;
    u = passItOut(u, (s) => ids[s]);
    const p = finishAuction(u)!;
    expect(p.phase).toBe('play');
    const turn = p.play!.turn;
    const card = legalCards(p.play!.hands[turn], [])[0];
    expect(applyPlay(p, turn, card, 'someone else')).toBeNull();
    expect(applyPlay(p, turn, card, ids[turn])!.play!.trick).toHaveLength(1);
  });
});

describe('live table: guests keep the newest table', () => {
  it('takes a higher revision or a new host session, never an older one', () => {
    const a = { ...emptyTable('one'), rev: 5 };
    expect(isNewer(null, a)).toBe(true);
    expect(isNewer(a, { ...a, rev: 6 })).toBe(true);
    expect(isNewer(a, { ...a, rev: 5 })).toBe(false);
    expect(isNewer(a, { ...a, rev: 4 })).toBe(false);
    expect(isNewer(a, { ...emptyTable('two'), rev: 1 })).toBe(true);
  });
});

describe('live table: a friend who keeps the table waiting', () => {
  // board 4: West deals, so amy is first to call
  const t0 = dealTable(emptyTable('e1'), seats({ S: 'host', W: 'amy', E: 'bob' }), fresh(4));

  it('knows who it is waiting for', () => {
    expect(seatToAct(t0)).toBe('W');
    expect(waitingOn(t0)).toBe('amy');
    expect(waitingOn(applyCall(t0, 'W', 'P', 'amy')!)).toBeNull(); // North is the computer
  });

  it('offers the computer only once the clock has run out, and only to the others at the table', () => {
    expect(replaceWithRobot(t0, 'amy', 'host')).toBeNull(); // not slow yet
    expect(markSlow(t0, 'bob')).toBeNull(); // not bob's turn
    const slow = markSlow(t0, 'amy')!;
    expect(slow.slow).toBe('amy');
    expect(markSlow(slow, 'amy')).toBeNull(); // already marked
    expect(replaceWithRobot(slow, 'amy', 'amy')).toBeNull();
    expect(replaceWithRobot(slow, 'amy', 'stranger')).toBeNull();
    expect(replaceWithRobot(slow, 'bob', 'host')).toBeNull();
  });

  it('forgets the offer when they act after all', () => {
    const acted = applyCall(markSlow(t0, 'amy')!, 'W', 'P', 'amy')!;
    expect(acted.slow).toBeNull();
    expect(replaceWithRobot(acted, 'amy', 'host')).toBeNull();
  });

  it('lets the computer play their seat until they take it back', () => {
    const gone = replaceWithRobot(markSlow(t0, 'amy')!, 'amy', 'bob')!;
    expect(gone.away).toEqual(['amy']);
    expect(gone.seats!.W!.id).toBe('amy'); // the seat is still theirs
    expect(controllerOf(gone, 'W')).toBe(ROBOT);
    expect(applyCall(gone, 'W', 'P', 'amy')).toBeNull();
    const moved = robotMove(gone)!;
    expect(moved.auction!.calls).toHaveLength(1);
    expect(comeBack(moved, 'bob')).toBeNull();
    const back = comeBack(moved, 'amy')!;
    expect(back.away).toEqual([]);
    expect(controllerOf(back, 'W')).toBe('amy');
  });

  it('puts the computer in at once for a guest who leaves, but never for the host or a stranger', () => {
    const left = stepOut(t0, 'amy')!;
    expect(left.away).toEqual(['amy']);
    expect(waitingOn(left)).toBeNull();
    expect(robotMove(left)).not.toBeNull();
    expect(stepOut(left, 'amy')).toBeNull(); // already out
    expect(stepOut(t0, 'host')).toBeNull();
    expect(stepOut(t0, 'stranger')).toBeNull();
    expect(stepOut(emptyTable('e1'), 'amy')).toBeNull(); // nothing to step out of in the waiting room
    expect(stepOut(markSlow(t0, 'amy')!, 'amy')!.slow).toBeNull();
    expect(stepOut(markSlow(t0, 'amy')!, 'bob')!.slow).toBe('amy');
    expect(comeBack(left, 'amy')!.away).toEqual([]);
  });

  it('keeps the computer in for the next hand while they sit there, and forgets them once they leave', () => {
    const gone = replaceWithRobot(markSlow(t0, 'amy')!, 'amy', 'host')!;
    expect(dealTable(gone, gone.seats!, fresh(5)).away).toEqual(['amy']);
    expect(dealTable(gone, seats({ S: 'host', E: 'bob' }), fresh(5)).away).toEqual([]);
  });

  it('gives a replaced declarer\'s hands to their partner at the table, as when the computer declares', () => {
    const all = { S: 'host', W: 'amy', N: 'cat', E: 'bob' } as Record<Seat, string>;
    let cur = dealTable(emptyTable('e1'), seats(all), fresh(1));
    cur = applyCall(cur, 'N', '1NT', 'cat')!;
    cur = finishAuction(passItOut(cur, (s) => all[s]))!;
    expect(cur.setup!.declarer).toBe('N');
    expect(waitingOn(cur)).toBe('bob'); // East leads
    cur = applyPlay(cur, 'E', legalCards(cur.play!.hands.E, cur.play!.trick)[0], 'bob')!;
    expect(waitingOn(cur)).toBe('cat'); // declarer plays dummy
    cur = replaceWithRobot(markSlow(cur, 'cat')!, 'cat', 'host')!;
    expect(controllerOf(cur, 'S')).toBe('host');
    expect(controllerOf(cur, 'N')).toBe('host');
  });
});
