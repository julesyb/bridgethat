/**
 * The bidding guideline a player is taught, for one side of a deal: count the high-card points of the two
 * hands together and look for a trump fit of eight or more cards.
 *   under 20 points: the other side has more, let them play
 *   20 to 24: a part-score
 *   25 to 32: game (four of a major with a fit, otherwise 3NT)
 *   33 to 36: a small slam
 *   37 or more: a grand slam
 * This is the rule of thumb, not what the cards would really make; the review shows both.
 */
import { hcp, sideOf, suitCards, type Deal, type Seat, type Strain, type Suit } from './cards';

export type Tier = 'none' | 'part' | 'game' | 'slam' | 'grand';
export const TIERS: Tier[] = ['none', 'part', 'game', 'slam', 'grand'];

export interface Guide {
  /** high-card points of the two hands together, out of 40 */
  points: number;
  /** the trump fit to play in, if the side has eight or more cards of a suit (a major first) */
  fit: { suit: Suit; cards: number } | null;
  tier: Tier;
  /** the contract the guideline points to; null when it says to let them play */
  contract: { level: number; strain: Strain } | null;
}

const seatsOfSide = (side: 'NS' | 'EW'): [Seat, Seat] => (side === 'NS' ? ['N', 'S'] : ['E', 'W']);

export function guideFor(deal: Deal, seat: Seat): Guide {
  const [a, b] = seatsOfSide(sideOf(seat));
  const points = hcp(deal[a]) + hcp(deal[b]);
  const count = (s: Suit) => suitCards(deal[a], s).length + suitCards(deal[b], s).length;
  const best = (suits: Suit[]) => suits.map((suit) => ({ suit, cards: count(suit) })).filter((x) => x.cards >= 8).sort((x, y) => y.cards - x.cards)[0] ?? null;
  const major = best(['S', 'H']);
  const fit = major ?? best(['D', 'C']);
  const tier: Tier = points >= 37 ? 'grand' : points >= 33 ? 'slam' : points >= 25 ? 'game' : points >= 20 ? 'part' : 'none';
  const contract =
    tier === 'none'
      ? null
      : tier === 'grand'
        ? { level: 7, strain: (fit?.suit ?? 'NT') as Strain }
        : tier === 'slam'
          ? { level: 6, strain: (fit?.suit ?? 'NT') as Strain }
          : tier === 'game'
            ? major
              ? { level: 4, strain: major.suit as Strain }
              : { level: 3, strain: 'NT' as Strain }
            : fit
              ? { level: 2, strain: fit.suit as Strain }
              : { level: 1, strain: 'NT' as Strain };
  return { points, fit, tier, contract };
}

/** Which tier a contract belongs to: part-score, game, small slam or grand slam. */
export function tierOf(level: number, strain: Strain): Tier {
  if (level >= 7) return 'grand';
  if (level === 6) return 'slam';
  const game = strain === 'NT' ? 3 : strain === 'S' || strain === 'H' ? 4 : 5;
  return level >= game ? 'game' : 'part';
}

/**
 * How a contract your side bid compares with the guideline: the right size, too low or too high.
 * A different tier settles it. Inside the same tier, more tricks than needed is still too high:
 * 3 clubs when the guideline says a part-score at the two level, or five of a major when four is game.
 */
export function compare(guide: Guide, level: number, strain: Strain): 'right' | 'low' | 'high' {
  const gap = TIERS.indexOf(tierOf(level, strain)) - TIERS.indexOf(guide.tier);
  if (gap) return gap < 0 ? 'low' : 'high';
  if (guide.tier === 'part') return guide.contract && level > guide.contract.level ? 'high' : 'right';
  if (guide.tier === 'game') return level > (strain === 'NT' ? 3 : strain === 'S' || strain === 'H' ? 4 : 5) ? 'high' : 'right';
  return 'right';
}
