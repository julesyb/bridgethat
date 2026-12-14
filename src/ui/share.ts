import { Linking, Platform, Share } from 'react-native';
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

/** Copy a short piece of text (a link, a game PIN). */
export async function copyText(text: string): Promise<void> {
  await Clipboard.setStringAsync(text);
}

/** True where a text message can be started from here: phones and tablets, not a desktop browser. */
export function canText(): boolean {
  if (Platform.OS !== 'web') return true;
  return typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/** Open the phone's messages app with the invitation already written. Returns false when it could not. */
export async function textMessage(message: string): Promise<boolean> {
  const ios = Platform.OS === 'ios' || (typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent ?? ''));
  const url = `sms:${ios ? '&' : '?'}body=${encodeURIComponent(message)}`;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
