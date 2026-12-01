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
  const lbl = rankLabel;
  if (n === 1) return { card: cs[0], accept: [], reason: 'A singleton: only one choice.' };
  if (r[0] === 14 && r[1] === 13) {
    return {
      card: cs[0],
      accept: vsNT && n >= 4 ? [cs[1], cs[3]] : [cs[1]],
      reason: vsNT && n >= 4
        ? 'From ace-king, the ace (or king, by agreement) is standard. Against notrump, fourth best is also common when you have no outside entry, to keep communication with partner.'
        : 'From ace-king, lead the ace (traditional). Some partnerships lead the king; both are fine if agreed.',
    };
  }
  // solid sequence of three touching cards headed by the J or better
  if (n >= 3 && r[0] >= 11 && r[1] === r[0] - 1 && r[2] === r[0] - 2)
    return { card: cs[0], accept: [], reason: `Top of a sequence: the ${lbl(r[0])} tells partner you hold the ${lbl(r[1])} and ${lbl(r[2])} but not the card above.` };
  // broken sequence: two touching honors, then a one-card gap (KQT, QJ9)
  if (n >= 3 && r[0] >= 11 && r[1] === r[0] - 1 && r[2] === r[0] - 3)
    return { card: cs[0], accept: [], reason: `Top of a broken sequence (${lbl(r[0])}${lbl(r[1])}${lbl(r[2])}): lead the ${lbl(r[0])}.` };
  // interior sequence: a top honor, a gap, then two touching cards (KJT, AJT, AQJ, KT9)
  if (n >= 3 && r[0] >= 12 && r[1] >= 10 && r[2] === r[1] - 1 && r[1] < r[0] - 1) {
    if (!vsNT && r[0] === 14) return { card: cs[0], accept: [], reason: 'Against a suit contract, never underlead an ace: lead the ace.' };
    return { card: cs[1], accept: [], reason: `An interior sequence (${lbl(r[0])}${lbl(r[1])}${lbl(r[2])}): lead the ${lbl(r[1])}, the top of the touching cards. It keeps your ${lbl(r[0])} over declarer's honor.` };
  }
  if (n === 2) return { card: cs[0], accept: [], reason: 'Top of a doubleton: high then low tells partner you have exactly two.' };
  // against a suit: two touching honors are enough (KQx, QJx, JTx); never underlead an ace
  if (!vsNT && r[0] >= 11 && r[1] === r[0] - 1)
    return { card: cs[0], accept: [], reason: `Against a suit contract, lead the top of touching honors (${lbl(r[0])}${lbl(r[1])}): it sets up a trick without giving one away.` };
  if (!vsNT && r[0] === 14) return { card: cs[0], accept: [], reason: 'Against a suit contract, never underlead an ace: lead the ace (or choose another suit).' };
  const hasHonor = r[0] >= 11;
  if (!hasHonor) {
    if (n === 3) return { card: cs[0], accept: [cs[1]], reason: 'Three small cards: the top card ("top of nothing") is standard, so partner knows you have no honor. Some partnerships lead the middle card (MUD).' };
    return { card: cs[3], accept: [cs[1]], reason: 'Four or more cards without an honor: fourth best is standard; some prefer second highest to deny an honor.' };
  }
  if (n >= 4) return { card: cs[3], accept: [], reason: `Fourth best from your longest and strongest: count down four cards from the top, the ${lbl(r[3])}.` };
  return { card: cs[2], accept: [], reason: `From three to an honor, lead low (the ${lbl(r[2])}) so the honor can capture something later.` };
}
