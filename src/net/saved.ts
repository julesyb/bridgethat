/**
 * The live table this device is sitting at, kept so a reload (or the app restarting) rejoins the same seat.
 * On the web it lives in sessionStorage, so it belongs to this browser tab only; on phones in AsyncStorage.
 * The host also keeps the whole table, so a host who reloads carries on with the same hand.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { parseSavedRoom, ROOM_KEY as KEY, type SavedRoom } from './savedRoom';

export type { SavedRoom };

const web = () => (Platform.OS === 'web' && typeof sessionStorage !== 'undefined' ? sessionStorage : null);

export async function loadRoom(): Promise<SavedRoom | null> {
  try {
    const s = web();
    const raw = s ? s.getItem(KEY) : await AsyncStorage.getItem(KEY);
    const r = parseSavedRoom(raw);
    if (!r && raw) await clearRoom();
    return r;
  } catch {
    return null;
  }
}

export function saveRoom(r: Omit<SavedRoom, 'v' | 'at'>) {
  const raw = JSON.stringify({ ...r, v: 1, at: Date.now() });
  try {
    const s = web();
    if (s) s.setItem(KEY, raw);
    else AsyncStorage.setItem(KEY, raw).catch(() => {});
  } catch {
    // storage full or blocked: the table still works, it just won't survive a reload
  }
}

export async function clearRoom() {
  try {
    const s = web();
    if (s) s.removeItem(KEY);
    else await AsyncStorage.removeItem(KEY);
  } catch {
    // nothing to do
  }
}
