/** Which card to lead from a suit holding (standard leads, as taught in unit 10). */
import { type Card } from './cards';
import { t, rankText } from '../i18n';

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
  const lbl = (rank: number) => rankText(rank);
  if (n === 1) return { card: cs[0], accept: [], reason: t('coach.lead.singleton') };
  if (r[0] === 14 && r[1] === 13) {
    return {
      card: cs[0],
      accept: vsNT && n >= 4 ? [cs[1], cs[3]] : [cs[1]],
      reason: vsNT && n >= 4
        ? t('coach.lead.akNT')
        : t('coach.lead.ak'),
    };
  }
  // solid sequence of three touching cards headed by the J or better
  if (n >= 3 && r[0] >= 11 && r[1] === r[0] - 1 && r[2] === r[0] - 2)
    return { card: cs[0], accept: [], reason: t('coach.lead.sequence', { a: lbl(r[0]), b: lbl(r[1]), c: lbl(r[2]) }) };
  // broken sequence: two touching honors, then a one-card gap (KQT, QJ9)
  if (n >= 3 && r[0] >= 11 && r[1] === r[0] - 1 && r[2] === r[0] - 3)
    return { card: cs[0], accept: [], reason: t('coach.lead.broken', { a: lbl(r[0]), b: lbl(r[1]), c: lbl(r[2]) }) };
  // interior sequence: a top honor, a gap, then two touching cards (KJT, AJT, AQJ, KT9)
  if (n >= 3 && r[0] >= 12 && r[1] >= 10 && r[2] === r[1] - 1 && r[1] < r[0] - 1) {
    if (!vsNT && r[0] === 14) return { card: cs[0], accept: [], reason: t('coach.lead.aceSuit') };
    return { card: cs[1], accept: [], reason: t('coach.lead.interior', { a: lbl(r[0]), b: lbl(r[1]), c: lbl(r[2]) }) };
  }
  if (n === 2) return { card: cs[0], accept: [], reason: t('coach.lead.doubleton') };
  // against a suit: two touching honors are enough (KQx, QJx, JTx); never underlead an ace
  if (!vsNT && r[0] >= 11 && r[1] === r[0] - 1)
    return { card: cs[0], accept: [], reason: t('coach.lead.touching', { a: lbl(r[0]), b: lbl(r[1]) }) };
  if (!vsNT && r[0] === 14) return { card: cs[0], accept: [], reason: t('coach.lead.aceOther') };
  const hasHonor = r[0] >= 11;
  if (!hasHonor) {
    if (n === 3) return { card: cs[0], accept: [cs[1]], reason: t('coach.lead.threeSmall') };
    return { card: cs[3], accept: [cs[1]], reason: t('coach.lead.fourSmall') };
  }
  if (n >= 4) return { card: cs[3], accept: [], reason: t('coach.lead.fourthBest', { d: lbl(r[3]) }) };
  return { card: cs[2], accept: [], reason: t('coach.lead.threeHonor', { c: lbl(r[2]) }) };
}
