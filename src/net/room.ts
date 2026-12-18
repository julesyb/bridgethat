/**
 * Live tables with friends. A 6-digit code names a relay channel; everyone at the table joins it.
 * The host's phone runs the game (deal, auction, robots for empty seats, the rules). After each call and card it
 * sends every player their own view of the table (their cards, and dummy once it is down), sealed so only they can
 * open it. Guests send their calls and cards to the host, sealed and signed, so nobody can act for anyone else.
 * Nothing is stored anywhere: when everyone leaves, the room is gone.
 */
import 'react-native-url-polyfill/auto';
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { RELAY_KEY, RELAY_URL } from './config';
import { seal, type Keys, type Sealed } from './seal';
import type { Card, Seat } from '../engine/cards';
import type { Call } from '../engine/auction';
import type { Table } from './table';

export { newRoomCode, isRoomCode, seatPlayers, assignSeats, type Player, type SeatMap } from './seating';
import type { Player } from './seating';

/** From the host to one player, sealed for them. */
export type HostMessage =
  /** that player's view of the table (seats, their cards, the auction, the play) after each change, and again every few seconds */
  | { t: 'table'; table: Table }
  /** the host has ended the table */
  | { t: 'end' };

/** From a guest to the host, sealed for the host. The host knows who sent it from the seal, never from the message. */
export type GuestMessage =
  /** a guest who has just (re)connected asks the host for the table */
  | { t: 'sync-request' }
  /** a call in the auction, checked and applied by the host */
  | { t: 'call'; seat: Seat; call: Call }
  /** a card, checked and applied by the host */
  | { t: 'play'; seat: Seat; card: Card }
  /** declarer claims the rest of the tricks; the host checks every card left is a sure winner */
  | { t: 'claim' }
  /** let the computer play for `id`, who has kept the table waiting too long */
  | { t: 'replace'; id: string }
  /** the sender takes back the seat the computer was playing for them */
  | { t: 'back' }
  /** the sender is leaving the table for good: the computer takes their seat at once */
  | { t: 'leave' };

/** What actually crosses the relay: a message sealed by `from` for `to` (player ids). Anything else is ignored. */
export interface Envelope extends Sealed {
  t: 'box';
  from: string;
  to: string;
}

export const isEnvelope = (m: unknown): m is Envelope => {
  const e = m as Envelope;
  return !!e && e.t === 'box' && typeof e.from === 'string' && typeof e.to === 'string' && typeof e.n === 'string' && typeof e.c === 'string';
};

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
    private keys: Keys,
    private handlers: { onPeople: (p: Player[]) => void; onMessage: (m: Envelope) => void; onStatus: (s: RoomStatus) => void },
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
      // everything anyone has said about themselves: whom to trust is the screen's call (see trust.ts)
      const state = ch.presenceState<Player>();
      this.handlers.onPeople(Object.values(state).flat());
    })
      .on('broadcast', { event: 'msg' }, ({ payload }) => {
        // only sealed messages addressed to us; anything else on the channel is someone else's or noise
        if (ch === this.channel && isEnvelope(payload) && payload.to === this.me.id) this.handlers.onMessage(payload);
      })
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

  /**
   * Join again after the app has been in the background. A phone puts the app to sleep, and its connection
   * usually dies without anyone noticing until the relay's next heartbeat, so the room starts afresh at once.
   */
  wake() {
    if (!this.closed) this.restart();
  }

  /** Update what others see of us (a seat to come back to after a reload). */
  updateMe(me: Player) {
    this.me = me;
    if (this.status === 'live') this.channel.track(me).catch(() => {});
  }

  /** Seal `m` for player `to` (whose public key is `pk`) and send it. */
  sendTo(to: string, pk: string, m: HostMessage | GuestMessage) {
    const payload: Envelope = { t: 'box', from: this.me.id, to, ...seal(m, pk, this.keys) };
    return this.channel?.send({ type: 'broadcast', event: 'msg', payload }).catch(() => 'error');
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
