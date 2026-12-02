import { describe, expect, it } from 'vitest';
import { en } from './en';
import { fr } from './fr';
import { coachEn } from './coach.en';
import { coachFr } from './coach.fr';
import { t, setLang } from './index';
import { parseHand, parseCard, cardSpoken } from '../engine/cards';
import { openingBid, respondTo1NT } from '../engine/bidding';
import { explainReview, tipFor } from '../engine/coach';
import { hintFor } from '../engine/review';
import { generate } from '../engine/drills';
import { makeRng } from '../engine/cards';
import { newPlay } from '../engine/play';

const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();

/** Each dictionary: English source, French translation. */
const PAIRS: [string, Record<string, string>, Partial<Record<string, string>>][] = [
  ['screens', en, fr],
  ['coach', coachEn, coachFr],
];

describe('translations', () => {
  it('fills slots and falls back to English', () => {
    setLang('fr');
    expect(t('play.down', { n: 2 })).toBe('Chute de 2');
    setLang('en');
    expect(t('play.down', { n: 2 })).toBe('Down 2');
  });
  for (const [name, source, tr] of PAIRS) {
    it(`French covers every English key and keeps the same slots (${name})`, () => {
      for (const k of Object.keys(source)) {
        expect(tr[k], k).toBeTruthy();
        expect(slots(tr[k]!), k).toBe(slots(source[k]));
      }
    });
    it(`no em dashes in any language (${name})`, () => {
      for (const s of [...Object.values(source), ...Object.values(tr)]) expect(s!.includes('—')).toBe(false);
    });
  }
  it('the two dictionaries share no key', () => {
    for (const k of Object.keys(coachEn)) expect(k in en, k).toBe(false);
  });
});

describe('the engine speaks the chosen language', () => {
  const strong = parseHand('AK5.KQ4.AJ32.K54'); // 20 HCP, balanced
  const review = { trickIndex: 6, seat: 'N' as const, card: parseCard('HK'), bestTotal: 10, afterTotal: 9, better: parseCard('SA') };

  it('English is unchanged', () => {
    setLang('en');
    expect(openingBid(strong).reason).toBe('20 HCP and balanced: 2NT shows 20-21.');
    expect(explainReview(review, 10)).toBe('Trick 7: you played ♥K from North. ♠A would have kept 10 tricks within reach, and this one cost a trick with all four hands visible. That was the difference between making and going down.');
    expect(cardSpoken(parseCard('HQ'))).toBe('queen of hearts');
  });

  it('French: bidding reasons, hints, reviews, tips, drills and spoken cards', () => {
    setLang('fr');
    try {
      expect(openingBid(strong).reason).toBe('20 points d’honneurs et une main régulière : 2SA montre 20-21.');
      expect(respondTo1NT(parseHand('KJ532.Q4.J32.854')).reason).toContain('Texas');
      expect(explainReview(review, 10)).toBe('Levée 7 : vous avez joué ♥R en Nord. ♠A gardait 10 levées à portée, et celle-ci a coûté une levée, les quatre mains visibles. C’est la différence entre gagner et chuter.');
      expect(explainReview({ ...review, seat: 'W', defending: true, bestTotal: 9, afterTotal: 10 }, 10)).toContain('aurait limité le déclarant à 9 levées');
      const h = hintFor(parseHand('Q32.Q4.J32.85432'), { dealer: 'S', calls: [] });
      expect(h.why).toMatch(/points d’honneurs/);
      expect(h.why).not.toMatch(/[Hh]igh-card|HCP/);
      expect(cardSpoken(parseCard('HQ'))).toBe('dame de cœur');
      expect(cardSpoken(parseCard('SA'))).toBe('as de pique');
      expect(cardSpoken(parseCard('C7'))).toBe('7 de trèfle');
      const q = generate('hcp', makeRng(3));
      expect(q.kind === 'number' && q.prompt).toBe('Combien de points d’honneurs ?');
      const deal = { N: parseHand('AKQ.AKQ.AKQ2.432'), E: parseHand('J109.J109.J109.J1098'), S: parseHand('876.876.876.AKQ5'), W: parseHand('5432.5432.543.76') };
      const tip = tipFor(newPlay(deal, 'NT', 'S'));
      expect(tip).toBeTruthy();
      expect(tip).not.toMatch(/\b(You|Your|the)\b/);
    } finally {
      setLang('en');
    }
  });
});
