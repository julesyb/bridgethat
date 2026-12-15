import type { Level } from './engine/robots';
import type { LoggedHand } from './engine/review';
import type { GameMode, ScoreRow } from './engine/scorePad';

/** A finished sitting's score sheet. */
export interface PastSheet {
  date: string;
  mode: GameMode;
  we: number;
  they: number;
  rows: ScoreRow[];
}
import type { BiddingSystem } from './engine/bidding';
import { newAvatarSeed } from './ui/Avatar';
import type { Lang } from './i18n';
import type { Session } from './session';
/** Learner progress, saved on the device. No accounts, no server, no paywall. */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';

export type PathMode = 'deep' | 'quick';

export const PATH_OPTIONS: { label: string; value: PathMode }[] = [
  { label: 'Quick Start', value: 'quick' },
  { label: 'Deep Dive', value: 'deep' },
];
export type ThemePref = 'system' | 'light' | 'dark';

/** Spaced-repetition record for one question (Leitner box). */
export interface ItemRecord {
  box: number; // 0..5
  due: string; // YYYY-MM-DD
  seen: number;
  misses: number;
}

/** A lesson left partway: the lesson as it was dealt, the step to pick up at and the answers so far. */
export interface LessonSpot {
  lessonId: string;
  session: Session;
  at: number;
  answers: { key?: string; correct: boolean }[];
}

export interface Progress {
  version: 1;
  onboarded: boolean;
  placement: 'pending' | 'done' | 'skipped';
  path: PathMode;
  dailyGoal: number;
  unlockAll: boolean;
  /** set once hints moved to the in-game bulb button (they start off) */
  controlsV2?: boolean;
  /** Count points: marks each honour with its points and shows the sum on the bidding screen */
  countPoints?: boolean;
  theme: ThemePref;
  /** set once light became the starting look: anyone still on the old automatic default moves to light, and can pick Auto again */
  lightDefault?: boolean;
  haptics: boolean;
  sounds: boolean;
  /** first name shown on challenge links (optional, stays on device) */
  name: string;
  /** coach tips while playing hands */
  tips: boolean;
  /** show tricks won on the table and points at the end */
  showScore: boolean;
  /** how strong the computer opponents are */
  robots: Level;
  /** how the computer bids and the coach explains: Standard American or Acol */
  system: BiddingSystem;
  /** how a game against the computer is scored: Chicago rounds or single hands (undefined until chosen, the first time) */
  game?: 'chicago' | 'rubber' | 'single';
  /** against the computer: a Redeal button during the bidding swaps the hand for a new one (on unless turned off) */
  redeal?: boolean;
  /** against the computer: an Undo button takes back your last call or card, as many times as you like (on unless turned off) */
  undo?: boolean;
  /** seed for your generated avatar ('' until you choose one) */
  avatar: string;
  /** 1 = standard, 1.15 = large, 1.3 = extra large */
  textScale: number;
  /** the app's language; unset follows the device */
  lang?: Lang;
  xp: number;
  xpByDay: Record<string, number>;
  streak: number;
  bestStreak: number;
  lastActiveDay: string | null;
  lessons: Record<string, { done: boolean; best: number; attempts: number }>;
  /** the lesson you were partway through, so opening it again picks up at the same step */
  lessonSpot?: LessonSpot;
  unitTests: Record<string, { passed: boolean; best: number; attempts: number }>;
  items: Record<string, ItemRecord>;
  answered: number;
  correct: number;
  drills: Record<string, { played: number; correct: number }>;
  daily: Record<string, number>;
  /** Today's hand: tricks taken, by day */
  dailyHands: Record<string, number>;
  /** hands played with the computer, newest last, kept on this device for Learn from today's hands */
  handLog: LoggedHand[];
  /** finished sittings against the computer, newest last (last 20): the score sheet as it stood at the end */
  sheets: PastSheet[];
  rounds: { played: number; best: number };
  hands: { played: number; made: number };
  /** your side's results on finished hands: made it or beat it is a win; a tie only happens against a friend's challenge */
  record: { won: number; lost: number; tied: number };
}

const KEY = 'bridge-that-progress-v1';

export const freshProgress = (): Progress => ({
  version: 1,
  onboarded: false,
  placement: 'skipped',
  path: 'deep',
  dailyGoal: 50,
  unlockAll: true,
  theme: 'light',
  lightDefault: true,
  haptics: true,
  sounds: true,
  tips: false,
  showScore: true,
  robots: 'intermediate',
  system: 'standard',
  avatar: '',
  name: '',
  textScale: 1,
  xp: 0,
  xpByDay: {},
  streak: 0,
  bestStreak: 0,
  lastActiveDay: null,
  lessons: {},
  unitTests: {},
  items: {},
  answered: 0,
  correct: 0,
  drills: {},
  daily: {},
  dailyHands: {},
  handLog: [],
  sheets: [],
  rounds: { played: 0, best: 0 },
  hands: { played: 0, made: 0 },
  record: { won: 0, lost: 0, tied: 0 },
});

/** Settings > Text size: Standard, Large, Larger, Largest. Body text 16, 18, 21, 23. */
export const TEXT_SCALES = [1, 1.125, 1.3125, 1.4375] as const;

export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dayOffset(n: number, from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return today(d);
}

/** Streak as shown now: it survives until the end of the day after your last active day. */
export function liveStreak(p: Progress): number {
  if (!p.lastActiveDay) return 0;
  return p.lastActiveDay === today() || p.lastActiveDay === dayOffset(-1) ? p.streak : 0;
}

export function addXp(p: Progress, amount: number): Progress {
  if (amount <= 0) return p;
  const t = today();
  let streak = p.streak;
  if (p.lastActiveDay !== t) streak = p.lastActiveDay === dayOffset(-1) ? p.streak + 1 : 1;
  return {
    ...p,
    xp: p.xp + amount,
    xpByDay: { ...p.xpByDay, [t]: (p.xpByDay[t] ?? 0) + amount },
    streak,
    bestStreak: Math.max(p.bestStreak, streak),
    lastActiveDay: t,
  };
}

export function levelInfo(xp: number): { level: number; into: number; need: number } {
  let lv = 1;
  let need = 100;
  let rest = xp;
  while (rest >= need) {
    rest -= need;
    lv++;
    need = Math.round(need * 1.15);
  }
  return { level: lv, into: rest, need };
}

interface Ctx {
  p: Progress;
  ready: boolean;
  update: (fn: (p: Progress) => Progress) => void;
  reset: () => void;
}

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Progress>(freshProgress);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          const saved = JSON.parse(raw);
          // one path with every module open, and hints off until the player turns them on in a game
          const moved = saved.controlsV2 ? {} : { tips: false, controlsV2: true };
          // text sizes moved down a step (Standard is now a normal size): keep anyone who chose Large or Largest at the size they had
          const scale = saved.textScale === 1.15 ? TEXT_SCALES[2] : saved.textScale === 1.3 ? TEXT_SCALES[3] : saved.textScale;
          const look = saved.lightDefault ? {} : { lightDefault: true, ...(saved.theme === 'system' || !saved.theme ? { theme: 'light' as ThemePref } : null) };
          setP({ ...freshProgress(), ...saved, ...moved, ...look, ...(scale !== undefined ? { textScale: scale } : null), unlockAll: true, path: 'deep' });
        }
        // everyone gets a character to start with; change it in Settings
        setP((x) => (x.avatar ? x : { ...x, avatar: newAvatarSeed() }));
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  // Save shortly after changes settle, so a burst of updates is one write.
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {}), 400);
    return () => clearTimeout(t);
  }, [p]);
  // and right away when the app goes to the background or the tab is hidden, so nothing is lost if it's closed
  const latest = useRef(p);
  latest.current = p;
  useEffect(() => {
    const flush = () => loaded.current && AsyncStorage.setItem(KEY, JSON.stringify(latest.current)).catch(() => {});
    const sub = AppState.addEventListener('change', (st) => st !== 'active' && flush());
    const onHide = () => document.visibilityState === 'hidden' && flush();
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', onHide);
    return () => {
      sub.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', onHide);
    };
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => setP((old) => fn(old)), []);
  const reset = useCallback(() => setP({ ...freshProgress(), onboarded: false }), []);
  return <ProgressContext.Provider value={{ p, ready, update, reset }}>{children}</ProgressContext.Provider>;
}

export function useProgress(): Ctx {
  const c = useContext(ProgressContext);
  if (!c) throw new Error('useProgress outside provider');
  return c;
}

export type HandResult = 'won' | 'lost' | 'tied';
export function recordResult(p: Progress, r: HandResult): Progress {
  return { ...p, record: { ...p.record, [r]: p.record[r] + 1 } };
}
