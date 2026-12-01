/** Which card to lead from a suit holding (standard leads, as taught in unit 10). */
import { type Card, rankLabel } from './cards';

export interface LeadAdvice {
  card: Card;
  accept: Card[];
  reason: string;
}

/** cards: one suit, any order. vsNT: true for a notrump contract. */
export function leadCardFromHolding(cards: Card[], vsNT: boolean): LeadAdvice {
  const cs = [...cards].sort((a, b) => b.rank - a.rank);
  const r = cs.map((c) => c.rank);
  const n = cs.length;
  if (n === 1) return { card: cs[0], accept: [], reason: 'A singleton: only one choice.' };
  // AK
  if (r[0] === 14 && r[1] === 13) {
    return { card: cs[0], accept: [cs[1]], reason: 'From ace-king, lead the ace (traditional). Some partnerships lead the king; both are fine if agreed.' };
  }
  // solid sequence of three touching cards headed by J or better
  if (n >= 3 && r[0] >= 11 && r[1] === r[0] - 1 && r[2] === r[0] - 2)
    return { card: cs[0], accept: [], reason: `Top of a sequence: the ${rankLabel(r[0])} tells partner you hold the ${rankLabel(r[1])} and ${rankLabel(r[2])} but not the card above.` };
  // broken sequence: two touching honors then a gap of one (KQT, QJ9)
  if (n >= 3 && r[0] >= 11 && r[1] === r[0] - 1 && r[2] === r[0] - 3)
    return { card: cs[0], accept: [], reason: `Top of a broken sequence (${rankLabel(r[0])}${rankLabel(r[1])}${rankLabel(r[2])}): lead the ${rankLabel(r[0])}.` };
  if (n === 2) return { card: cs[0], accept: [], reason: 'Top of a doubleton: high then low tells partner you have exactly two.' };
  const hasHonor = r[0] >= 11;
  if (!hasHonor) {
    if (n === 3) return { card: cs[0], accept: [], reason: 'Three small cards: lead the top ("top of nothing") so partner knows you have no honor.' };
    // four or more small
    return { card: cs[3], accept: [cs[1]], reason: 'Four or more cards without an honor: fourth best is standard; some prefer second highest to deny an honor.' };
  }
  if (n >= 4) return { card: cs[3], accept: [], reason: `Fourth best from your longest and strongest: count down four cards from the top, the ${rankLabel(r[3])}.` };
  // three cards headed by an honor, no sequence
  if (!vsNT && r[0] === 14) return { card: cs[0], accept: [], reason: 'Against a suit contract, never underlead an ace: lead the ace.' };
  return { card: cs[2], accept: [], reason: `From three to an honor, lead low (the ${rankLabel(r[2])}) so the honor can capture something later.` };
}
