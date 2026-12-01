import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

/**
 * Share a message: the system share sheet where there is one (phones, tablets, some browsers),
 * otherwise copy it to the clipboard. Returns 'copied' so the screen can say so.
 */
export async function shareOrCopy(message: string): Promise<'shared' | 'copied' | 'cancelled'> {
  try {
    if (Platform.OS !== 'web') {
      const r = await Share.share({ message });
      return r.action === Share.dismissedAction ? 'cancelled' : 'shared';
    }
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { share?: (d: { text: string }) => Promise<void> }) : null;
    if (nav?.share) {
      await nav.share({ text: message });
      return 'shared';
    }
  } catch {
    /* fall through to copying */
  }
  await Clipboard.setStringAsync(message);
  return 'copied';
}
