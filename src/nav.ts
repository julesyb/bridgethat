import type { DrillId } from './content/types';
import type { Difficulty } from './session';
import type { Level } from './engine/robots';

/** The app's pages. Home is the two-choice opening screen: Play and Learn. */
export type Page = 'home' | 'play' | 'learn' | 'computer' | 'friends' | 'me';

/** Everything a screen can ask the app to open. Screens emit these; App.tsx decides how. */
export type NavIntent =
  | { type: 'lesson'; id: string }
  | { type: 'test'; unitId: string }
  | { type: 'testOut'; unitId: string }
  | { type: 'review' }
  | { type: 'round'; count: number; diff: Difficulty }
  | { type: 'drill'; drill: DrillId }
  | { type: 'play'; level: Level; daily?: boolean; coached?: boolean }
  | { type: 'handReview'; index: number }
  | { type: 'learn' }
  | { type: 'playMenu' }
  | { type: 'computer' }
  | { type: 'friends' }
  | { type: 'me' };
