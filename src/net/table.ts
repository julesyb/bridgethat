/**
 * The state of a live table and the rules for changing it. Pure, so the host's device and the tests run the same code.
 * The host holds the one true Table: guests send calls and cards, the host checks and applies them,
 * runs the robots for empty seats, and sends each player their own view of it (viewFor) after each change.
 */
import { auctionOver, legalCalls, robotCall, suitsShown, toCall, type Auction, type Call } from '../engine/auction';
import { partnerOf, sameCard, sideOf, SEATS, type Card, type Deal, type Seat } from '../engine/cards';
import { canClaimAll, playOutClaim } from '../engine/coach';
import { isOver, legalCards, newPlay, playCard, type PlayState } from '../engine/play';
import { robotCard, type Level } from '../engine/robots';
import type { BiddingSystem } from '../engine/bidding';
import { dealerOf, freshDeal, setupFromAuction, type FreshDeal, type PlaySetup } from '../engine/setup';
import { chicagoFresh } from '../engine/chicago';
import { rubberFresh } from '../engine/rubber';
import { addPassedOut, addPlayed, dealsPlayed, newSession, roundOver, type Session } from '../engine/scorePad';
import type { SeatMap } from './seating';

/** The controller of a seat with nobody in it. */
export const ROBOT = 'robot';
export const ROBOT_LEVEL: Level = 'intermediate';

/** How long a friend may sit on their turn before the others are offered the computer in their place. */
export const SLOW_AFTER_MS = 5 * 60 * 1000;

/** How long a friend whose connection has gone may keep the table waiting before the computer steps in for them. */
export const ABSENT_AFTER_MS = 60 * 1000;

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
  /** the player who has not acted for SLOW_AFTER_MS on their turn: the others may put the computer in their place */
  slow?: string | null;
  /** players the computer is playing for, until they take their seat back */
  away?: string[];
  /** the score sheet, Chicago or rubber, kept by the host like the rest of the table; a table from before it existed has none */
  score?: Session;
  /** the host's bidding system: the computer players bid it, and everyone's hints and meanings read it */
  system?: BiddingSystem;
}

/** The two ways a table keeps score with friends, as against the computer. */
export type RoomGame = 'chicago' | 'rubber';

export const emptyTable = (epoch: string): Table => ({ epoch, rev: 0, hand: 0, phase: 'lobby', seats: null, fresh: null, auction: null, setup: null, play: null });

export const nextBoard = (board: number) => (board % 16) + 1;

const bump = (t: Table, change: Partial<Table>): Table => ({ ...t, ...change, rev: t.rev + 1 });

/** The next deal for a score sheet: Chicago's dealer and vulnerability for its place in the round, or the rubber's. */
export function freshFor(score: Session): FreshDeal {
  if (score.mode === 'rubber') return rubberFresh(score.hands, (score.rows ?? []).length + 1, score.games ?? { NS: 0, EW: 0 });
  return chicagoFresh(dealsPlayed(score));
}

/** Start the game: the first deal, with a fresh score sheet for the chosen game. */
export function startTable(t: Table, seats: SeatMap, game: RoomGame, system: BiddingSystem = 'standard'): Table {
  return dealTable({ ...t, score: newSession(game), system }, seats);
}

/** Deal a new hand and open the auction. A finished Chicago round or rubber starts a new one. */
export function dealTable(t: Table, seats: SeatMap, given?: FreshDeal): Table {
  // anyone who has left the table is forgotten; someone the computer plays for stays that way until they say they're back
  const here = (id: string) => (['N', 'E', 'S', 'W'] as Seat[]).some((s) => seats[s]?.id === id);
  const score = t.score && roundOver(t.score) ? newSession(t.score.mode) : t.score;
  const fresh = given ?? (score ? freshFor(score) : freshDeal(t.fresh ? nextBoard(t.fresh.board) : undefined));
  return bump(t, { phase: 'auction', hand: t.hand + 1, seats, fresh, ...(score ? { score } : {}), auction: { dealer: dealerOf(fresh), calls: [] }, setup: null, play: null, slow: null, away: (t.away ?? []).filter(here) });
}

/**
 * Who plays a seat: a player id, or ROBOT.
 * Each player calls and plays for their own seat. Dummy is played by the person sitting there;
 * an empty dummy seat is played by declarer's player, or by the robot when declarer is a robot.
 */
export function controllerOf(t: Table, seat: Seat): string {
  const at = (s: Seat) => {
    const id = t.seats?.[s]?.id;
    return id && !t.away?.includes(id) ? id : null;
  };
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
  return bump(t, { slow: null, auction: { ...t.auction, calls: [...t.auction.calls, call] } });
}

/** A card from `from` for `seat`; null if it isn't theirs to play, not their turn, or not legal. */
export function applyPlay(t: Table, seat: Seat, card: Card, from: string): Table | null {
  if (t.phase !== 'play' || !t.play || seatToAct(t) !== seat || controllerOf(t, seat) !== from) return null;
  if (!legalCards(t.play.hands[seat], t.play.trick).some((c) => sameCard(c, card))) return null;
  const play = playCard(t.play, card);
  // the last card of the hand: the host writes it on the score sheet, once, for everyone
  const score = t.score && isOver(play) && t.setup && t.fresh ? addPlayed(t.score, t.fresh.board, { ...t.setup, deal: t.fresh.deal }, play.declarerTricks) : t.score;
  return bump(t, { slow: null, play, ...(score ? { score } : {}) });
}

/**
 * Declarer (or whoever plays declarer's cards) claims the rest. The host only lets it through when every card
 * declarer's side holds is a sure winner, then plays the hand out and writes it on the score sheet like a last card.
 */
export function applyClaim(t: Table, from: string): Table | null {
  if (t.phase !== 'play' || !t.play || isOver(t.play)) return null;
  const seat = seatToAct(t);
  if (!seat || controllerOf(t, seat) !== from || sideOf(seat) !== sideOf(t.play.declarer) || !canClaimAll(t.play)) return null;
  const play = playOutClaim(t.play);
  const score = t.score && t.setup && t.fresh ? addPlayed(t.score, t.fresh.board, { ...t.setup, deal: t.fresh.deal }, play.declarerTricks) : t.score;
  return bump(t, { slow: null, play, ...(score ? { score } : {}) });
}

/** After the last pass: play the contract, or deal the next board if all four passed. */
export function finishAuction(t: Table): Table | null {
  if (t.phase !== 'auction' || !t.auction || !t.fresh || !t.seats || !auctionOver(t.auction)) return null;
  const s = setupFromAuction(t.fresh, t.auction);
  // all four passed: at Chicago the same dealer deals again, at rubber the deal moves on (the sheet knows which)
  if (!s) return dealTable({ ...t, ...(t.score ? { score: addPassedOut(t.score, t.fresh.board) } : {}) }, t.seats);
  return bump(t, { phase: 'play', setup: s, play: newPlay(s.deal, s.strain, s.declarer ?? 'S', { level: s.level, ...(s.auction ? { shown: suitsShown(s.auction, t.system ?? 'standard') } : {}) }) });
}

/** The robot's call or card when an empty seat is to act; null otherwise. */
export function robotMove(t: Table, level: Level = ROBOT_LEVEL): Table | null {
  const seat = seatToAct(t);
  if (!seat || controllerOf(t, seat) !== ROBOT) return null;
  if (t.phase === 'auction') return applyCall(t, seat, robotCall(t.fresh!.deal[seat], t.auction!, t.system ?? 'standard'), ROBOT);
  return applyPlay(t, seat, robotCard(t.play!, level), ROBOT);
}

/** Whether `id` sits at this table. */
const seated = (t: Table, id: string) => !!t.seats && (['N', 'E', 'S', 'W'] as Seat[]).some((s) => t.seats![s]?.id === id);

/** The person the table is waiting for; null when it is the computer's turn or nobody's. */
export function waitingOn(t: Table): string | null {
  const seat = seatToAct(t);
  const who = seat ? controllerOf(t, seat) : ROBOT;
  return who === ROBOT ? null : who;
}

/** The host's clock ran out on `id`'s turn: everyone else is offered the computer in their place. */
export function markSlow(t: Table, id: string): Table | null {
  if (waitingOn(t) !== id || t.slow === id) return null;
  return bump(t, { slow: id });
}

/** `from`, a player at the table, puts the computer in for the slow player `id`. Nobody replaces themselves this way. */
export function replaceWithRobot(t: Table, id: string, from: string): Table | null {
  if (t.slow !== id || waitingOn(t) !== id || from === id || !seated(t, from) || t.away?.includes(from)) return null;
  return bump(t, { slow: null, away: [...(t.away ?? []), id] });
}

/** A guest has left the table (or their connection has been gone too long): the computer plays their seat from now on. */
export function stepOut(t: Table, id: string): Table | null {
  if (t.phase === 'lobby' || !seated(t, id) || t.seats?.S?.id === id || t.away?.includes(id)) return null;
  return bump(t, { slow: t.slow === id ? null : t.slow, away: [...(t.away ?? []), id] });
}

/** A player the computer was playing for takes their seat back. */
export function comeBack(t: Table, id: string): Table | null {
  if (!t.away?.includes(id)) return null;
  return bump(t, { slow: null, away: t.away.filter((x) => x !== id) });
}

/** Whether a guest should take a Table the host sent over the one it has. */
export const isNewer = (mine: Table | null, incoming: Table) => !mine || incoming.epoch !== mine.epoch || incoming.rev > mine.rev;

/** A card nobody at the table may see: it keeps a hand's size, so the table can show the right number of backs. */
export const HIDDEN: Card = { suit: 'S', rank: 0 };

/**
 * The hands player `id` may see, as at a real table: their own, any hand they play from (as declarer they play
 * dummy; if the computer declares and they are dummy, they play both), and dummy once the opening lead is made.
 * Once the last card is played everyone sees all four, for the review. Someone without a seat sees no hand.
 */
export function seenBy(t: Table, id: string | null): Seat[] {
  if (t.phase === 'play' && t.play && isOver(t.play)) return SEATS;
  const seen = new Set<Seat>(id ? SEATS.filter((s) => t.seats?.[s]?.id === id) : []);
  if (t.phase === 'play' && t.play && t.setup) {
    const dummy = partnerOf(t.setup.declarer ?? 'S');
    const down = t.play.tricks.length > 0 || t.play.trick.length > 0;
    if (id) for (const s of SEATS) if (controllerOf(t, s) === id && (s !== dummy || down)) seen.add(s);
    if (down) seen.add(dummy);
  }
  return SEATS.filter((s) => seen.has(s));
}

/**
 * The table as player `id` gets it: every card they may not see is HIDDEN. The host sends each player only this,
 * so nobody's device ever holds another player's cards.
 */
export function viewFor(t: Table, id: string | null): Table {
  const seen = seenBy(t, id);
  if (seen.length === 4) return t;
  const mask = (d: Deal): Deal => Object.fromEntries(SEATS.map((s) => [s, seen.includes(s) ? d[s] : d[s].map(() => HIDDEN)])) as Deal;
  return {
    ...t,
    fresh: t.fresh && { ...t.fresh, deal: mask(t.fresh.deal) },
    setup: t.setup && { ...t.setup, deal: mask(t.setup.deal) },
    play: t.play && { ...t.play, hands: mask(t.play.hands) },
  };
}

/** A position seen during the play, with the full deal put back in (known once the hand is over), for the review. */
export function withHands(before: PlayState, deal: Deal): PlayState {
  const gone = [...before.tricks.flatMap((tr) => tr.cards), ...before.trick].map((pc) => pc.card);
  return { ...before, hands: Object.fromEntries(SEATS.map((s) => [s, deal[s].filter((c) => !gone.some((g) => sameCard(g, c)))])) as Deal };
}
