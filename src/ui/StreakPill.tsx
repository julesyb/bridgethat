import { Text, View } from 'react-native';
import { font, useTheme } from './theme';
import { shadow } from './kit';
import { IconFlame } from './icons';
import { dayOffset, liveStreak, useProgress } from '../progress';

export function StreakPill() {
  const c = useTheme();
  const { p } = useProgress();
  const s = liveStreak(p);
  const days = [-6, -5, -4, -3, -2, -1, 0].map((n) => (p.xpByDay[dayOffset(n)] ?? 0) > 0);
  return (
    <View accessibilityLabel={`${s} day streak`} style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.surface, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14 }, shadow(c.dark)]}>
      <IconFlame color={c.gold} size={18} />
      <Text style={{ fontFamily: font.serif, fontSize: 20, color: c.dark ? c.gold : c.goldDeep }}>{s}</Text>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {days.map((on, i) => (
          <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: on ? c.gold : c.line }} />
        ))}
      </View>
    </View>
  );
}
