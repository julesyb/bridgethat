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

export { newRoomCode, isRoomCode, seatPlayers, type Player, type SeatMap } from './seating';
import type { Player } from './seating';

export type RoomMessage =
  /** host to everyone: the whole table (seats, deal, auction, play) after each change */
  | { t: 'table'; table: Table }
  /** a guest's call in the auction, checked and applied by the host */
  | { t: 'call'; seat: Seat; call: Call; from: string }
  /** a guest's card, checked and applied by the host */
  | { t: 'play'; seat: Seat; card: Card; from: string }
  | { t: 'end' };

let client: SupabaseClient | null = null;
const relay = () => (client ??= createClient(RELAY_URL, RELAY_KEY, { auth: { persistSession: false } }));

export class Room {
  private channel: RealtimeChannel;
  constructor(
    readonly code: string,
    readonly me: Player,
    handlers: { onPeople: (p: Player[]) => void; onMessage: (m: RoomMessage) => void; onStatus: (s: 'connecting' | 'live' | 'error') => void },
  ) {
    handlers.onStatus('connecting');
    this.channel = relay().channel(`bridgethat-${code}`, { config: { broadcast: { self: false }, presence: { key: me.id } } });
    this.channel
      .on('presence', { event: 'sync' }, () => {
        const state = this.channel.presenceState<Player>();
        handlers.onPeople(Object.values(state).map((list) => list[0]));
      })
      .on('broadcast', { event: 'msg' }, ({ payload }) => handlers.onMessage(payload as RoomMessage))
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await this.channel.track(me);
          handlers.onStatus('live');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') handlers.onStatus('error');
      });
  }

  send(m: RoomMessage) {
    return this.channel.send({ type: 'broadcast', event: 'msg', payload: m });
  }

  leave() {
    this.channel.untrack().catch(() => {});
    relay().removeChannel(this.channel).catch(() => {});
  }
}
