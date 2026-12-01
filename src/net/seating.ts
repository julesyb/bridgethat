/** Pure helpers for live tables: room codes and who sits where. */
import type { Seat } from '../engine/cards';

export interface Player {
  id: string;
  name: string;
  host: boolean;
  joinedAt: number;
  /** seed for their generated avatar */
  avatar?: string;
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
