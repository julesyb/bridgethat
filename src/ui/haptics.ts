import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export function buzz(kind: 'right' | 'wrong' | 'tap', enabled: boolean) {
  if (!enabled || Platform.OS === 'web') return;
  try {
    if (kind === 'right') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'wrong') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else Haptics.selectionAsync();
  } catch {
    /* not supported */
  }
}
