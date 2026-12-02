/**
 * Play with computer: carry on the game you left, or pick how strong the computer is and start a new one.
 */
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { font, radius, size, useTheme } from '../ui/theme';
import { LEVELS, type Level } from '../engine/robots';
import { useProgress } from '../progress';
import type { SavedHand } from '../savedHand';
import { t } from '../i18n';

export function ComputerLevel({ onPick, onBack, saved, onContinue }: { onPick: (level: Level) => void; onBack: () => void; saved?: SavedHand | null; onContinue?: () => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  return (
    <Screen title={t('level.title')} onBack={onBack}>
      {saved && onContinue ? (
        <>
          <Pressable
            onPress={onContinue}
            accessibilityRole="button"
            accessibilityLabel={t('level.continue')}
            style={({ pressed }) => ({ marginTop: 8, borderRadius: radius.card + 4, backgroundColor: c.primary, paddingVertical: 18, paddingHorizontal: 20, transform: [{ scale: pressed ? 0.985 : 1 }] })}
          >
            <Text style={{ fontFamily: font.display, fontSize: size.title - 2, color: c.onPrimary }}>{t('level.continue')}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.onPrimary, opacity: 0.9, marginTop: 4 }}>
              {[
                t('bid.explainBoard', { n: saved.fresh.board }),
                saved.level ? t(`level.${saved.level}`) : null,
                saved.session.hands ? t('level.scoreLine', { we: saved.session.we, they: saved.session.they }) : null,
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </Text>
          </Pressable>
          <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.inkSoft, marginTop: 24 }}>{t('level.newGame')}</Text>
        </>
      ) : null}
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
