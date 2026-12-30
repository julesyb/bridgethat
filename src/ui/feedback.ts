/** Sound effects and haptics. Sound has its own button on the game screens; vibration is in Settings. */
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

export type Cue = 'right' | 'wrong' | 'card' | 'tap' | 'complete' | 'deal';

const SOURCES: Record<Cue, number> = {
  right: require('../../assets/sounds/right.wav'),
  wrong: require('../../assets/sounds/wrong.wav'),
  /** a soft swoosh as a card goes to the table */
  card: require('../../assets/sounds/card.wav'),
  tap: require('../../assets/sounds/tap.wav'),
  complete: require('../../assets/sounds/complete.wav'),
  /** a soft riffle, like picking up your cards, once when a new hand is dealt */
  deal: require('../../assets/sounds/deal.wav'),
};

const players: Partial<Record<Cue, AudioPlayer>> = {};
let modeSet = false;

function player(cue: Cue): AudioPlayer | null {
  try {
    if (!modeSet) {
      modeSet = true;
      // respect the silent switch and never interrupt the learner's music
      setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' } as never).catch(() => {});
    }
    if (!players[cue]) {
      // Keep the phone's audio session on between sounds. Without this, iOS switches audio off after every sound and
      // back on for the next, dozens of times a hand with a sound on each card, and that switching is slow. The players
      // also report their position only rarely: the sounds are short and nothing here listens.
      const p = createAudioPlayer(SOURCES[cue], { keepAudioSessionActive: true, updateInterval: 10_000 });
      // the card swoosh and the deal riffle sit low, easy to miss; right/wrong stay clearer
      p.volume = cue === 'card' ? 0.3 : cue === 'deal' ? 0.35 : cue === 'tap' ? 0.45 : 0.6;
      players[cue] = p;
    }
    return players[cue]!;
  } catch {
    return null;
  }
}

export function cue(kind: Cue, prefs: { sounds: boolean; haptics: boolean }) {
  if (prefs.sounds) {
    const p = player(kind);
    if (p) {
      p.seekTo(0).catch(() => {});
      p.play();
    }
  }
  if (prefs.haptics && Platform.OS !== 'web') {
    try {
      if (kind === 'right' || kind === 'complete') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      else if (kind === 'wrong') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      /* unsupported */
    }
  }
}
