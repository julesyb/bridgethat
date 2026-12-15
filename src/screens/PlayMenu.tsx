/** Play: the computer or friends, as two big picture tiles, then the score sheets of finished sittings. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { GLOW_BLUE, GLOW_GREEN, TableArt, Tile } from '../ui/Tiles';
import { ScoreCard } from '../ui/ScoreCard';
import { font, size, useTheme } from '../ui/theme';
import { useProgress } from '../progress';
import type { NavIntent } from '../nav';
import { t } from '../i18n';

export function PlayMenu({ go, onBack }: { go: (a: NavIntent) => void; onBack: () => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const sheets = (p.sheets ?? []).map((s, i) => ({ s, i })).reverse();
  const [open, setOpen] = useState<number | null>(null);
  const dateText = (d: string) => {
    const [y, m, day] = d.split('-').map(Number);
    return new Date(y, m - 1, day).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };
  return (
    <Screen title={t('home.play')} backLabel={t('common.home')} onBack={onBack}>
      <View style={{ gap: 12 }}>
        <Tile
          title={t('home.withComputer')}
          sub={t('home.computerSub')}
          glow={GLOW_GREEN}
          height={200}
          onPress={() => go({ type: 'computer' })}
          art={
            <TableArt
              felt="#0E3322"
              seats={[
                { label: 'N', color: '#E8EAED' },
                { label: 'W', color: '#E8EAED' },
                { label: 'E', color: '#E8EAED' },
              ]}
            />
          }
        />
        <Tile
          title={t('home.withFriends')}
          sub={t('home.friendsSub')}
          glow={GLOW_BLUE}
          height={200}
          onPress={() => go({ type: 'friends' })}
          art={
            <TableArt
              felt="#161D4D"
              seats={[
                { label: '', color: '#F2A65A' },
                { label: '', color: '#8EC5FF' },
                { label: '', color: '#F28FB0' },
              ]}
            />
          }
        />
      </View>

      {sheets.length ? (
        <>
          <Text
            style={{
              fontFamily: font.medium,
              fontSize: size.small,
              color: c.inkSoft,
              marginTop: 24,
              marginBottom: 8,
            }}
          >
            {t('sheets.title')}
          </Text>
          <View
            style={{
              backgroundColor: c.surface,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: c.line,
              overflow: 'hidden',
            }}
          >
            {sheets.map(({ s, i }, n) => {
              const deals = s.rows.length;
              const diff = s.we - s.they;
              return (
                <View key={i} style={{ borderTopWidth: n ? 1 : 0, borderTopColor: c.line }}>
                  <Pressable
                    onPress={() => setOpen(open === i ? null : i)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open === i }}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      paddingHorizontal: 16,
                      paddingVertical: 14,
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontFamily: font.medium,
                          fontSize: size.body,
                          color: c.ink,
                        }}
                      >
                        {dateText(s.date)}
                      </Text>
                      <Text
                        style={{
                          fontFamily: font.regular,
                          fontSize: size.small,
                          color: c.inkSoft,
                          marginTop: 2,
                        }}
                      >
                        {s.mode === 'chicago' ? `${t('game.chicagoName')} · ` : s.mode === 'rubber' ? `${t('game.rubberName')} · ` : ''}
                        {deals === 1 ? t('sheets.oneDeal') : t('sheets.deals', { n: deals })}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontFamily: font.semibold,
                        fontSize: size.body,
                        color: diff > 0 ? c.good : diff < 0 ? c.bad : c.inkSoft,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {s.we} – {s.they}
                    </Text>
                  </Pressable>
                  {open === i ? (
                    <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
                      <ScoreCard rows={s.rows} rubber={s.mode === 'rubber'} maxRows={s.rows.length} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </>
      ) : null}
    </Screen>
  );
}
