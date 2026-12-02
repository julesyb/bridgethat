/** Play with computer: pick how strong the computer is, then straight to the table. */
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { font, radius, size, useTheme } from '../ui/theme';
import { LEVELS, type Level } from '../engine/robots';
import { useProgress } from '../progress';
import { t } from '../i18n';

export function ComputerLevel({ onPick, onBack }: { onPick: (level: Level) => void; onBack: () => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  return (
    <Screen title={t('level.title')} onBack={onBack}>
      <View style={{ gap: 12, marginTop: 8 }}>
        {LEVELS.map((l) => {
          const last = l.id === p.robots;
          return (
            <Pressable
              key={l.id}
              onPress={() => {
                update((x) => ({ ...x, robots: l.id }));
                onPick(l.id);
              }}
              accessibilityRole="button"
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                minHeight: 76,
                borderRadius: radius.card + 4,
                borderWidth: last ? 2.5 : 1.5,
                borderColor: last ? c.primary : c.lineControl,
                backgroundColor: hovered ? c.surfaceAlt : c.surface,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ scale: pressed ? 0.985 : 1 }],
              })}
            >
              <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{t(`level.${l.id}`)}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
