/** Deals for Play the computer: who declares, which contract, and vulnerability. */
import { dealHands, dealUntil, hcp, makeRng, sideOf, type Deal, type Seat, type Strain } from './cards';
import { contractOf, type Auction } from './auction';
import { chooseContract } from './bidding';
import type { Challenge } from './challenge';

export interface PlaySetup {
  deal: Deal;
  level: number;
  strain: Strain;
  /** whether declarer's side is vulnerable (changes the bonuses and penalties) */
  vul: boolean;
  /** who declares, after any turning of the table. South unless the opponents won the auction. */
  declarer?: Seat;
  doubled?: 0 | 1 | 2;
  /** the bidding that led here, with the seats as dealt (before any turning) */
  auction?: Auction;
  board?: number;
  /** set to the date for Today's hand */
  daily?: string;
  /** set when this deal came from a friend's challenge link */
  challenge?: Challenge;
}

/** Vulnerability derived from the cards, so a shared challenge deal is played at the same vulnerability. */
export function vulFor(deal: Deal): boolean {
  return deal.S.reduce((t, c) => t + c.rank, 0) % 2 === 0;
}

/** Turn the table halfway round so the declaring hand is South (you always sit South). */
/** Turn the deal halfway round: North's cards to South, East's to West. Used so a challenge link always has declarer in South. */
export function rotate(d: Deal): Deal {
  return { N: d.S, E: d.W, S: d.N, W: d.E };
}

function setupFor(raw: Deal): PlaySetup {
  const c = chooseContract(raw.N, raw.S);
  const deal = c.declarer === 'N' ? rotate(raw) : raw;
  return { deal, level: c.level, strain: c.strain, vul: vulFor(deal) };
}

/** Duplicate board cycle (docs/BRIDGE_RULES.md 9.2): dealer and vulnerability come from the board number. */
const VUL = ['None', 'NS', 'EW', 'Both', 'NS', 'EW', 'Both', 'None', 'EW', 'Both', 'None', 'NS', 'Both', 'None', 'NS', 'EW'];
export const dealerFor = (board: number): Seat => (['N', 'E', 'S', 'W'] as Seat[])[(board - 1) % 4];
export const vulnerability = (board: number) => VUL[(board - 1) % 16] as 'None' | 'NS' | 'EW' | 'Both';
export const isVulnerable = (board: number, side: 'NS' | 'EW') => ['Both', side].includes(vulnerability(board));

/** A new deal to be bid: the cards and the board number, nothing decided yet. */
export interface FreshDeal {
  deal: Deal;
  board: number;
  /** Chicago sets these by its own order; otherwise they follow the board number */
  dealer?: Seat;
  vul?: 'None' | 'NS' | 'EW' | 'Both';
}
export const dealerOf = (f: FreshDeal): Seat => f.dealer ?? dealerFor(f.board);
export const vulOf = (f: FreshDeal) => f.vul ?? vulnerability(f.board);
export function freshDeal(board: number = 1 + Math.floor(Math.random() * 16)): FreshDeal {
  return { deal: dealHands(Math.random), board };
}

/** Turn a finished auction into a hand to play, or null if all four passed. */
export function setupFromAuction(f: FreshDeal, a: Auction): PlaySetup | null {
  const c = contractOf(a);
  if (!c) return null;
  // seats never move: South is always you. When North declares you play North's cards and your own hand is dummy.
  return {
    deal: f.deal,
    level: c.level,
    strain: c.strain,
    doubled: c.doubled,
    declarer: c.declarer,
    vul: ['Both', sideOf(c.declarer)].includes(vulOf(f)),
    auction: a,
    board: f.board,
  };
}

export function randomSetup(): PlaySetup {
  return setupFor(dealUntil(Math.random, (d) => hcp(d.N) + hcp(d.S) >= 22)!);
}

/** A friend's challenge link replays exactly their deal and contract. */
export function challengeSetup(ch: Challenge): PlaySetup {
  return { deal: ch.deal, level: ch.level, strain: ch.strain, vul: vulFor(ch.deal), challenge: ch };
}

/**
 * Today's hand: one deal a day, the same for every player (like the bridge column in the paper).
 * Seeded from the date, so every phone deals the identical cards with no server.
 */
export function dailySetup(day: string): PlaySetup {
  const rng = makeRng(Number(day.replace(/-/g, '')) * 7919);
  return { ...setupFor(dealUntil(rng, (d) => hcp(d.N) + hcp(d.S) >= 23)!), daily: day };
}
