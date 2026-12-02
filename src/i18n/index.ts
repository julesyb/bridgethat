/**
 * Words the app shows, in each language it speaks. Screens call t('key') (or t('key', { n: 3 }) for
 * a number or name) instead of writing English inline, so a new language is one more dictionary.
 *
 * Bridge words follow each country's own usage (French: Donneur, Vulnérable, Sans-Atout, le mort);
 * every language must be checked by players of that language before it ships.
 * Lessons are not translated yet: Learn stays in English in every language.
 */
import { en } from './en';
import { fr } from './fr';
import { coachEn } from './coach.en';
import { coachFr } from './coach.fr';
import { STRAIN_SYMBOL, SUIT_SYMBOL, parseCall, rankLabel, type Seat, type Strain, type Suit } from '../engine/cards';

export type Lang = 'en' | 'fr';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
];

/** Every key: the screens' words (en.ts) and what the engine writes (coach.en.ts). */
export type Key = keyof typeof en | keyof typeof coachEn;
const EN: Record<Key, string> = { ...en, ...coachEn };
const DICTS: Record<Lang, Partial<Record<Key, string>>> = { en: EN, fr: { ...fr, ...coachFr } };

/** The device's language if the app speaks it, else English. */
export function deviceLang(): Lang {
  try {
    const tag = (Intl.DateTimeFormat().resolvedOptions().locale || 'en').toLowerCase();
    const base = tag.split('-')[0] as Lang;
    return LANGS.some((l) => l.id === base) ? base : 'en';
  } catch {
    return 'en';
  }
}

let current: Lang = 'en';
/** App sets this from the player's choice (or the device) before rendering. */
export function setLang(l: Lang) {
  current = l;
}
export function getLang(): Lang {
  return current;
}

/** Look up a word; fills {name} slots from vars; falls back to English, then to the key. */
export function t(key: Key, vars?: Record<string, string | number>, lang: Lang = current): string {
  const s = DICTS[lang][key] ?? EN[key] ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

/** A card's rank as printed on its face: French court cards are R (roi), D (dame), V (valet). */
const FR_RANK: Record<number, string> = { 13: 'R', 12: 'D', 11: 'V' };
export function rankText(rank: number, lang: Lang = current): string {
  return (lang === 'fr' && FR_RANK[rank]) || rankLabel(rank);
}

/** A card as written in text: suit symbol, then rank (♠K, ♠R in French). */
export function cardText(card: { suit: Suit; rank: number }, lang: Lang = current): string {
  return SUIT_SYMBOL[card.suit] + rankText(card.rank, lang);
}

/** A seat's name (North, Nord...). */
export function seatName(seat: Seat, lang: Lang = current): string {
  return t(`seat.${seat}`, undefined, lang);
}

/** A strain as written in a bid: a suit symbol, or NT (SA in French). */
export function strainText(strain: Strain, lang: Lang = current): string {
  return strain === 'NT' ? t('call.nt', undefined, lang) : STRAIN_SYMBOL[strain];
}

/** A call as shown on screen: Pass, Dbl, Rdbl, or level and strain (1♠, 3NT). Text that isn't a call comes back as it is. */
export function callText(call: string, lang: Lang = current): string {
  try {
    const c = parseCall(call);
    if (c.type === 'pass') return t('call.pass', undefined, lang);
    if (c.type === 'double') return t('call.double', undefined, lang);
    if (c.type === 'redouble') return t('call.redouble', undefined, lang);
    return `${c.level}${strainText(c.strain!, lang)}`;
  } catch {
    return call;
  }
}

/** A suit's name inside a sentence: plural (spades, piques). `frSingular` when French grammar wants the singular (à pique, as de pique). */
export function suitWord(suit: Suit, frSingular = false, lang: Lang = current): string {
  return t(frSingular && lang === 'fr' ? `coach.suitSg.${suit}` : `coach.suitPl.${suit}`, undefined, lang);
}

/** "12 high-card points", in full. */
export function hcpWords(p: number, lang: Lang = current): string {
  return t(p === 1 || (lang === 'fr' && p === 0) ? 'coach.hcpOne' : 'coach.hcpMany', { p }, lang);
}
