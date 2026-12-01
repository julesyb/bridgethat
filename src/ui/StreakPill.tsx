import { Text, View } from 'react-native';
import { font, radius, size, useTheme } from './theme';
import { IconFlame } from './icons';
import { liveStreak, useProgress } from '../progress';

export function StreakPill() {
  const c = useTheme();
  const { p } = useProgress();
  const s = liveStreak(p);
  return (
    <View accessibilityLabel={`${s} day streak`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: s ? c.accentSoft : c.surfaceAlt, borderRadius: radius.chip, paddingVertical: 8, paddingHorizontal: 14 }}>
      <IconFlame color={s ? c.accent : c.inkSoft} size={20} />
      <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: s ? c.accent : c.inkSoft }}>{s}</Text>
    </View>
  );
}
