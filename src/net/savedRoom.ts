/** The saved seat at a live table, as stored on the device. Pure, so it can be tested; storage is in saved.ts. */
import type { Seat } from '../engine/cards';
import type { Table } from './table';

export interface SavedRoom {
  v: 1;
  code: string;
  host: boolean;
  name: string;
  expect?: number;
  /** your player id at the table: the host keeps your seat by it */
  id: string;
  joinedAt: number;
  seat?: Seat;
  /** host only: the table as it last was */
  table?: Table;
  /** when this was saved (ms) */
  at: number;
}

export const ROOM_KEY = 'bridge-that-room-v1';
/** a table left alone this long is not rejoined */
export const ROOM_TTL_MS = 3 * 60 * 60 * 1000;

/** Read a saved table back; anything unreadable, from another version, or too old is ignored. */
export function parseSavedRoom(raw: string | null, now = Date.now()): SavedRoom | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw);
    if (!r || r.v !== 1 || typeof r.code !== 'string' || typeof r.id !== 'string' || typeof r.host !== 'boolean' || typeof r.at !== 'number') return null;
    if (now - r.at > ROOM_TTL_MS) return null;
    return r as SavedRoom;
  } catch {
    return null;
  }
}
