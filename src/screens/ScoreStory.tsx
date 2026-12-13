/**
 * The first page of Review this hand: what you scored, what best play would have scored, how the best score
 * moved trick by trick, and the cards that moved it. Tap a change to see that trick on the table.
 *
 * The solver runs in small steps (one position at a time) so the screen stays smooth; the work is kept per hand,
 * so leaving and coming back does not start it again.
 */
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { font, size, useTheme } from '../ui/theme';
import { Progress as Bar } from '../ui/kit';
import { Pill } from '../ui/Tiles';
import { isRed, sideOf, SUIT_SYMBOL, tricksNeeded, type Seat } from '../engine/cards';
import type { PlayState } from '../engine/play';
import type { PlaySetup } from '../engine/setup';
import { bestFrom, changesInTrick, STUDY_FROM, type ScoreChange } from '../engine/scorePath';
import { signed } from '../ui/ScoreCard';
import { cardText, seatName, strainText, t } from '../i18n';

interface PathWork {
  /** declarer's best total at the start of trick k (index k), from STUDY_FROM; the last entry is the real result */
  best: (number | null | undefined)[];
  /** the cards that moved it, per trick */
  changes: (ScoreChange[] | null | undefined)[];
}

const work = new WeakMap<PlayState, PathWork>();

function useScorePath(setup: PlaySetup, final: PlayState) {
  const [, tick] = useState(0);
  let w = work.get(final);
  if (!w) {
    w = { best: [], changes: [] };
    w.best[13] = final.declarerTricks;
    work.set(final, w);
  }
  const data = w;
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    // one position per step: first the best total at the start of each trick, then the cards in tricks where it moved
    const step = () => {
      if (cancelled) return;
      for (let k = STUDY_FROM; k < 13; k++)
        if (data.best[k] === undefined) {
          data.best[k] = bestFrom(setup, final, k);
          tick((x) => x + 1);
          timer = setTimeout(step, 0);
          return;
        }
      for (let k = STUDY_FROM; k < 13; k++) {
        const a = data.best[k];
        const b = data.best[k + 1];
        if (data.changes[k] !== undefined) continue;
        if (a === null || a === undefined || b === null || b === undefined) {
          data.changes[k] = null;
          continue;
        }
        if (a === b) {
          data.changes[k] = [];
          continue;
        }
        data.changes[k] = changesInTrick(setup, final, k, a);
        tick((x) => x + 1);
        timer = setTimeout(step, 0);
        return;
      }
      tick((x) => x + 1);
    };
    timer = setTimeout(step, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [setup, final, data]);
  const solved = data.best.slice(STUDY_FROM, 13).filter((x) => x !== undefined).length;
  const total = 13 - STUDY_FROM;
  const changesDone = data.changes.slice(STUDY_FROM, 13).filter((x) => x !== undefined).length;
  return { best: data.best, changes: data.changes, done: solved === total && changesDone === total, progress: (solved + changesDone) / (2 * total) };
}

export function ScoreStory({ setup, final, pointsFor, onSteps, onTrick, onBack }: { setup: PlaySetup; final: PlayState; pointsFor: (declarerTricks: number) => number; onSteps: () => void; onTrick: (k: number) => void; onBack: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { best, changes, done, progress } = useScorePath(setup, final);
  const declarer = setup.declarer ?? 'S';
  const need = tricksNeeded(setup.level);
  const got = final.declarerTricks;
  const ours = sideOf(declarer) === 'NS';
  // the seats you play: your own, and dummy's when your side declares
  const mine = (s: Seat) => s === 'S' || (ours && s === 'N');

  const start = best[STUDY_FROM];
  const actual = pointsFor(got);
  const bestPts = typeof start === 'number' ? pointsFor(start) : null;
  const red = setup.strain !== 'NT' && isRed(setup.strain);
  const res = got >= need ? (got === need ? t('play.made') : `${t('play.made')} +${got - need}`) : t('play.down', { n: need - got });

  // the moments the score moved, in order
  const list = changes.flatMap((ch) => ch ?? []);
  const tooSlow = done && start === null;

  // the chart: best play's score at the start of each trick from 3, then the real result
  const pts = best.map((v, k) => (k >= STUDY_FROM && typeof v === 'number' ? { k, p: pointsFor(v) } : null)).filter((x): x is { k: number; p: number } => !!x);
  const W = 354;
  const H = 120;
  const lo = Math.min(...pts.map((x) => x.p), actual);
  const hi = Math.max(...pts.map((x) => x.p), actual);
  const X = (k: number) => 46 + ((k - STUDY_FROM) / (13 - STUDY_FROM)) * (W - 60);
  const Y = (p: number) => (hi === lo ? 50 : 20 + ((hi - p) / (hi - lo)) * 70);
  const line = pts.flatMap((x, i) => (i ? [`${X(x.k)},${Y(pts[i - 1].p)}`, `${X(x.k)},${Y(x.p)}`] : [`${X(x.k)},${Y(x.p)}`])).join(' ');

  const changeText = (ch: ScoreChange) => {
    const d = Math.abs(ch.after - ch.before);
    const goodForUs = ours ? ch.after > ch.before : ch.after < ch.before;
    if (mine(ch.seat) && !goodForUs) {
      const who = ch.seat === 'N' && declarer !== 'N' ? t('pts.youPlayedDummy', { card: cardText(ch.card) }) : t('pts.youPlayed', { card: cardText(ch.card) });
      return `${who}${ch.better ? ` ${t('pts.better', { card: cardText(ch.better) })}` : ''}`;
    }
    const who = mine(ch.seat) ? t('pts.youPlayed', { card: cardText(ch.card) }) : t('pts.theyPlayed', { seat: seatName(ch.seat), card: cardText(ch.card) });
    const what = goodForUs ? (d === 1 ? t('pts.gaveOne') : t('pts.gaveMany', { n: d })) : d === 1 ? t('pts.costOne') : t('pts.costMany', { n: d });
    return `${who} ${what}`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: insets.bottom + 24, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
          <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8}>
            <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}>{'‹ '}{t('common.back')}</Text>
          </Pressable>
          {setup.board ? <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}>{t('bid.explainBoard', { n: setup.board })}</Text> : null}
        </View>

        <Text style={{ fontFamily: font.display, fontSize: Math.round(size.display * 1.1), letterSpacing: -0.5, color: c.ink, marginTop: 12 }}>
          {setup.level}
          <Text style={{ color: red ? c.heart : c.ink }}>{setup.strain === 'NT' ? strainText('NT') : SUIT_SYMBOL[setup.strain]}</Text>
          {setup.doubled === 2 ? 'XX' : setup.doubled === 1 ? 'X' : ''} {declarer === 'S' ? t('bid.byYou') : t('bid.by', { seat: seatName(declarer) })}, {res.toLowerCase()}
        </Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4, marginBottom: 18 }}>{t('pts.needed', { got, need })}</Text>

        {/* you scored / best play, and the path between them */}
        <View style={{ backgroundColor: c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.line, padding: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('pts.youScored')}</Text>
              <Text style={{ fontFamily: font.display, fontSize: Math.round(size.display * 1.2), color: actual >= 0 ? c.good : c.bad, fontVariant: ['tabular-nums'] }}>{signed(actual)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('pts.bestPlay')}</Text>
              <Text style={{ fontFamily: font.display, fontSize: Math.round(size.display * 1.2), color: c.ink, fontVariant: ['tabular-nums'] }}>{bestPts === null ? '–' : signed(bestPts)}</Text>
            </View>
          </View>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 6 }}>
            {tooSlow ? t('pts.tooBig') : bestPts === null ? t('pts.working') : bestPts > actual ? t('pts.left', { n: bestPts - actual }) : bestPts < actual ? t('pts.more', { n: actual - bestPts }) : t('pts.allGot')}
          </Text>
          {!done ? (
            <View style={{ marginTop: 12 }}>
              <Bar value={progress} />
            </View>
          ) : null}
          {pts.length > 1 ? (
            <Svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', aspectRatio: W / H, marginTop: 12 }}>
              <Line x1={42} y1={Y(hi)} x2={W - 14} y2={Y(hi)} stroke={c.line} />
              <SvgText x={36} y={Y(hi) + 4} fontSize={10} fill={c.inkSoft} fontFamily={font.regular} textAnchor="end">{signed(hi)}</SvgText>
              {lo !== hi ? (
                <>
                  <Line x1={42} y1={Y(lo)} x2={W - 14} y2={Y(lo)} stroke={c.line} />
                  <SvgText x={36} y={Y(lo) + 4} fontSize={10} fill={c.inkSoft} fontFamily={font.regular} textAnchor="end">{signed(lo)}</SvgText>
                </>
              ) : null}
              <Polyline points={line} fill="none" stroke={c.primary} strokeWidth={2.5} />
              {/* one dot per trick where the score moved, on the line where it lands */}
              {pts.slice(1).map((x, i) => {
                const prev = pts[i].p;
                if (x.p === prev) return null;
                return <Circle key={x.k} cx={X(x.k)} cy={Y(x.p)} r={5} fill={x.p > prev ? c.good : c.bad} />;
              })}
              <SvgText x={46} y={H - 4} fontSize={10} fill={c.inkSoft} fontFamily={font.regular}>{t('pts.start')}</SvgText>
              <SvgText x={W - 14} y={H - 4} fontSize={10} fill={c.inkSoft} fontFamily={font.regular} textAnchor="end">{t('pts.end')}</SvgText>
            </Svg>
          ) : null}
        </View>

        {/* the cards that moved the score */}
        <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginTop: 22, marginBottom: 8 }}>{t('pts.changed')}</Text>
        <View style={{ backgroundColor: c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.line, paddingHorizontal: 16, paddingVertical: 4 }}>
          {list.length ? (
            list.map((ch, i) => {
              const goodForUs = ours ? ch.after > ch.before : ch.after < ch.before;
              return (
                <Pressable key={i} onPress={() => onTrick(ch.trick)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ minWidth: 64, height: 26, paddingHorizontal: 10, borderRadius: 999, backgroundColor: goodForUs ? c.goodSoft : c.badSoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, color: goodForUs ? c.good : c.bad }}>{t('debrief.trickN', { n: ch.trick + 1 })}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.ink, lineHeight: size.body * 1.4 }}>{changeText(ch)}</Text>
                    <Text style={{ fontFamily: font.medium, fontSize: size.small, color: goodForUs ? c.good : c.bad, marginTop: 3 }}>
                      {signed(pointsFor(ch.before))} → {signed(pointsFor(ch.after))}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          ) : (
            <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, paddingVertical: 14 }}>{done ? (tooSlow ? t('pts.tooBig') : t('pts.noChange')) : t('pts.working')}</Text>
          )}
        </View>

        <View style={{ marginTop: 18 }}>
          <Pill big title={t('pts.steps')} onPress={onSteps} />
        </View>
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 14, lineHeight: size.small * 1.5 }}>{t('pts.note')}</Text>
      </ScrollView>
    </View>
  );
}
