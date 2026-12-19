/**
 * What the computer table (PlayHand) and the live table (RoomScreen) share:
 * the pause on each finished trick, turning the table so the viewer sits at the bottom,
 * and wiring a PlayState into GameTable's screen seats.
 */
import { useEffect, useRef, useState } from 'react';
import type { Card, Seat } from '../engine/cards';
import { sameCard } from '../engine/cards';
import type { PlayedCard, PlayState } from '../engine/play';
import type { GameTableProps, SeatInfo } from '../ui/GameTable';

const ORDER: Seat[] = ['N', 'E', 'S', 'W'];

/** Turn the table so `viewer` sits at the bottom (in a live room, your own seat). */
export const toScreen = (seat: Seat, viewer: Seat): Seat => ORDER[(ORDER.indexOf(seat) - ORDER.indexOf(viewer) + 2 + 4) % 4];
export const fromScreen = (seat: Seat, viewer: Seat): Seat => ORDER[(ORDER.indexOf(seat) + ORDER.indexOf(viewer) - 2 + 4) % 4];

/** A record keyed by real seats, re-keyed by where each seat sits on screen. */
export const onScreen = <T,>(rec: Record<Seat, T>, viewer: Seat): Record<Seat, T> =>
  Object.fromEntries(ORDER.map((seat) => [toScreen(seat, viewer), rec[seat]])) as Record<Seat, T>;

export const seatInfo = (nameOf: (s: Seat) => string, avatarOf: (s: Seat) => string | undefined): Record<Seat, SeatInfo> =>
  Object.fromEntries(ORDER.map((s) => [s, { name: nameOf(s), avatar: avatarOf(s) }])) as Record<Seat, SeatInfo>;

export const TRICK_PAUSE_MS = 1200;

/**
 * A short pause on each finished trick so everyone can see who won it.
 * `holding` is true through the pause and on the render before it starts, so the trick never blinks.
 * `enabled` false stops new pauses (the hand is over or the table is not in play).
 */
export function useTrickPause(st: PlayState | null, enabled = true) {
  const [pause, setPause] = useState(false);
  const shown = useRef(0);
  useEffect(() => {
    if (!st || !enabled) return;
    // a new hand (or a state from before this one) starts the count again
    if (st.tricks.length < shown.current) shown.current = st.tricks.length;
    if (st.trick.length === 0 && st.tricks.length > shown.current) {
      shown.current = st.tricks.length;
      setPause(true);
    }
  }, [st, enabled]);
  // ends the pause in its own effect, so a new state arriving mid-pause can't cancel the timer and leave the table frozen
  useEffect(() => {
    if (!pause) return;
    const t = setTimeout(() => setPause(false), TRICK_PAUSE_MS);
    return () => clearTimeout(t);
  }, [pause]);
  const holding = !!st && st.trick.length === 0 && st.tricks.length > 0 && (pause || st.tricks.length > shown.current);
  const last = holding ? st!.tricks[st!.tricks.length - 1] : null;
  const trick: PlayedCard[] = !st ? [] : st.trick.length ? st.trick : last ? last.cards : [];
  return { pause, holding, trick, winner: last?.winner ?? null, lastCardSeat: last ? last.cards[3].seat : null };
}

/** GameTable props for a hand in play, seen from `viewer`. Seats in and out are real seats; the rotation happens here. */
export function tableProps(o: {
  st: PlayState;
  viewer: Seat;
  /** real seats whose cards are face up */
  faceUp: Seat[];
  seats: Record<Seat, SeatInfo>;
  trick: PlayedCard[];
  winner: Seat | null;
  turn: Seat | null;
  /** the seat the viewer may play from now, or null */
  active: Seat | null;
  legal: Card[];
  onPlay: (seat: Seat, card: Card) => void;
  /** the hand's dummy: the table makes room for it from the first card */
  dummy?: Seat;
}): Pick<GameTableProps, 'hands' | 'faceUp' | 'seats' | 'trick' | 'turn' | 'winner' | 'active' | 'isLegal' | 'onCard' | 'dummy'> {
  const v = o.viewer;
  return {
    dummy: o.dummy ? toScreen(o.dummy, v) : null,
    hands: onScreen(o.st.hands, v),
    faceUp: Object.fromEntries(o.faceUp.map((s) => [toScreen(s, v), true])),
    seats: onScreen(o.seats, v),
    trick: o.trick.map((t) => ({ seat: toScreen(t.seat, v), card: t.card })),
    turn: o.turn ? toScreen(o.turn, v) : null,
    winner: o.winner ? toScreen(o.winner, v) : null,
    active: o.active ? toScreen(o.active, v) : null,
    isLegal: (seat, cd) => !!o.active && fromScreen(seat, v) === o.active && o.legal.some((l) => sameCard(l, cd)),
    onCard: (seat, cd) => o.onPlay(fromScreen(seat, v), cd),
  };
}
