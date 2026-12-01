/**
 * Robot strength for Play the computer.
 * - beginner: friendly robots that sometimes play loosely
 * - intermediate: sound standard defense (botCard)
 * - advanced: standard defense, plus perfect play once the hand is down to its last few tricks
 */
import { type Card, sideOf } from './cards';
import { type PlayState, botCard, legalCards, playCard } from './play';
import { ddTricks } from './dds';

export type Level = 'beginner' | 'intermediate' | 'advanced';

export const LEVELS: { id: Level; title: string; blurb: string }[] = [
  { id: 'beginner', title: 'Beginner', blurb: 'Relaxed robots who make the odd slip.' },
  { id: 'intermediate', title: 'Intermediate', blurb: 'Solid club-level defenders.' },
  { id: 'advanced', title: 'Advanced', blurb: 'Sharp defenders who rarely slip.' },
];

/** Cards left in a hand at which advanced robots switch to perfect play. */
const PERFECT_ENDING = 6;

export function robotCard(s: PlayState, level: Level, rng: () => number = Math.random): Card {
  const legal = legalCards(s.hands[s.turn], s.trick);
  if (legal.length === 1) return legal[0];
  if (level === 'beginner' && rng() < 0.3) return legal[Math.floor(rng() * legal.length)];
  if (level === 'advanced' && s.hands[s.turn].length <= PERFECT_ENDING) {
    const declarerSide = sideOf(s.turn) === sideOf(s.declarer);
    let best: Card | null = null;
    let bestV = declarerSide ? -1 : 99;
    for (const c of legal) {
      const next = playCard(s, c);
      const v = ddTricks(next, 100_000);
      if (v === null) return botCard(s);
      const total = next.declarerTricks + v;
      if (declarerSide ? total > bestV : total < bestV) {
        bestV = total;
        best = c;
      }
    }
    if (best) return best;
  }
  return botCard(s);
}
