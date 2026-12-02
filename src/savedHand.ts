/**
 * Keeps an unfinished hand against the computer on the device (see engine/savedHand.ts for what is kept).
 * Writes are debounced and flushed when the app goes to the background; reads come from memory after the first.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { HAND_KEY, parseSavedHand, type SavedHand } from './engine/savedHand';

export type { SavedHand };

/** undefined until read from storage once */
let cache: SavedHand | null | undefined;
let timer: ReturnType<typeof setTimeout> | null = null;
let hooked = false;

const write = () => {
  timer = null;
  const h = cache;
  (h ? AsyncStorage.setItem(HAND_KEY, JSON.stringify(h)) : AsyncStorage.removeItem(HAND_KEY)).catch(() => {});
};

function flush() {
  if (!timer) return;
  clearTimeout(timer);
  write();
}

function hook() {
  if (hooked) return;
  hooked = true;
  AppState.addEventListener('change', (s) => s !== 'active' && flush());
  if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
}

export async function loadHand(): Promise<SavedHand | null> {
  if (cache !== undefined) return cache;
  try {
    const raw = await AsyncStorage.getItem(HAND_KEY);
    cache = parseSavedHand(raw);
    if (!cache && raw) AsyncStorage.removeItem(HAND_KEY).catch(() => {});
  } catch {
    cache = null;
  }
  return cache;
}

export function saveHand(h: Omit<SavedHand, 'v' | 'at'>) {
  hook();
  cache = { ...h, v: 1, at: Date.now() };
  if (timer) clearTimeout(timer);
  timer = setTimeout(write, 400);
}

export function clearHand() {
  cache = null;
  if (timer) clearTimeout(timer);
  timer = null;
  AsyncStorage.removeItem(HAND_KEY).catch(() => {});
}
