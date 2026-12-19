/**
 * Whom to believe at a live table. Anyone who knows the code can join the relay channel and say anything about
 * themselves, so presence is only a claim. Pure, so it can be tested.
 * - The host trusts each player's key from the first time it sees it, and from then on only that key under that id.
 *   Nobody else is the host, whatever they say.
 * - A guest picks the host when exactly one player with a key says they are the host, then keeps that key.
 */
import { validKey } from './seal';
import type { Player } from './seating';
import { ROBOT } from './table';

/** What the host keeps: each player's id and the public key first seen for it. */
export type Pins = Record<string, string>;

const NAME_MAX = 20;
const AVATAR_MAX = 40;

/** A player as anyone may describe themselves, cut down to what the table shows. */
const tidy = (p: Player, host: boolean): Player => ({
  id: p.id,
  name: String(p.name ?? '').slice(0, NAME_MAX),
  host,
  joinedAt: Number(p.joinedAt) || 0,
  ...(typeof p.avatar === 'string' ? { avatar: p.avatar.slice(0, AVATAR_MAX) } : {}),
  ...(p.seat === 'N' || p.seat === 'E' || p.seat === 'W' ? { seat: p.seat } : {}),
  ...(p.pk ? { pk: p.pk } : {}),
});

/** A real player id: not empty, not absurdly long, and never the computer's (which would let someone play the empty seats). */
const named = (p: unknown): p is Player => {
  const id = (p as Player | null)?.id;
  return typeof id === 'string' && id.length > 0 && id.length <= 40 && id !== ROBOT;
};

/**
 * The host's view of who is here. `people` starts with the host and holds everyone it can talk to, each once;
 * `pins` gains anyone seen for the first time; `outdated` is anyone whose app is too old to play here.
 */
export function hostPeople(all: Player[], me: Player, pins: Pins): { people: Player[]; pins: Pins; outdated: Player[] } {
  const next: Pins = { ...pins };
  const people: Player[] = [me];
  const outdated: Player[] = [];
  const seen = new Set([me.id]);
  for (const p of all.filter(named)) {
    if (seen.has(p.id)) continue;
    if (!validKey(p.pk)) {
      if (!outdated.some((o) => o.id === p.id) && !all.some((q) => q.id === p.id && validKey(q.pk))) outdated.push(tidy(p, false));
      continue;
    }
    next[p.id] ??= p.pk;
    if (next[p.id] !== p.pk) continue;
    seen.add(p.id);
    people.push(tidy(p, false));
  }
  return { people, pins: next, outdated };
}

/** The host as a guest knows it: their id and key. */
export interface HostKey {
  id: string;
  pk: string;
}

/**
 * Who the host is, for a guest. With a host already pinned, only that host counts (null while they are away).
 * Otherwise there must be exactly one: two players saying they host is a `clash`, and a host with no key runs an
 * `outdated` app.
 */
export function findHost(all: Player[], pinned: HostKey | null): { host: HostKey | null; clash: boolean; outdated: boolean } {
  const hosts = all.filter((p) => named(p) && p.host);
  if (pinned) return { host: hosts.some((h) => h.id === pinned.id && h.pk === pinned.pk) ? pinned : null, clash: false, outdated: false };
  const keyed = hosts.filter((h) => validKey(h.pk));
  const keys = new Set(keyed.map((h) => h.pk));
  if (keys.size === 1) return { host: { id: keyed[0].id, pk: keyed[0].pk! }, clash: false, outdated: false };
  return { host: null, clash: keys.size > 1, outdated: keys.size === 0 && hosts.length > 0 };
}

/** The people a guest shows in the waiting room: only the host it trusts is the host. */
export function guestPeople(all: Player[], host: HostKey | null): Player[] {
  const out: Player[] = [];
  for (const p of all.filter(named)) {
    if (out.some((o) => o.id === p.id)) continue;
    const isHost = !!host && p.id === host.id && p.pk === host.pk;
    if (p.id === host?.id && !isHost) continue;
    out.push(tidy(p, isHost));
  }
  return out;
}
