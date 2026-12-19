/** Core card types, parsing, dealing and hand measurement. */
import { t, suitWord, type Key } from '../i18n';

export type Suit = 'S' | 'H' | 'D' | 'C';
export type Strain = Suit | 'NT';
export type Seat = 'N' | 'E' | 'S' | 'W';

export interface Card {
  suit: Suit;
  /** 2..14 where 11=J, 12=Q, 13=K, 14=A */
  rank: number;
}

export type Hand = Card[];

export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const SEATS: Seat[] = ['N', 'E', 'S', 'W'];
export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAME: Record<Suit, string> = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
export const SEAT_NAME: Record<Seat, string> = { N: 'North', E: 'East', S: 'South', W: 'West' };

const RANK_CHARS = '23456789TJQKA';

export const JACK = 11;
export const QUEEN = 12;
export const KING = 13;
export const ACE = 14;

export function rankChar(rank: number): string {
  return RANK_CHARS[rank - 2];
}

export function rankLabel(rank: number): string {
  return rank === 10 ? '10' : rankChar(rank);
}

export function parseRank(ch: string): number {
  const c = ch.toUpperCase() === '1' ? 'T' : ch.toUpperCase();
  const i = RANK_CHARS.indexOf(c);
  if (i < 0) throw new Error(`Bad rank "${ch}"`);
  return i + 2;
}

/** Parse "AKQ32.K4.JT2.83" (S.H.D.C). "-" or "" = void. "10" is accepted for ten. */
export function parseHand(text: string): Hand {
  const parts = text.trim().split('.');
  if (parts.length !== 4) throw new Error(`Hand "${text}" must have 4 suits separated by dots`);
  const cards: Hand = [];
  parts.forEach((p, i) => {
    const s = p.replace(/10/g, 'T').trim();
    if (s === '-' || s === '') return;
    for (const ch of s) cards.push({ suit: SUITS[i], rank: parseRank(ch) });
  });
  return sortHand(cards);
}

export function handToString(hand: Hand): string {
  return SUITS.map((s) => {
    const r = hand.filter((c) => c.suit === s).sort((a, b) => b.rank - a.rank).map((c) => rankChar(c.rank)).join('');
    return r || '-';
  }).join('.');
}

export function parseCard(text: string): Card {
  const t = text.trim().toUpperCase();
  const suit = t[0] as Suit;
  if (!SUITS.includes(suit)) throw new Error(`Bad card "${text}"`);
  return { suit, rank: parseRank(t.slice(1).replace('10', 'T')) };
}

export function cardId(c: Card): string {
  return c.suit + rankChar(c.rank);
}

/** What a screen reader says for a card: "queen of hearts", "7 of clubs" (French: "dame de cœur", "7 de trèfle"). */
export function cardSpoken(c: Card): string {
  const rank = c.rank >= 11 ? t(`coach.spoken.${c.rank}` as Key) : String(c.rank);
  return t('coach.spoken.card', { rank, suit: suitWord(c.suit, true) });
}

/** A whole hand for a screen reader, suit by suit: "spades: king, queen, 4; hearts: …". */
export function handSpoken(hand: Hand): string {
  return (['S', 'H', 'D', 'C'] as Suit[])
    .map((s) => {
      const cs = suitCards(hand, s);
      if (!cs.length) return null;
      const ranks = cs.map((c) => (c.rank >= 11 ? t(`coach.spoken.${c.rank}` as Key) : String(c.rank)));
      return t('table.suitHolding', { suit: suitWord(s), cards: ranks.join(', ') });
    })
    .filter(Boolean)
    .join('; ');
}

export function cardLabel(c: Card): string {
  return SUIT_SYMBOL[c.suit] + rankLabel(c.rank);
}

export function sameCard(a: Card, b: Card): boolean {
  return a.suit === b.suit && a.rank === b.rank;
}

export function sortHand(hand: Hand): Hand {
  return [...hand].sort((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || b.rank - a.rank);
}

export function suitCards(hand: Hand, suit: Suit): Card[] {
  return hand.filter((c) => c.suit === suit).sort((a, b) => b.rank - a.rank);
}

export function fullDeck(): Card[] {
  const d: Card[] = [];
  for (const s of SUITS) for (let r = 2; r <= 14; r++) d.push({ suit: s, rank: r });
  return d;
}

export type Rng = () => number;

/** Small seedable RNG (mulberry32) so deals can be replayed. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng: Rng, n: number): number {
  return Math.floor(rng() * n);
}

export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[randInt(rng, arr.length)];
}

export function shuffle<T>(rng: Rng, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type Deal = Record<Seat, Hand>;

export function dealHands(rng: Rng): Deal {
  const d = shuffle(rng, fullDeck());
  return {
    N: sortHand(d.slice(0, 13)),
    E: sortHand(d.slice(13, 26)),
    S: sortHand(d.slice(26, 39)),
    W: sortHand(d.slice(39, 52)),
  };
}

/** Deal until pred is true (rejection sampling). Returns null if it gives up. */
export function dealUntil(rng: Rng, pred: (d: Deal) => boolean, maxTries = 20000): Deal | null {
  for (let i = 0; i < maxTries; i++) {
    const d = dealHands(rng);
    if (pred(d)) return d;
  }
  return null;
}

export function randomHand(rng: Rng): Hand {
  return dealHands(rng).S;
}

export function handUntil(rng: Rng, pred: (h: Hand) => boolean, maxTries = 50000): Hand | null {
  for (let i = 0; i < maxTries; i++) {
    const h = sortHand(shuffle(rng, fullDeck()).slice(0, 13));
    if (pred(h)) return h;
  }
  return null;
}

// ---------- measurement ----------

export function hcp(hand: Hand): number {
  return hand.reduce((t, c) => t + (c.rank > 10 ? c.rank - 10 : 0), 0);
}

export function suitHcp(hand: Hand, suit: Suit): number {
  return hcp(suitCards(hand, suit));
}

export function lengths(hand: Hand): Record<Suit, number> {
  const l: Record<Suit, number> = { S: 0, H: 0, D: 0, C: 0 };
  for (const c of hand) l[c.suit]++;
  return l;
}

/** Sorted shape, e.g. [4,4,3,2] */
export function shape(hand: Hand): number[] {
  return Object.values(lengths(hand)).sort((a, b) => b - a);
}

export function shapeString(hand: Hand): string {
  return shape(hand).join('-');
}

/** Balanced = 4-3-3-3, 4-4-3-2 or 5-3-3-2. */
export function isBalanced(hand: Hand): boolean {
  const s = shapeString(hand);
  return s === '4-3-3-3' || s === '4-4-3-2' || s === '5-3-3-2';
}

/** Length points: +1 for each card beyond four in any suit. */
export function lengthPoints(hand: Hand): number {
  return Object.values(lengths(hand)).reduce((t, n) => t + Math.max(0, n - 4), 0);
}

export function totalPoints(hand: Hand): number {
  return hcp(hand) + lengthPoints(hand);
}

/** Rule of 20: HCP + length of two longest suits >= 20. */
export function ruleOf20(hand: Hand): boolean {
  const s = shape(hand);
  return hcp(hand) + s[0] + s[1] >= 20;
}

/** Count of top-5 honors (A K Q J T) in a suit. */
export function honorsIn(hand: Hand, suit: Suit, top = 5): number {
  return suitCards(hand, suit).filter((c) => c.rank >= 15 - top).length;
}

/** A, Kx, Qxx, Jxxx or better. */
export function hasStopper(hand: Hand, suit: Suit): boolean {
  const cs = suitCards(hand, suit);
  const n = cs.length;
  return cs.some((c) => c.rank === 14 || (c.rank === 13 && n >= 2) || (c.rank === 12 && n >= 3) || (c.rank === 11 && n >= 4));
}

export function nextSeat(s: Seat): Seat {
  return SEATS[(SEATS.indexOf(s) + 1) % 4];
}

export function partnerOf(s: Seat): Seat {
  return SEATS[(SEATS.indexOf(s) + 2) % 4];
}

export function sideOf(s: Seat): 'NS' | 'EW' {
  return s === 'N' || s === 'S' ? 'NS' : 'EW';
}

export const STRAINS: Strain[] = ['C', 'D', 'H', 'S', 'NT'];
export const STRAIN_SYMBOL: Record<Strain, string> = { ...SUIT_SYMBOL, NT: 'NT' };

export interface Call {
  type: 'bid' | 'pass' | 'double' | 'redouble';
  level?: number;
  strain?: Strain;
}

export function parseCall(text: string): Call {
  const t = text.trim().toUpperCase();
  if (t === 'P' || t === 'PASS') return { type: 'pass' };
  if (t === 'X' || t === 'DBL') return { type: 'double' };
  if (t === 'XX' || t === 'RDBL') return { type: 'redouble' };
  const m = /^([1-7])(NT|N|C|D|H|S)$/.exec(t);
  if (!m) throw new Error(`Bad call "${text}"`);
  const strain = (m[2] === 'N' ? 'NT' : m[2]) as Strain;
  return { type: 'bid', level: Number(m[1]), strain };
}

export function callToString(c: Call): string {
  if (c.type === 'pass') return 'P';
  if (c.type === 'double') return 'X';
  if (c.type === 'redouble') return 'XX';
  return `${c.level}${c.strain}`;
}

export function callLabel(text: string): string {
  const c = parseCall(text);
  if (c.type === 'pass') return 'Pass';
  if (c.type === 'double') return 'Dbl';
  if (c.type === 'redouble') return 'Rdbl';
  return `${c.level}${STRAIN_SYMBOL[c.strain!]}`;
}

/** Normalize a call string for comparison ("1N" -> "1NT", "pass" -> "P"). */
export function normCall(text: string): string {
  return callToString(parseCall(text));
}

export function bidRank(level: number, strain: Strain): number {
  return (level - 1) * 5 + STRAINS.indexOf(strain);
}

export const isRed = (s: Strain) => s === 'H' || s === 'D';

/** Tricks declarer needs: the "book" of six plus the level. */
export const tricksNeeded = (level: number) => level + 6;

/**
 * Sure winners per suit for a partnership: unbroken top cards, never more than the longer hand holds.
 * Ignores entries (a teaching count, as in the lessons).
 */
export function sureWinners(n: Hand, s: Hand): Record<Suit, number> {
  const out = { S: 0, H: 0, D: 0, C: 0 } as Record<Suit, number>;
  for (const suit of SUITS) {
    const ours = [...suitCards(n, suit), ...suitCards(s, suit)].map((c) => c.rank);
    let top = 0;
    for (let r = 14; r >= 2 && ours.includes(r); r--) top++;
    out[suit] = Math.min(top, Math.max(suitCards(n, suit).length, suitCards(s, suit).length));
  }
  return out;
}

/**
 * Losers per suit for declarer's side: missing aces, kings and queens among the first three cards of the longer holding.
 * With a trump suit, losers are counted in the hand with more trumps, and a side suit where the other hand is shorter
 * and holds a trump loses only as many rounds as that hand can follow to (the rest are ruffed).
 */
export function losersBySuit(n: Hand, s: Hand, trump?: Suit): Record<Suit, number> {
  const out = { S: 0, H: 0, D: 0, C: 0 } as Record<Suit, number>;
  const [long, short] = trump && suitCards(s, trump).length > suitCards(n, trump).length ? [s, n] : [n, s];
  for (const suit of SUITS) {
    const ns = suitCards(n, suit);
    const ss = suitCards(s, suit);
    const ours = [...ns, ...ss].map((c) => c.rank);
    let rounds = Math.max(ns.length, ss.length);
    if (trump) {
      rounds = suitCards(long, suit).length;
      const sl = suitCards(short, suit).length;
      if (suit !== trump && sl < rounds && suitCards(short, trump).length > 0) rounds = sl;
    }
    out[suit] = [ACE, KING, QUEEN].slice(0, Math.min(3, rounds)).filter((r) => !ours.includes(r)).length;
  }
  return out;
}

/** Length of the shortest suit outside `trump`. */
export function shortestOutside(hand: Hand, trump: Suit): number {
  const L = lengths(hand);
  return Math.min(...SUITS.filter((x) => x !== trump).map((x) => L[x]));
}
