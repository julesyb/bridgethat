/**
 * Review this hand: the same green table as the game, all four hands face up, stepped through trick by trick.
 * The coach studies each of your decisions double-dummy in the background and marks the tricks where
 * a different card would have done better. One panel below the table holds the note and the arrows.
 */
import { useEffect, useMemo, useState } from 'react';
import { textSuits } from '../ui/glyph';
import { Pressable, Text, View } from 'react-native';
import { useBack } from '../ui/back';
import { runInSlices } from '../engine/slice';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Progress as Bar, Rich } from '../ui/kit';
import { font, radius, size, ThemeContext, useAppTheme, useTheme } from '../ui/theme';
import { duplicateScore } from '../engine/scoring';
import { ScoreStory, type PointsFor } from './ScoreStory';
import { GameTable } from '../ui/GameTable';
import { ROBOT_AVATAR } from '../ui/Avatar';
import { FadeIn } from '../ui/motion';
import { useLayout } from '../ui/layout';
import { useProgress } from '../progress';
import { sameCard, sideOf, tricksNeeded, type Card as C, type Seat } from '../engine/cards';
import type { PlayState } from '../engine/play';
import { reviewThink, explainReview, tricksCost, type Decision, type DecisionReview } from '../engine/coach';
import type { PlaySetup } from '../engine/setup';
import { cardText, seatName, t } from '../i18n';

/** undefined = not studied yet, null = too big to solve on a phone */
export type Review = DecisionReview | null | undefined;

/**
 * `cache` is owned by the caller, so the coach's work survives leaving and reopening the review.
 */
/**
 * Opens on the score story (what you scored, what best play would have, and the cards that moved it);
 * "Step through the tricks" or a tap on a change opens the table, trick by trick.
 * `pointsFor`: your side's points for a declarer trick total, scored as the score sheet scores it.
 */
export function Debrief(props: { setup: PlaySetup; final: PlayState; decisions: Decision[]; reviews: Review[]; pointsFor?: PointsFor; you?: Seat; onBack: () => void; /** straight to the main screen, where leaving is safe */ onHome?: () => void }) {
  const { setup, final } = props;
  // the score story is a page, so it wears the player's own Light or Dark
  const app = useAppTheme();
  const you = props.you ?? 'S';
  const [view, setView] = useState<{ tricks: boolean; at: number }>({ tricks: false, at: 0 });
  // plain duplicate scoring when the caller has no score sheet; another level is scored undoubled
  const pointsFor: PointsFor =
    props.pointsFor ??
    ((n, alt) => {
      const declarer = alt?.declarer ?? setup.declarer ?? 'S';
      return (sideOf(declarer) === sideOf(you) ? 1 : -1) * duplicateScore({ level: alt?.level ?? setup.level, strain: alt?.strain ?? setup.strain, doubled: alt ? alt.doubled ?? 0 : setup.doubled ?? 0 }, n, setup.vul);
    });
  if (!view.tricks)
    return (
      <ThemeContext.Provider value={app}>
        <ScoreStory setup={setup} final={final} you={you} pointsFor={pointsFor} onBack={props.onBack} onHome={props.onHome} onSteps={() => setView({ tricks: true, at: 0 })} onTrick={(k) => setView({ tricks: true, at: k })} />
      </ThemeContext.Provider>
    );
  return <TrickByTrick {...props} you={you} start={view.at} onBack={() => setView({ tricks: false, at: 0 })} />;
}

function TrickByTrick({ setup, final, decisions, reviews: cache, onBack, start, you }: { setup: PlaySetup; final: PlayState; decisions: Decision[]; reviews: Review[]; onBack: () => void; start: number; you: Seat }) {
  const c = useTheme();
  useBack(onBack);
  const insets = useSafeAreaInsets();
  const { big, landscape, width } = useLayout();
  // landscape screens put the panel beside the table, so the table keeps the full height for all four hands
  const side = landscape && width >= 900;
  const { p } = useProgress();
  const need = tricksNeeded(setup.level);
  const [trick, setTrick] = useState(start);
  const [reviews, setReviews] = useState<Review[]>(() => decisions.map((_, i) => cache[i]));

  // Study decisions from the end of the hand backwards (endings are quick). The study runs in short slices so taps
  // and scrolling stay smooth, and it stops when the screen closes; what it finished is kept for next time.
  useEffect(() => {
    let stop = () => {};
    const timer = setTimeout(() => {
      stop = runInSlices(
        function* () {
          for (let i = decisions.length - 1; i >= 0; i--) {
            if (cache[i] === undefined) cache[i] = yield* reviewThink(decisions[i], 1_000_000);
            setReviews(decisions.map((_, k) => cache[k]));
            yield;
          }
        },
        () => {},
      );
    }, 300);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [decisions, cache]);

  const studied = reviews.filter((r) => r !== undefined).length;
  const done = studied >= decisions.length;
  const mistakes = reviews.map((r, i) => ({ r, i })).filter((x): x is { r: DecisionReview; i: number } => !!x.r && tricksCost(x.r) > 0);
  const flagged = new Set(mistakes.map((m) => m.r.trickIndex));
  // the tricks with a note, in order: a chip for each jumps straight to it
  const noted = [...flagged].sort((a, b) => a - b);
  const made = final.declarerTricks >= need;
  const declarer = setup.declarer ?? 'S';
  const defending = sideOf(declarer) !== sideOf(you);

  // hands left after this trick, with the trick itself on the table
  const shown = final.tricks[trick];
  const hands = useMemo(() => {
    const gone: C[] = final.tricks.slice(0, trick + 1).flatMap((x) => x.cards.map((pc) => pc.card));
    const left = (s: Seat) => setup.deal[s].filter((cd) => !gone.some((g) => sameCard(g, cd)));
    return { N: left('N'), E: left('E'), S: left('S'), W: left('W') };
  }, [trick, final, setup]);
  const notes = mistakes.filter((m) => m.r.trickIndex === trick);
  const pending = reviews.some((r, i) => r === undefined && decisions[i].before.tricks.length === trick);
  const seat = (s: Seat) => (s === you ? { name: t('seat.you'), avatar: p.avatar || ROBOT_AVATAR[s] } : { name: seatName(s), avatar: ROBOT_AVATAR[s] });
  const seats = { N: seat('N'), E: seat('E'), S: seat('S'), W: seat('W') };
  const go = (n: number) => setTrick(Math.max(0, Math.min(12, n)));
  const arrow = (dir: -1 | 1) => {
    const off = dir < 0 ? trick === 0 : trick === 12;
    return (
      <Pressable
        onPress={() => go(trick + dir)}
        disabled={off}
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? t('debrief.prev') : t('debrief.next')}
        style={({ pressed }) => ({ width: big ? 64 : 52, height: big ? 64 : 52, borderRadius: 999, backgroundColor: off ? c.line : c.cardBack, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}
      >
        <Text style={{ fontFamily: font.semibold, fontSize: 28, lineHeight: 30, color: off ? c.inkSoft : '#FFFFFF', marginTop: -2 }}>{dir < 0 ? '‹' : '›'}</Text>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.table }}>
      {/* top bar: back, and where you are in the hand */}
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t('common.back')} style={({ pressed }) => ({ height: 44, paddingHorizontal: 14, borderRadius: radius.chip, backgroundColor: '#FFFFFF', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{'‹'} {t('common.back')}</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.display, fontSize: size.heading, color: c.ink }}>{t('review.trickOf', { n: trick + 1 })}</Text>
        </View>
        <View style={{ width: 80 }} />
      </View>

      <View style={{ flex: 1, flexDirection: side ? 'row' : 'column' }}>
      <View style={{ flex: 1 }}>
        <GameTable trump={setup.strain} hands={hands} faceUp={{ N: true, E: true, S: true, W: true }} seats={seats} trick={shown.cards.map((x) => ({ seat: x.seat, card: x.card }))} winner={shown.winner} keepTrick />
      </View>

      {/* one panel: the note for this trick, then the arrows and a dot per trick (red where the coach found a better card) */}
      <View style={side ? { width: 360, backgroundColor: c.surface, borderTopLeftRadius: radius.xl, borderBottomLeftRadius: radius.xl, marginVertical: 12, paddingHorizontal: 20, paddingVertical: 20, justifyContent: 'center' } : { backgroundColor: c.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingTop: 16, paddingHorizontal: 18, paddingBottom: 14 + insets.bottom }}>
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center', gap: side ? 22 : 14 }}>
          {/* notes at a glance: how many, and a chip for each that jumps to its trick */}
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>
              {!done ? t('debrief.studying') : noted.length === 0 ? t('debrief.noNotes') : noted.length === 1 ? t('debrief.oneNote') : t('debrief.nNotes', { n: noted.length })}
            </Text>
            {noted.map((i) => (
              <Pressable
                key={i}
                onPress={() => go(i)}
                accessibilityRole="button"
                accessibilityLabel={t('debrief.goToNote', { n: i + 1 })}
                style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: i === trick ? c.badMark : c.badSoft, opacity: pressed ? 0.85 : 1 })}
              >
                <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: i === trick ? '#FFFFFF' : c.bad }}>{t('debrief.trickN', { n: i + 1 })}</Text>
              </Pressable>
            ))}
          </View>
          <FadeIn key={`${trick}-${pending}-${notes.length}`} rise={4} style={{ minHeight: 48, justifyContent: 'center' }}>
            {notes.length ? (
              notes.map((n) => (
                <View key={n.i} style={{ borderLeftWidth: 4, borderLeftColor: c.badMark, paddingLeft: 12 }}>
                  <Rich text={explainReview(n.r, need)} style={{ lineHeight: size.body * 1.4 }} />
                </View>
              ))
            ) : (
              <Rich text={pending ? t('debrief.studyingTrick') : trickSummary(shown, you)} style={{ lineHeight: size.body * 1.4 }} />
            )}
          </FadeIn>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {arrow(-1)}
            <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center' }}>
              {final.tricks.map((_, i) => (
                <Pressable key={i} onPress={() => go(i)} accessibilityRole="button" accessibilityLabel={t('debrief.trickN', { n: i + 1 }) + (flagged.has(i) ? t('debrief.betterPossible') : '')} aria-selected={i === trick} style={{ flex: 1, maxWidth: 30, minWidth: 18, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: i === trick ? 14 : 9, height: i === trick ? 14 : 9, borderRadius: 7, backgroundColor: flagged.has(i) ? c.badMark : i === trick ? c.cardBack : c.line }} />
                </Pressable>
              ))}
            </View>
            {arrow(1)}
          </View>

          <View style={{ alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>
              {made ? t('play.made') : t('play.down', { n: need - final.declarerTricks })}, {defending ? t('debrief.tricksFor', { n: final.declarerTricks, seat: seatName(declarer) }) : t('debrief.tricks', { n: final.declarerTricks })}.
            </Text>
            {!done ? (
              <View style={{ width: 160 }}>
                <Bar value={studied / Math.max(1, decisions.length)} />
              </View>
            ) : null}
          </View>
        </View>
      </View>
      </View>
    </View>
  );
}

/** the coach's notes use **bold** markers; the panel shows plain text */

/** "West led ♦5. You won it with ♦A." */
function trickSummary(tr: PlayState['tricks'][number], you: Seat = 'S'): string {
  const lead = tr.cards[0];
  const win = tr.cards.find((x) => x.seat === tr.winner)!;
  const led = lead.seat === you ? t('debrief.youLed', { card: textSuits(cardText(lead.card)) }) : t('debrief.led', { seat: seatName(lead.seat), card: textSuits(cardText(lead.card)) });
  const won = win.seat === you ? t('debrief.youWonWith', { card: textSuits(cardText(win.card)) }) : t('debrief.wonWith', { seat: seatName(win.seat), card: textSuits(cardText(win.card)) });
  return `${led} ${won}`;
}
