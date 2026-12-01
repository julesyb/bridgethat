import { View } from 'react-native';
import { font, radius, size, useTheme } from './theme';
import { Rich, T } from './kit';

export type CoachTone = 'neutral' | 'good' | 'nudge';

/** The coach's note, used in lessons and the debrief. Plain surface; green only when it confirms a right answer. */
export function Coach({ text, tone = 'neutral', title, compact }: { text: string; tone?: CoachTone; title?: string; compact?: boolean }) {
  const c = useTheme();
  const [bg, border] = tone === 'good' ? [c.goodSoft, c.goodSoft] : tone === 'nudge' ? [c.surfaceAlt, c.line] : [c.surface, c.line];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.card, padding: compact ? 12 : 16, borderWidth: 1, borderColor: border, marginBottom: compact ? 10 : 14 }}>
      {title ? <T style={{ fontFamily: font.display, fontSize: size.heading, marginBottom: 6 }}>{title}</T> : null}
      <Rich text={text} style={{ fontSize: compact ? size.small : size.body - 1, lineHeight: (compact ? size.small : size.body - 1) * 1.45 }} />
    </View>
  );
}
