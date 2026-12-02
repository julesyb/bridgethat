/**
 * The state of a live table and the rules for changing it. Pure, so the host's device and the tests run the same code.
 * The host holds the one true Table: guests send calls and cards, the host checks and applies them,
 * runs the robots for empty seats, and sends the whole Table to everyone after each change.
 */
import { auctionOver, legalCalls, robotCall, toCall, type Auction, type Call } from '../engine/auction';
import { partnerOf, sameCard, type Card, type Seat } from '../engine/cards';
import { isOver, legalCards, newPlay, playCard, type PlayState } from '../engine/play';
import { robotCard, type Level } from '../engine/robots';
import { dealerFor, freshDeal, setupFromAuction, type FreshDeal, type PlaySetup } from '../engine/setup';
import type { SeatMap } from './seating';

/** The controller of a seat with nobody in it. */
export const ROBOT = 'robot';
export const ROBOT_LEVEL: Level = 'intermediate';

export type RoomSetup = Omit<PlaySetup, 'challenge'>;

export interface Table {
  /** one host session's table; a guest takes any table from a new epoch */
  epoch: string;
  /** goes up with every change, so a guest keeps only the newest */
  rev: number;
  /** hands dealt at this table so far */
  hand: number;
  phase: 'lobby' | 'auction' | 'play';
  seats: SeatMap | null;
  fresh: FreshDeal | null;
  auction: Auction | null;
  setup: RoomSetup | null;
  play: PlayState | null;
}

export const emptyTable = (epoch: string): Table => ({ epoch, rev: 0, hand: 0, phase: 'lobby', seats: null, fresh: null, auction: null, setup: null, play: null });

export const nextBoard = (board: number) => (board % 16) + 1;

const bump = (t: Table, change: Partial<Table>): Table => ({ ...t, ...change, rev: t.rev + 1 });

/** Deal a new hand and open the auction. */
export function dealTable(t: Table, seats: SeatMap, fresh: FreshDeal = freshDeal(t.fresh ? nextBoard(t.fresh.board) : undefined)): Table {
  return bump(t, { phase: 'auction', hand: t.hand + 1, seats, fresh, auction: { dealer: dealerFor(fresh.board), calls: [] }, setup: null, play: null });
}

/**
 * Who plays a seat: a player id, or ROBOT.
 * Each player calls and plays for their own seat. Dummy is played by the person sitting there;
 * an empty dummy seat is played by declarer's player, or by the robot when declarer is a robot.
 */
export function controllerOf(t: Table, seat: Seat): string {
  const at = (s: Seat) => t.seats?.[s]?.id ?? null;
  if (t.phase === 'play' && t.setup?.declarer) {
    // as at a real table, declarer plays dummy. When the computer is declarer and dummy is a person,
    // that person plays both hands, the same as when your computer partner declares against the computer.
    const declarer = t.setup.declarer;
    const dummy = partnerOf(declarer);
    if (seat === dummy || seat === declarer) return at(declarer) ?? at(dummy) ?? ROBOT;
  }
  return at(seat) ?? ROBOT;
}

/** The seat whose turn it is, during the auction or the play; null between them or when the hand is over. */
export function seatToAct(t: Table): Seat | null {
  if (t.phase === 'auction' && t.auction && !auctionOver(t.auction)) return toCall(t.auction);
  if (t.phase === 'play' && t.play && !isOver(t.play)) return t.play.turn;
  return null;
}

/** A call from `from` for `seat`; null if it isn't theirs to make, not their turn, or not legal. */
export function applyCall(t: Table, seat: Seat, call: Call, from: string): Table | null {
  if (t.phase !== 'auction' || !t.auction || seatToAct(t) !== seat || controllerOf(t, seat) !== from) return null;
  if (!legalCalls(t.auction).includes(call)) return null;
  return bump(t, { auction: { ...t.auction, calls: [...t.auction.calls, call] } });
}

/** A card from `from` for `seat`; null if it isn't theirs to play, not their turn, or not legal. */
export function applyPlay(t: Table, seat: Seat, card: Card, from: string): Table | null {
  if (t.phase !== 'play' || !t.play || seatToAct(t) !== seat || controllerOf(t, seat) !== from) return null;
  if (!legalCards(t.play.hands[seat], t.play.trick).some((c) => sameCard(c, card))) return null;
  return bump(t, { play: playCard(t.play, card) });
}

/** After the last pass: play the contract, or deal the next board if all four passed. */
export function finishAuction(t: Table): Table | null {
  if (t.phase !== 'auction' || !t.auction || !t.fresh || !t.seats || !auctionOver(t.auction)) return null;
  const s = setupFromAuction(t.fresh, t.auction);
  if (!s) return dealTable(t, t.seats);
  return bump(t, { phase: 'play', setup: s, play: newPlay(s.deal, s.strain, s.declarer ?? 'S') });
}

/** The robot's call or card when an empty seat is to act; null otherwise. */
export function robotMove(t: Table, level: Level = ROBOT_LEVEL): Table | null {
  const seat = seatToAct(t);
  if (!seat || controllerOf(t, seat) !== ROBOT) return null;
  if (t.phase === 'auction') return applyCall(t, seat, robotCall(t.fresh!.deal[seat], t.auction!), ROBOT);
  return applyPlay(t, seat, robotCard(t.play!, level), ROBOT);
}

/** Whether a guest should take a Table the host sent over the one it has. */
export const isNewer = (mine: Table | null, incoming: Table) => !mine || incoming.epoch !== mine.epoch || incoming.rev > mine.rev;
