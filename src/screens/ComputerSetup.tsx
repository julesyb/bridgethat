/** Play with computer: pick a level (or today's hand), then straight to the table. */
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { font, radius, size, useTheme } from '../ui/theme';
import { LEVELS, type Level } from '../engine/robots';
import type { NavIntent } from '../nav';

export function ComputerSetup({ go, onBack }: { go: (a: NavIntent) => void; onBack: () => void }) {
  const c = useTheme();
  const choice = (level: Level, title: string, blurb: string) => (
    <Pressable
      key={level}
      onPress={() => go({ type: 'play', level })}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => ({ backgroundColor: pressed ? c.surfaceAlt : c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, padding: 20, minHeight: 88 })}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: size.title, color: c.ink }}>{title}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>{blurb}</Text>
    </Pressable>
  );
  return (
    <Screen title="Play with computer" onBack={onBack}>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginBottom: 16, lineHeight: size.body * 1.4 }}>
        Plain bridge: you sit South and play the hand, and partner's cards go face up as dummy after the opening lead. Choose how strong the robots are:
      </Text>
      <View style={{ gap: 12 }}>{LEVELS.map((l) => choice(l.id, l.title, l.blurb))}</View>
    </Screen>
  );
}
