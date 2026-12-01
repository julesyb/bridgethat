/** Play with computer: pick how strong the robots are, then straight to the table. */
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { font, radius, size, useTheme } from '../ui/theme';
import { IconChevron } from '../ui/icons';
import { LEVELS } from '../engine/robots';
import type { NavIntent } from '../nav';

export function ComputerSetup({ go, onBack }: { go: (a: NavIntent) => void; onBack: () => void }) {
  const c = useTheme();
  return (
    <Screen title="Play with computer" onBack={onBack}>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, lineHeight: size.body * 1.45, marginBottom: 20 }}>
        You play the hand from South. Partner's cards go face up after the opening lead.
      </Text>
      <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginBottom: 8 }}>How strong are your opponents?</Text>
      <View style={{ backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
        {LEVELS.map((l, i) => (
          <Pressable
            key={l.id}
            onPress={() => go({ type: 'play', level: l.id })}
            accessibilityRole="button"
            accessibilityLabel={l.title}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingVertical: 16,
              paddingHorizontal: 18,
              minHeight: 72,
              borderTopWidth: i ? 1 : 0,
              borderTopColor: c.line,
              backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent',
            })}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{l.title}</Text>
              <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 2 }}>{l.blurb}</Text>
            </View>
            <IconChevron color={c.inkFaint} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
