import { Text, View } from 'react-native';
import { font, size, useTheme } from './theme';
import { Rich } from './kit';

export type CoachTone = 'neutral' | 'good' | 'nudge';

/** The coach's speech bubble, used in lessons, during play and in the debrief. */
export function Coach({ text, tone = 'neutral', title, compact }: { text: string; tone?: CoachTone; title?: string; compact?: boolean }) {
  const c = useTheme();
  const look = { neutral: [c.surface, c.line], good: [c.goodSoft, c.good], nudge: [c.accentSoft, c.accent] }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: compact ? 10 : 14 }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
        <Text style={{ color: c.onPrimary, fontFamily: font.bold, fontSize: size.small }}>{'♣'}</Text>
      </View>
      <View style={{ flex: 1, backgroundColor: look[0], borderRadius: 18, borderTopLeftRadius: 4, padding: compact ? 12 : 14, borderWidth: 1, borderColor: look[1] }}>
        {title ? <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink, marginBottom: 6 }}>{title}</Text> : null}
        <Rich text={text} style={{ fontSize: compact ? size.small : size.body - 1 }} />
      </View>
    </View>
  );
}
