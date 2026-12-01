/**
 * Challenge links: a whole deal, the contract and a score packed into a short URL.
 * Nothing is stored on any server. Your friend's phone reads the link, plays the same cards,
 * and sends a reply link with both scores.
 *
 * Format: https://bridgethat.app/c/<deal>.<contract>.<tricks>[.<name>][~<replyTricks>[.<replyName>]]
 */
import { type Deal, type Seat, type Strain, SEATS, fullDeck, sortHand } from './cards';

export const CHALLENGE_BASE = 'https://bridgethat.app/c/';
const STRAINS: Strain[] = ['C', 'D', 'H', 'S', 'NT'];
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export interface Challenge {
  deal: Deal;
  level: number;
  strain: Strain;
  /** declarer tricks taken by the challenger */
  tricks: number;
  name?: string;
  reply?: { tricks: number; name?: string };
}

/** 52 cards x 2 bits (which seat holds it) = 104 bits, written as 18 base64url characters. */
function encodeDeal(deal: Deal): string {
  const owner = fullDeck().map((c) => SEATS.find((s) => deal[s].some((x) => x.suit === c.suit && x.rank === c.rank))!);
  let bits = '';
  for (const s of owner) bits += SEATS.indexOf(s).toString(2).padStart(2, '0');
  bits = bits.padEnd(108, '0');
  let out = '';
  for (let i = 0; i < bits.length; i += 6) out += B64[parseInt(bits.slice(i, i + 6), 2)];
  return out;
}

function decodeDeal(code: string): Deal | null {
  if (code.length !== 18) return null;
  let bits = '';
  for (const ch of code) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    bits += v.toString(2).padStart(6, '0');
  }
  const deck = fullDeck();
  const deal: Record<Seat, typeof deck> = { N: [], E: [], S: [], W: [] };
  deck.forEach((c, i) => deal[SEATS[parseInt(bits.slice(i * 2, i * 2 + 2), 2)]].push(c));
  if (SEATS.some((s) => deal[s].length !== 13)) return null;
  return { N: sortHand(deal.N), E: sortHand(deal.E), S: sortHand(deal.S), W: sortHand(deal.W) };
}

const cleanName = (n?: string) => (n ?? '').replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 20);

export function challengeUrl(c: Challenge): string {
  const name = cleanName(c.name);
  let path = `${encodeDeal(c.deal)}.${c.level}${STRAINS.indexOf(c.strain)}.${c.tricks.toString(16)}${name ? `.${encodeURIComponent(name)}` : ''}`;
  if (c.reply) {
    const rn = cleanName(c.reply.name);
    path += `~${c.reply.tricks.toString(16)}${rn ? `.${encodeURIComponent(rn)}` : ''}`;
  }
  return CHALLENGE_BASE + path;
}

/** Accepts a full URL or just the code. Returns null for anything malformed. */
export function parseChallenge(input: string): Challenge | null {
  try {
    const at = input.indexOf('/c/');
    const code = decodeURIComponent(at >= 0 ? input.slice(at + 3) : input).split(/[?#]/)[0];
    const [main, replyPart] = code.split('~');
    const [dealCode, contract, tricksHex, ...nameParts] = main.split('.');
    const deal = decodeDeal(dealCode);
    const level = Number(contract?.[0]);
    const strain = STRAINS[Number(contract?.[1])];
    const tricks = parseInt(tricksHex, 16);
    if (!deal || !(level >= 1 && level <= 7) || !strain || !(tricks >= 0 && tricks <= 13)) return null;
    const c: Challenge = { deal, level, strain, tricks, name: cleanName(nameParts.join('.')) || undefined };
    if (replyPart) {
      const [rt, ...rn] = replyPart.split('.');
      const rTricks = parseInt(rt, 16);
      if (rTricks >= 0 && rTricks <= 13) c.reply = { tricks: rTricks, name: cleanName(rn.join('.')) || undefined };
    }
    return c;
  } catch {
    return null;
  }
}
