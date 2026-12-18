/**
 * Sealed messages for live tables. Every message at a table goes through one shared relay channel, so anyone who
 * knows the code receives everything sent there. Each player therefore makes a key pair when they sit down and shows
 * the public half to the table; a message is then sealed for one reader (only they can open it) and signed by its
 * sender (nobody can forge it). The host seals each guest's own view of the table for that guest alone, and a guest's
 * calls and cards can only have come from that guest.
 * Uses NaCl's box (X25519, XSalsa20, Poly1305) from tweetnacl.
 */
import nacl from 'tweetnacl';
import { randomBytes } from './random';

// phones have no crypto.getRandomValues for tweetnacl to find, so it is given the system's generator everywhere
nacl.setPRNG((x, n) => x.set(randomBytes(n)));

export interface Keys {
  /** public key, base64: shown to the table */
  pk: string;
  /** secret key, base64: never leaves this device */
  sk: string;
}

export interface Sealed {
  /** nonce, base64 */
  n: string;
  /** the sealed message, base64 */
  c: string;
}

export function newKeys(): Keys {
  const k = nacl.box.keyPair();
  return { pk: toBase64(k.publicKey), sk: toBase64(k.secretKey) };
}

/** Whether `k` is a usable key pair (as read back from storage, say). */
export function validKeys(k: unknown): k is Keys {
  if (!k || typeof k !== 'object') return false;
  const { pk, sk } = k as Keys;
  return validKey(pk) && validKey(sk);
}

/** Whether `pk` is a public key as another player shows it. */
export function validKey(pk: unknown): pk is string {
  if (typeof pk !== 'string' || pk.length !== 44) return false;
  const b = fromBase64(pk);
  return !!b && b.length === nacl.box.publicKeyLength;
}

/** Seal `msg` so that only the holder of `to` can open it, and they know it came from `mine`. */
export function seal(msg: unknown, to: string, mine: Keys): Sealed {
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const c = nacl.box(utf8(JSON.stringify(msg)), nonce, fromBase64(to)!, fromBase64(mine.sk)!);
  return { n: toBase64(nonce), c: toBase64(c) };
}

/** Open a message sealed for `mine` by the holder of `from`; null if it was not, or has been tampered with. */
export function open<T = unknown>(s: Sealed, from: string, mine: Keys): T | null {
  if (!s || typeof s.n !== 'string' || typeof s.c !== 'string' || !validKey(from)) return null;
  const nonce = fromBase64(s.n);
  const box = fromBase64(s.c);
  const sk = fromBase64(mine.sk);
  if (!nonce || nonce.length !== nacl.box.nonceLength || !box || !sk) return null;
  const plain = nacl.box.open(box, nonce, fromBase64(from)!, sk);
  if (!plain) return null;
  try {
    return JSON.parse(fromUtf8(plain)) as T;
  } catch {
    return null;
  }
}

// ---- encodings: written out here because Hermes on phones lacks some of the browser's helpers ----

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const B64_INDEX: Record<string, number> = Object.fromEntries([...B64].map((ch, i) => [ch, i]));

export function toBase64(b: Uint8Array): string {
  let out = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < b.length ? B64[n & 63] : '=');
  }
  return out;
}

/** null for anything that is not base64 */
export function fromBase64(s: string): Uint8Array | null {
  if (typeof s !== 'string' || s.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return null;
  const pad = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
  const out = new Uint8Array((s.length / 4) * 3 - pad);
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const n = (B64_INDEX[s[i]] << 18) | (B64_INDEX[s[i + 1]] << 12) | ((B64_INDEX[s[i + 2]] ?? 0) << 6) | (B64_INDEX[s[i + 3]] ?? 0);
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

export function utf8(s: string): Uint8Array {
  const out: number[] = [];
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return Uint8Array.from(out);
}

export function fromUtf8(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; ) {
    const x = b[i++];
    let cp: number;
    if (x < 0x80) cp = x;
    else if (x < 0xe0) cp = ((x & 31) << 6) | (b[i++] & 63);
    else if (x < 0xf0) cp = ((x & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else cp = ((x & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    s += String.fromCodePoint(cp);
  }
  return s;
}
