import type { DrillId } from './content/types';
import type { Difficulty } from './session';

export type Tab = 'home' | 'learn' | 'practice' | 'play' | 'me';

/** Everything a screen can ask the app to open. Screens emit these; App.tsx decides how. */
export type NavIntent =
  | { type: 'lesson'; id: string }
  | { type: 'test'; unitId: string }
  | { type: 'testOut'; unitId: string }
  | { type: 'review' }
  | { type: 'round'; count: number; diff: Difficulty }
  | { type: 'daily' }
  | { type: 'drill'; drill: DrillId }
  | { type: 'play' }
  | { type: 'tab'; tab: Tab };
