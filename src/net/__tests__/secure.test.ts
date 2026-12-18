import { describe, expect, it } from 'vitest';
import { fromBase64, fromUtf8, newKeys, open, seal, toBase64, utf8, validKey, validKeys } from '../seal';
import { findHost, guestPeople, hostPeople } from '../trust';
import { HIDDEN, applyPlay, dealTable, emptyTable, finishAuction, seenBy, viewFor, withHands, type Table } from '../table';
import { isRoomCode, newRoomCode, type Player, type SeatMap } from '../seating';
import { parseSavedRoom } from '../savedRoom';
import { legalCards, isOver } from '../../engine/play';
import { SEATS, type Deal, type Seat } from '../../engine/cards';
import type { Call } from '../../engine/auction';

const player = (id: string, host = false, pk = newKeys().pk): Player => ({ id, name: id, host, joinedAt: 1, pk });

describe('sealed messages', () => {
  const a = newKeys();
  const b = newKeys();
  const c = newKeys();

  it('opens only for the reader it was sealed for, and only from the sender it names', () => {
    const msg = { t: 'call', seat: 'W', call: '1H' };
    const box = seal(msg, b.pk, a);
    expect(open(box, a.pk, b)).toEqual(msg);
    // someone else on the channel can't read it
    expect(open(box, a.pk, c)).toBeNull();
    // and nobody can pass off their own message as a's
    expect(open(seal(msg, b.pk, c), a.pk, b)).toBeNull();
  });

  it('refuses anything tampered with or malformed', () => {
    const box = seal({ x: 1 }, b.pk, a);
    const flip = fromBase64(box.c)!;
    flip[flip.length - 1] ^= 1;
    expect(open({ ...box, c: toBase64(flip) }, a.pk, b)).toBeNull();
    expect(open({ n: 'nope', c: box.c }, a.pk, b)).toBeNull();
    expect(open({ ...box }, 'not a key', b)).toBeNull();
    expect(open(null as never, a.pk, b)).toBeNull();
  });

  it('carries accents and emoji intact', () => {
    const msg = { name: 'Zoé 🂡 Ægir ♠', text: 'L’hôte' };
    expect(open(seal(msg, b.pk, a), a.pk, b)).toEqual(msg);
    for (const s of ['', 'a', 'é', '♠♥', '🂡x']) expect(fromUtf8(utf8(s))).toBe(s);
    expect(Buffer.from(utf8('Zoé 🂡')).toString()).toBe('Zoé 🂡');
  });

  it('writes the same base64 as the platform', () => {
    for (let n = 0; n < 40; n++) {
      const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + n) & 255);
      const s = toBase64(bytes);
      expect(s).toBe(Buffer.from(bytes).toString('base64'));
      expect(Array.from(fromBase64(s)!)).toEqual(Array.from(bytes));
    }
    expect(fromBase64('abc')).toBeNull();
    expect(fromBase64('ab!d')).toBeNull();
  });

  it('checks keys read back from storage', () => {
    expect(validKeys(a)).toBe(true);
    expect(validKeys({ pk: a.pk })).toBe(false);
    expect(validKey(a.pk)).toBe(true);
    expect(validKey('x'.repeat(44))).toBe(false);
  });
});

/** A table in play: the auction 1NT by South, all pass, so North is dummy and West leads. */
function inPlay(seats: SeatMap, calls: Call[] = ['1NT', 'P', 'P', 'P']): Table {
  let t = dealTable(emptyTable('e'), seats, { board: 1, dealer: 'S', deal: dealt() });
  t = { ...t, auction: { ...t.auction!, calls } };
  return finishAuction(t)!;
}

/** A fixed deal: each seat holds one suit, so the cards are easy to tell apart. */
function dealt(): Deal {
  const suit = { N: 'S', E: 'H', S: 'D', W: 'C' } as const;
  return Object.fromEntries(SEATS.map((s) => [s, Array.from({ length: 13 }, (_, i) => ({ suit: suit[s], rank: i + 2 }))])) as Deal;
}

const hidden = (t: Table, seat: Seat) => t.play!.hands[seat].every((c) => c.rank === HIDDEN.rank);
const bySeat = (t: Table, seat: Seat) => t.seats?.[seat]?.id ?? null;

describe('each player sees only their own cards', () => {
  const seats: SeatMap = { S: player('host', true), W: player('west'), E: player('east'), N: null };

  it('in the auction: your own hand, and the others are only backs of the right number', () => {
    const t = dealTable(emptyTable('e'), seats, { board: 1, dealer: 'S', deal: dealt() });
    const v = viewFor(t, 'west');
    expect(v.fresh!.deal.W).toEqual(t.fresh!.deal.W);
    for (const s of ['N', 'E', 'S'] as Seat[]) {
      expect(v.fresh!.deal[s]).toHaveLength(13);
      expect(v.fresh!.deal[s].every((c) => c.rank === 0)).toBe(true);
    }
    // the host's own table is untouched
    expect(t.fresh!.deal.S[0].rank).toBe(2);
  });

  it('in the play: dummy is face down until the opening lead, then everyone sees it', () => {
    const t = inPlay(seats);
    expect(t.setup!.declarer).toBe('S');
    const before = viewFor(t, 'west');
    expect(hidden(before, 'N')).toBe(true);
    expect(hidden(before, 'E')).toBe(true);
    expect(before.setup!.deal.E.every((c) => c.rank === 0)).toBe(true);
    // declarer plays dummy, but sees it only once the lead is made, as at a real table
    expect(seenBy(t, 'host')).toEqual(['S']);
    const led = applyPlay(t, 'W', legalCards(t.play!.hands.W, [])[0], 'west')!;
    expect(seenBy(led, 'west')).toEqual(['N', 'W']);
    expect(seenBy(led, 'east')).toEqual(['N', 'E']);
    expect(seenBy(led, 'host')).toEqual(['N', 'S']);
    // someone without a seat sees dummy and nothing else
    expect(seenBy(led, null)).toEqual(['N']);
  });

  it('a person who is dummy to the computer plays, and so sees, both hands', () => {
    // North, a computer seat, declares 1NT; South (the host) is dummy and so plays both hands
    const t = inPlay(seats, ['P', 'P', '1NT', 'P', 'P', 'P']);
    expect(t.setup!.declarer).toBe('N');
    expect(seenBy(t, 'host')).toEqual(['N', 'S']);
    expect(seenBy(t, 'west')).toEqual(['W']);
  });

  it('shows all four hands once the hand is over, for the review', () => {
    let t = inPlay(seats);
    while (!isOver(t.play!)) {
      const seat = t.play!.turn;
      const who = seat === 'N' ? 'host' : bySeat(t, seat)!;
      t = applyPlay(t, seat, legalCards(t.play!.hands[seat], t.play!.trick)[0], who)!;
    }
    expect(seenBy(t, 'east')).toEqual(SEATS);
    expect(viewFor(t, 'east')).toBe(t);
  });

  it('puts the hidden hands back for the review of a card you chose', () => {
    const t = inPlay(seats);
    const led = applyPlay(t, 'W', t.play!.hands.W[3], 'west')!;
    const seen = viewFor(led, 'east').play!;
    const full = withHands(seen, t.setup!.deal);
    expect(full.hands).toEqual(led.play!.hands);
  });
});

describe('whom a table believes', () => {
  const me = player('host', true);

  it('the host keeps the first key it sees for each player, and nobody else is the host', () => {
    const amy = player('amy');
    const first = hostPeople([me, amy, player('bob', true)], me, {});
    expect(first.people.map((p) => p.id)).toEqual(['host', 'amy', 'bob']);
    expect(first.people.filter((p) => p.host).map((p) => p.id)).toEqual(['host']);
    expect(first.pins.amy).toBe(amy.pk);
    // someone else joins under amy's id with their own key: they are not amy
    const fake = { ...player('amy'), name: 'not amy' };
    const next = hostPeople([me, fake, amy], me, first.pins);
    expect(next.people.find((p) => p.id === 'amy')?.name).toBe('amy');
    expect(hostPeople([me, fake], me, first.pins).people.map((p) => p.id)).toEqual(['host']);
    // and nobody can sit down as the host, or as the computer that plays the empty seats
    expect(hostPeople([me, player('host')], me, {}).people).toHaveLength(1);
    expect(hostPeople([me, player('robot'), player('x'.repeat(41))], me, {}).people).toHaveLength(1);
  });

  it('names anyone on an older app, and cuts long names down', () => {
    const old = { id: 'old', name: 'Old phone', host: false, joinedAt: 2 };
    const r = hostPeople([me, old, { ...player('long'), name: 'x'.repeat(500), avatar: 'y'.repeat(500) }], me, {});
    expect(r.outdated.map((p) => p.id)).toEqual(['old']);
    const long = r.people.find((p) => p.id === 'long')!;
    expect(long.name).toHaveLength(20);
    expect(long.avatar).toHaveLength(40);
  });

  it('a guest settles on the one host, and keeps it', () => {
    const h = player('h', true);
    const found = findHost([player('g'), h], null);
    expect(found.host).toEqual({ id: 'h', pk: h.pk });
    // a second "host" turning up later changes nothing
    const fake = player('f', true);
    expect(findHost([h, fake], found.host).host).toEqual(found.host);
    expect(findHost([fake], found.host).host).toBeNull();
    // two hosts before one is settled: the guest waits and says so
    expect(findHost([h, fake], null)).toEqual({ host: null, clash: true, outdated: false });
    // a host on an older app
    expect(findHost([{ id: 'o', name: 'o', host: true, joinedAt: 1 }], null)).toEqual({ host: null, clash: false, outdated: true });
    // only the trusted host shows as the host in the waiting room
    const shown = guestPeople([h, fake, { ...h, pk: fake.pk }], found.host);
    expect(shown.filter((p) => p.host).map((p) => p.id)).toEqual(['h']);
    expect(shown.filter((p) => p.id === 'h')).toHaveLength(1);
  });
});

describe('room codes and saved seats', () => {
  it('draws codes evenly from the secure generator', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const code = newRoomCode();
      expect(isRoomCode(code)).toBe(true);
      seen.add(code);
    }
    expect(seen.size).toBeGreaterThan(1990);
  });

  it('keeps good keys after a reload and drops broken ones', () => {
    const keys = newKeys();
    const base = { v: 1, code: '123456', host: false, name: 'a', id: 'a', joinedAt: 1, at: Date.now() };
    expect(parseSavedRoom(JSON.stringify({ ...base, keys, hostKey: { id: 'h', pk: keys.pk } }))?.keys).toEqual(keys);
    const broken = parseSavedRoom(JSON.stringify({ ...base, keys: { pk: 'x', sk: 'y' }, hostKey: { id: 'h' }, pins: { a: 'bad' } }))!;
    expect(broken.keys).toBeUndefined();
    expect(broken.hostKey).toBeUndefined();
    expect(broken.pins).toBeUndefined();
  });
});
