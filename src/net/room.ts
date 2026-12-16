/**
 * Live tables with friends. A 6-digit code names a relay channel; everyone at the table joins it.
 * The host's phone runs the game (deal, auction, robots for empty seats, the rules) and sends the whole table
 * to everyone after each call and card. Guests send their calls and cards to the host. Nothing is stored anywhere:
 * when everyone leaves, the room is gone.
 */
import 'react-native-url-polyfill/auto';
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { RELAY_KEY, RELAY_URL } from './config';
import type { Card, Seat } from '../engine/cards';
import type { Call } from '../engine/auction';
import type { Table } from './table';

export { newRoomCode, isRoomCode, seatPlayers, assignSeats, type Player, type SeatMap } from './seating';
import type { Player } from './seating';

export type RoomMessage =
  /** host to everyone: the whole table (seats, deal, auction, play) after each change, and again every few seconds */
  | { t: 'table'; table: Table }
  /** a guest who has just (re)connected asks the host for the whole table */
  | { t: 'sync-request'; from: string }
  /** a guest's call in the auction, checked and applied by the host */
  | { t: 'call'; seat: Seat; call: Call; from: string }
  /** a guest's card, checked and applied by the host */
  | { t: 'play'; seat: Seat; card: Card; from: string }
  /** declarer claims the rest of the tricks; the host checks every card left is a sure winner */
  | { t: 'claim'; from: string }
  /** a player asks the host to let the computer play for `id`, who has kept the table waiting too long */
  | { t: 'replace'; id: string; from: string }
  /** a player the computer was playing for takes their seat back */
  | { t: 'back'; from: string }
  /** a guest is leaving the table for good: the computer takes their seat at once */
  | { t: 'leave'; from: string }
  | { t: 'end' };

export type RoomStatus = 'connecting' | 'live' | 'error';

let client: SupabaseClient | null = null;
const relay = () => (client ??= createClient(RELAY_URL, RELAY_KEY, { auth: { persistSession: false } }));

/** How long a channel may stay down before it is thrown away and joined afresh (the relay also retries on its own). */
const RESTART_AFTER_MS = 12000;

export class Room {
  private channel!: RealtimeChannel;
  private status: RoomStatus = 'connecting';
  private closed = false;
  private watchdog: ReturnType<typeof setTimeout> | null = null;
  // the browser knows about a lost connection long before the relay's heartbeat does
  private onOnline = () => this.status !== 'live' && this.restart();
  private onOffline = () => this.setStatus('error');
  constructor(
    readonly code: string,
    private me: Player,
    private handlers: { onPeople: (p: Player[]) => void; onMessage: (m: RoomMessage) => void; onStatus: (s: RoomStatus) => void },
  ) {
    this.setStatus('connecting');
    this.connect();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('online', this.onOnline);
      window.addEventListener('offline', this.onOffline);
    }
  }

  private connect() {
    const ch = relay().channel(`bridgethat-${this.code}`, { config: { broadcast: { self: false }, presence: { key: this.me.id } } });
    this.channel = ch;
    ch.on('presence', { event: 'sync' }, () => {
      if (ch !== this.channel) return;
      const state = ch.presenceState<Player>();
      this.handlers.onPeople(Object.values(state).map((list) => list[0]));
    })
      .on('broadcast', { event: 'msg' }, ({ payload }) => ch === this.channel && this.handlers.onMessage(payload as RoomMessage))
      .subscribe(async (status) => {
        if (ch !== this.channel || this.closed) return;
        if (status === 'SUBSCRIBED') {
          // presence is gone after a rejoin, so say we're here every time
          await ch.track(this.me).catch(() => {});
          this.setStatus('live');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') this.setStatus('error');
      });
  }

  private setStatus(s: RoomStatus) {
    this.status = s;
    this.handlers.onStatus(s);
    if (this.watchdog) clearTimeout(this.watchdog);
    this.watchdog = s === 'live' || this.closed ? null : setTimeout(() => this.restart(), RESTART_AFTER_MS);
  }

  /** Drop the channel and join it again from scratch. */
  private async restart() {
    if (this.closed) return;
    const old = this.channel;
    this.channel = null as unknown as RealtimeChannel; // ignore anything the old channel still reports
    await relay().removeChannel(old).catch(() => {});
    if (this.closed) return;
    this.setStatus('connecting');
    this.connect();
  }

  /** Update what others see of us (a seat to come back to after a reload). */
  updateMe(me: Player) {
    this.me = me;
    if (this.status === 'live') this.channel.track(me).catch(() => {});
  }

  send(m: RoomMessage) {
    return this.channel?.send({ type: 'broadcast', event: 'msg', payload: m }).catch(() => 'error');
  }

  leave() {
    this.closed = true;
    if (this.watchdog) clearTimeout(this.watchdog);
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('online', this.onOnline);
      window.removeEventListener('offline', this.onOffline);
    }
    if (!this.channel) return;
    this.channel.untrack().catch(() => {});
    relay().removeChannel(this.channel).catch(() => {});
  }
}
