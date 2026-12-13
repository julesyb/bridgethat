/**
 * Play with the computer: carry on the game you left, or pick a level and start a new one.
 * The game type (Chicago or single hands) is a two-way switch above the levels.
 */
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { MenuRow } from '../ui/MenuRow';
import { Eyebrow, Seg } from '../ui/kit';
import { GlyphPlay, IconChevron } from '../ui/icons';
import { font, radius, size, useTheme } from '../ui/theme';
import { LEVELS, type Level } from '../engine/robots';
import { useProgress } from '../progress';
import type { SavedHand } from '../savedHand';
import { t } from '../i18n';

type Game = 'chicago' | 'single';

export function ComputerLevel({ onPick, onBack, saved, onContinue }: { onPick: (level: Level) => void; onBack: () => void; saved?: SavedHand | null; onContinue?: () => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  const game: Game = p.game ?? 'chicago';
  const meta = saved ? [t('bid.explainBoard', { n: saved.fresh.board }), saved.level ? t(`level.${saved.level}`) : null].filter(Boolean).join(' · ') : '';
  return (
    <Screen title={t('home.withComputer')} onBack={onBack}>
      {saved && onContinue ? (
        <View style={{ marginTop: 8 }}>
          <MenuRow glyph={<GlyphPlay size={24} color={c.primary} />} title={t('level.continue')} sub={meta} onPress={onContinue} />
        </View>
      ) : null}

      <Eyebrow>{t('game.label')}</Eyebrow>
      <Seg<Game>
        options={[
          { label: t('game.chicago'), value: 'chicago' },
          { label: t('game.single'), value: 'single' },
        ]}
        value={game}
        onChange={(g) => update((x) => ({ ...x, game: g }))}
      />

      <Eyebrow>{saved ? t('level.newGame') : t('game.pickLevel')}</Eyebrow>
      <View style={{ borderRadius: radius.card, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, overflow: 'hidden' }}>
        {LEVELS.map((l, i) => {
          const last = l.id === p.robots;
          return (
            <Pressable
              key={l.id}
              onPress={() => {
                update((x) => ({ ...x, robots: l.id, game: x.game ?? game }));
                onPick(l.id);
              }}
              accessibilityRole="button"
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 56,
                paddingHorizontal: 16,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: c.line,
                backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent',
              })}
            >
              <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{t(`level.${l.id}`)}</Text>
              {last ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.primary, marginRight: 12 }} /> : null}
              <IconChevron color={c.inkSoft} size={18} />
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
