/**
 * The first page of Review this hand: what you scored, what best play would have scored, how the best score
 * moved trick by trick, and the cards that moved it. Tap a trick to see it on the table.
 *
 * The work is done by a HandStudy in the background (engine/handStudy.ts); this screen shows what is known so far.
 */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, size, useTheme } from '../ui/theme';
import { CardFace } from '../ui/bridge';
import { Progress as Bar } from '../ui/kit';
import { Pill } from '../ui/Tiles';
import { isRed, sideOf, SUIT_SYMBOL, tricksNeeded, type Seat, type Strain } from '../engine/cards';
import type { PlayState } from '../engine/play';
import type { PlaySetup } from '../engine/setup';
import { bestTotal, seatsOf, studyHand, type HandStudy, type ScoreChange } from '../engine/handStudy';
import { signed } from '../ui/ScoreCard';
import { cardText, seatName, strainText, t } from '../i18n';

/** Your side's points for a declarer trick total; `level` scores another contract in the same denomination instead (undoubled). */
export type PointsFor = (declarerTricks: number, level?: number) => number;

/** The study of a finished hand, kept up to date as the background work goes on. */
export function useStudy(setup: PlaySetup, final: PlayState, you: Seat = 'S'): HandStudy {
  const s = useMemo(() => studyHand(setup, final, you), [setup, final, you]);
  const [, tick] = useState(0);
  useEffect(() => s.subscribe(() => tick((x) => x + 1)), [s]);
  return s;
}

const contractText = (level: number, strain: Strain) => `${level}${strain === 'NT' ? strainText('NT') : SUIT_SYMBOL[strain]}`;

export function ScoreStory({
  setup,
  final,
  you = 'S',
  pointsFor,
  onSteps,
  onTrick,
  onBack,
}: {
  setup: PlaySetup;
  final: PlayState;
  you?: Seat;
  pointsFor: PointsFor;
  onSteps: () => void;
  onTrick: (k: number) => void;
  onBack: () => void;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const study = useStudy(setup, final, you);
  const { best, changes, done } = study;
  const declarer = setup.declarer ?? 'S';
  const need = tricksNeeded(setup.level);
  const got = final.declarerTricks;
  const ours = sideOf(declarer) === sideOf(you);
  const mine = seatsOf(you, declarer);

  const total = bestTotal(study);
  const earlyKnown = typeof best[0] === 'number';
  const earlyNote = earlyKnown ? null : best[0] === null || best[1] === null ? t('pts.earlySlow') : typeof best[2] === 'number' ? t('pts.earlyWorking') : null;
  const actual = pointsFor(got);
  const bestPts = total === null ? null : pointsFor(total);
  const red = setup.strain !== 'NT' && isRed(setup.strain);
  const res = got >= need ? (got === need ? t('play.made') : `${t('play.made')} +${got - need}`) : t('play.down', { n: need - got });
  const tooSlow = done && total === null;

  // one row per trick where the score moved: every card that moved it, and the net change
  const rows = changes
    .map((ch, k) => (ch && ch.length ? { k, ch, before: ch[0].before, after: ch[ch.length - 1].after } : null))
    .filter((x): x is { k: number; ch: ScoreChange[]; before: number; after: number } => !!x);

  const cardSentence = (ch: ScoreChange) => {
    const d = Math.abs(ch.after - ch.before);
    const goodForUs = ours ? ch.after > ch.before : ch.after < ch.before;
    const who = mine(ch.seat)
      ? ch.seat !== you && ch.seat !== declarer
        ? t('pts.youPlayedDummy', { card: cardText(ch.card) })
        : t('pts.youPlayed', { card: cardText(ch.card) })
      : t('pts.theyPlayed', {
          seat: seatName(ch.seat),
          card: cardText(ch.card),
        });
    const what = goodForUs ? (d === 1 ? t('pts.gaveOne') : t('pts.gaveMany', { n: d })) : d === 1 ? t('pts.costOne') : t('pts.costMany', { n: d });
    if (mine(ch.seat) && !goodForUs && ch.better) return `${who} ${t(ch.guess ? 'pts.betterGuess' : 'pts.better', { card: cardText(ch.better) })}`;
    return `${who} ${what}`;
  };

  // the bidding: in this denomination, with this declarer, how high best play would have let your side go
  const bidding = (() => {
    if (!ours || !earlyKnown) return null;
    const n = best[0] as number;
    const level = Math.min(7, n - 6);
    const strain = setup.strain === 'NT' ? strainText('NT') : SUIT_SYMBOL[setup.strain];
    if (level < 1) return null;
    if (level === setup.level)
      return t('pts.bidRight', {
        n,
        strain,
        contract: contractText(level, setup.strain),
      });
    const there = pointsFor(n, level);
    if (there <= pointsFor(n)) return null; // a different level would score no more
    return t(level > setup.level ? 'pts.bidHigher' : 'pts.bidLower', {
      n,
      strain,
      contract: contractText(level, setup.strain),
      pts: signed(there),
    });
  })();

  const label = (text: string) => (
    <Text
      style={{
        fontFamily: font.medium,
        fontSize: size.small,
        color: c.inkSoft,
        marginTop: 22,
        marginBottom: 8,
      }}
    >
      {text}
    </Text>
  );
  const box = {
    backgroundColor: c.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.line,
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 18,
          paddingBottom: insets.bottom + 24,
          maxWidth: 560,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 44,
          }}
        >
          <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8}>
            <Text
              style={{
                fontFamily: font.regular,
                fontSize: size.body,
                color: c.inkSoft,
              }}
            >
              {'‹ '}
              {t('common.back')}
            </Text>
          </Pressable>
          {setup.board ? (
            <Text
              style={{
                fontFamily: font.regular,
                fontSize: size.body,
                color: c.inkSoft,
              }}
            >
              {t('bid.explainBoard', { n: setup.board })}
            </Text>
          ) : null}
        </View>

        <Text
          style={{
            fontFamily: font.display,
            fontSize: size.title,
            letterSpacing: -0.3,
            color: c.ink,
            marginTop: 12,
          }}
        >
          {setup.level}
          <Text style={{ color: red ? c.heart : c.ink }}>{setup.strain === 'NT' ? strainText('NT') : SUIT_SYMBOL[setup.strain]}</Text>
          {setup.doubled === 2 ? 'XX' : setup.doubled === 1 ? 'X' : ''} {declarer === you ? t('bid.byYou') : t('bid.by', { seat: seatName(declarer) })}, {res.toLowerCase()}
        </Text>
        <Text
          style={{
            fontFamily: font.regular,
            fontSize: size.body,
            color: c.inkSoft,
            marginTop: 4,
            marginBottom: 18,
          }}
        >
          {t('pts.needed', { got, need })}
        </Text>

        {/* the two figures side by side, each on its own tile, and one line saying how they compare */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ ...box, flex: 1, padding: 16 }}>
            <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('pts.youScored')}</Text>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: actual >= 0 ? c.good : c.bad, fontVariant: ['tabular-nums'], marginTop: 2 }}>{signed(actual)}</Text>
          </View>
          <View style={{ ...box, flex: 1, padding: 16 }}>
            <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('pts.bestPlay')}</Text>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, fontVariant: ['tabular-nums'], marginTop: 2 }}>{bestPts === null ? '–' : signed(bestPts)}</Text>
          </View>
        </View>
        {bestPts !== null ? (
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: actual < bestPts ? c.bad : actual > bestPts ? c.good : c.inkSoft, marginTop: 10 }}>
            {actual === bestPts ? t('pts.allGot') : actual < bestPts ? t('pts.left', { n: bestPts - actual }) : t('pts.more', { n: actual - bestPts })}
          </Text>
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 10 }}>{tooSlow ? t('pts.tooBig') : t('pts.working')}</Text>
        )}
        {earlyNote ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4 }}>{earlyNote}</Text> : null}
        {!done ? (
          <View style={{ marginTop: 12 }}>
            <Bar value={study.progress} />
          </View>
        ) : null}

        {/* the thirteen tricks in a row: the ones that moved the score are coloured, and any of them opens at a tap */}
        {label(t('pts.changed'))}
        <View style={{ flexDirection: 'row', gap: 4, marginBottom: 12 }}>
          {Array.from({ length: 13 }, (_, k) => {
            const r = rows.find((x) => x.k === k);
            const net = r ? (ours ? r.after - r.before : r.before - r.after) : 0;
            return (
              <Pressable key={k} onPress={() => onTrick(k)} accessibilityRole="button" accessibilityLabel={t('debrief.trickN', { n: k + 1 })} hitSlop={4} style={({ pressed }) => ({ flex: 1, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: net > 0 ? c.good : net < 0 ? c.bad : c.surfaceAlt, opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, color: net ? '#FFFFFF' : c.inkSoft, fontVariant: ['tabular-nums'] }}>{k + 1}</Text>
              </Pressable>
            );
          })}
        </View>
        {rows.length ? (
          <View style={{ gap: 10 }}>
            {rows.map((r) => {
              const net = ours ? r.after - r.before : r.before - r.after;
              const tone = net > 0 ? c.good : net < 0 ? c.bad : c.inkSoft;
              const n = Math.abs(net);
              return (
                <Pressable key={r.k} onPress={() => onTrick(r.k)} accessibilityRole="button" style={({ pressed }) => ({ ...box, flexDirection: 'row', overflow: 'hidden', opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ width: 5, backgroundColor: tone }} />
                  <View style={{ flex: 1, padding: 14, gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.inkSoft }}>{t('debrief.trickN', { n: r.k + 1 })}</Text>
                      {n ? <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: tone }}>{t(n === 1 ? 'pts.dOne' : 'pts.dMany', { s: net > 0 ? '+' : '\u2212', n })}</Text> : null}
                    </View>
                    {r.ch.map((ch, j) => (
                      <View key={j} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <CardFace small card={ch.card} />
                          {ch.better && mine(ch.seat) ? (
                            <>
                              <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.inkSoft }}>{'\u2192'}</Text>
                              <CardFace small card={ch.better} ring={c.good} />
                            </>
                          ) : null}
                        </View>
                        <Text style={{ flex: 1, fontFamily: font.regular, fontSize: size.small, color: c.ink, lineHeight: size.small * 1.4 }}>{cardSentence(ch)}</Text>
                      </View>
                    ))}
                    <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, fontVariant: ['tabular-nums'] }}>
                      {signed(pointsFor(r.before))} {'\u2192'} {signed(pointsFor(r.after))}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}>{done ? (tooSlow ? t('pts.tooBig') : t('pts.noChange')) : t('pts.working')}</Text>
        )}

        {bidding ? (
          <>
            {label(t('pts.bidding'))}
            <View style={{ ...box, padding: 16 }}>
              <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.ink, lineHeight: size.body * 1.4 }}>{bidding}</Text>
            </View>
          </>
        ) : null}

        <View style={{ marginTop: 18 }}>
          <Pill big title={t('pts.steps')} onPress={onSteps} />
        </View>
        <Text
          style={{
            fontFamily: font.regular,
            fontSize: size.small,
            color: c.inkSoft,
            marginTop: 14,
            lineHeight: size.small * 1.5,
          }}
        >
          {t('pts.note')}
        </Text>
      </ScrollView>
    </View>
  );
}
