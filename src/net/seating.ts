/** Pure helpers for live tables: room codes and who sits where. */
import type { Seat } from '../engine/cards';

export interface Player {
  id: string;
  name: string;
  host: boolean;
  joinedAt: number;
  /** seed for their generated avatar */
  avatar?: string;
  /** the seat they had before a reload or a dropped connection, so they get it back */
  seat?: Seat;
}

export type SeatMap = Record<Seat, Player | null>;

/** Friends sit in the defenders' seats first (so they actually play), then partner. The host is South. */
const GUEST_SEATS: Seat[] = ['W', 'E', 'N'];

export function newRoomCode(): string {
  return String(100000 + Math.floor(Math.random() * 900000));
}

export const isRoomCode = (s: string) => /^\d{6}$/.test(s.trim());

/** Who sits where: host in South, then guests in the order they arrived. */
export function seatPlayers(people: Player[]): SeatMap {
  const seats: SeatMap = { N: null, E: null, S: null, W: null };
  const host = people.find((p) => p.host);
  if (host) seats.S = host;
  people
    .filter((p) => !p.host)
    .sort((a, b) => a.joinedAt - b.joinedAt)
    .slice(0, GUEST_SEATS.length)
    .forEach((p, i) => (seats[GUEST_SEATS[i]] = p));
  return seats;
}

/**
 * Seats for the next hand. The host is South; guests only ever sit West, East or North.
 * Guests still here keep their seats; a guest coming back asks for the seat they had (`seat`) and gets it if it's free;
 * anyone else fills the empty seats in the order they arrived. Seats of people who have gone are given up.
 */
export function assignSeats(prev: SeatMap | null, people: Player[]): SeatMap {
  const seats: SeatMap = { N: null, E: null, S: null, W: null };
  const host = people.find((p) => p.host);
  if (host) seats.S = host;
  const guests = people.filter((p) => !p.host).sort((a, b) => a.joinedAt - b.joinedAt);
  const placed = new Set<string>();
  for (const seat of GUEST_SEATS) {
    const was = prev?.[seat];
    const here = was && guests.find((g) => g.id === was.id);
    if (here) {
      seats[seat] = here;
      placed.add(here.id);
    }
  }
  for (const g of guests)
    if (!placed.has(g.id) && g.seat && GUEST_SEATS.includes(g.seat) && !seats[g.seat]) {
      seats[g.seat] = g;
      placed.add(g.id);
    }
  for (const g of guests) {
    if (placed.has(g.id)) continue;
    const free = GUEST_SEATS.find((s) => !seats[s]);
    if (!free) break;
    seats[free] = g;
    placed.add(g.id);
  }
  return seats;
}
