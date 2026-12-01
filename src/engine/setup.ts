/** Deals for Play the computer: who declares, which contract, and vulnerability. */
import { dealUntil, hcp, makeRng, type Deal, type Strain } from './cards';
import { chooseContract } from './bidding';
import type { Challenge } from './challenge';

export interface PlaySetup {
  deal: Deal;
  level: number;
  strain: Strain;
  /** whether declarer's side is vulnerable (changes the bonuses and penalties) */
  vul: boolean;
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
function rotate(d: Deal): Deal {
  return { N: d.S, E: d.W, S: d.N, W: d.E };
}

function setupFor(raw: Deal): PlaySetup {
  const c = chooseContract(raw.N, raw.S);
  const deal = c.declarer === 'N' ? rotate(raw) : raw;
  return { deal, level: c.level, strain: c.strain, vul: vulFor(deal) };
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
