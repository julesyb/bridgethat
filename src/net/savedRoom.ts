/** The saved seat at a live table, as stored on the device. Pure, so it can be tested; storage is in saved.ts. */
import type { Seat } from '../engine/cards';
import type { Table } from './table';
import { validKey, validKeys, type Keys } from './seal';
import type { HostKey, Pins } from './trust';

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
  /** this device's key pair at the table, so after a reload the others still know it is you */
  keys?: Keys;
  /** guest only: the host this device trusts */
  hostKey?: HostKey;
  /** host only: each player's key, as first seen */
  pins?: Pins;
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
    // keys that do not read back are dropped: the device makes new ones and joins as a newcomer would
    if (r.keys !== undefined && !validKeys(r.keys)) delete r.keys;
    if (r.hostKey !== undefined && !(r.hostKey && typeof r.hostKey.id === 'string' && validKey(r.hostKey.pk))) delete r.hostKey;
    if (r.pins !== undefined && !(r.pins && typeof r.pins === 'object' && Object.values(r.pins).every(validKey))) delete r.pins;
    return r as SavedRoom;
  } catch {
    return null;
  }
}
