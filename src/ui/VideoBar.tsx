/**
 * Video at a table with friends is on the website only for now (VideoBar.web.tsx); the phone apps show nothing.
 */
import type { MutableRefObject } from 'react';
import type { VideoSignal } from '../net/room';

export interface VideoBarProps {
  me: string;
  /** everyone else at the table right now, by id */
  present: string[];
  /** a player's label, such as "West · Gus" */
  label: (id: string) => string;
  send: (s: VideoSignal) => void;
  /** the room hands each incoming video message to whatever this holds */
  inbox: MutableRefObject<((s: VideoSignal) => void) | null>;
  /** space to leave at the top (the table header) */
  top: number;
}

export function VideoBar(_: VideoBarProps) {
  return null;
}
