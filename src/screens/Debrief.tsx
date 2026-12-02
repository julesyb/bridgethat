/**
 * Game debrief: rewatch the hand trick by trick with all four hands open,
 * while the coach studies each of your decisions double-dummy and points out what would have worked better.
 */
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, Progress as Bar, Rich } from '../ui/kit';
import { font, size, space, useTheme } from '../ui/theme';
import { Table } from '../ui/Table';
import { Header } from '../ui/Header';
import { Coach } from '../ui/Coach';
import { FadeIn } from '../ui/motion';
import { SEAT_NAME, sameCard, sideOf, cardLabel, tricksNeeded, type Card as C, type Seat } from '../engine/cards';
import type { PlayState } from '../engine/play';
import { reviewDecision, explainReview, type Decision, type DecisionReview } from '../engine/coach';
import type { PlaySetup } from '../engine/setup';

/** undefined = not studied yet, null = too big to solve on a phone */
export type Review = DecisionReview | null | undefined;

/**
 * `cache` is owned by the play screen, so the coach's work survives leaving and reopening the debrief.
 */
export function Debrief({ setup, final, decisions, reviews: cache, onBack }: { setup: PlaySetup; final: PlayState; decisions: Decision[]; reviews: Review[]; onBack: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const need = tricksNeeded(setup.level);
  const [trick, setTrick] = useState(0);
  const [auto, setAuto] = useState(false);
  const [reviews, setReviews] = useState<Review[]>(() => decisions.map((_, i) => cache[i]));

  // Study decisions from the end of the hand backwards (endings are quick), yielding between batches so the screen stays smooth.
  useEffect(() => {
    let cancelled = false;
    let i = decisions.length - 1;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      if (cancelled) return;
      // one decision at a time, so the trick viewer never stalls for long
      for (let n = 0; n < 1 && i >= 0; n++, i--) if (cache[i] === undefined) cache[i] = reviewDecision(decisions[i], 150_000);
      setReviews(decisions.map((_, k) => cache[k]));
      if (i >= 0) timer = setTimeout(step, 0);
    };
    timer = setTimeout(step, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [decisions, cache]);

  useEffect(() => {
    if (!auto) return;
    if (trick >= 12) {
      setAuto(false);
      return;
    }
    const t = setTimeout(() => setTrick((x) => x + 1), 1800);
    return () => clearTimeout(t);
  }, [auto, trick]);

  const studied = reviews.filter((r) => r !== undefined).length;
  const mistakes = reviews.map((r, i) => ({ r, i })).filter((x): x is { r: DecisionReview; i: number } => !!x.r && x.r.afterTotal < x.r.bestTotal);
  const earliest = reviews.find((r): r is DecisionReview => !!r);
  const made = final.declarerTricks >= need;

  // hands left after this trick, plus the trick itself
  const t = final.tricks[trick];
  const hands = useMemo(() => {
    const gone: C[] = final.tricks.slice(0, trick + 1).flatMap((x) => x.cards.map((p) => p.card));
    const left = (s: Seat) => setup.deal[s].filter((cd) => !gone.some((g) => sameCard(g, cd)));
    return { N: left('N'), E: left('E'), S: left('S'), W: left('W') };
  }, [trick, final, setup]);
  const notes = mistakes.filter((m) => m.r.trickIndex === trick);
  const won = sideOf(t.winner) === 'NS';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title="Debrief" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 + insets.bottom, maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, marginBottom: 8 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>Trick {trick + 1} of 13</Text>
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft }}>
            {SEAT_NAME[t.winner]} won it{won ? ' for your side' : ''}
          </Text>
        </View>
        <Table hands={hands} trick={t.cards.map((x) => ({ seat: x.seat, card: x.card }))} winner={t.winner} compactSides />

        {(() => {
          const pending = reviews.some((r, i) => r === undefined && decisions[i].before.tricks.length === trick);
          return (
            <FadeIn key={`${trick}-${pending}-${notes.length}`} rise={4} style={{ minHeight: 56 }}>
              {notes.length ? (
                notes.map((n) => (
                  <View key={n.i} style={{ marginTop: 12 }}>
                    <Coach text={explainReview(n.r, need)} tone="nudge" compact />
                  </View>
                ))
              ) : (
                <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 12 }}>{pending ? 'Studying this trick...' : trickSummary(t)}</Text>
              )}
            </FadeIn>
          );
        })()}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Btn title="Previous" kind="ghost" small disabled={trick === 0} onPress={() => { setAuto(false); setTrick((x) => Math.max(0, x - 1)); }} style={{ flex: 1 }} />
          <Btn title={auto ? 'Pause' : 'Watch'} kind="ghost" small onPress={() => setAuto((a) => !a)} style={{ flex: 1 }} />
          <Btn title="Next" kind="ghost" small disabled={trick === 12} onPress={() => { setAuto(false); setTrick((x) => Math.min(12, x + 1)); }} style={{ flex: 1 }} />
        </View>
        <Card pad={18} style={{ marginTop: 20 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>
            {made ? 'Made' : `Down ${need - final.declarerTricks}`}, {final.declarerTricks} tricks
          </Text>
          {studied < decisions.length ? (
            <View style={{ marginTop: 10, gap: 6 }}>
              <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>The coach is studying your play...</Text>
              <Bar value={studied / Math.max(1, decisions.length)} />
            </View>
          ) : (
            <FadeIn key="result">
            <Rich
              style={{ fontSize: size.small, color: c.inkSoft, marginTop: 6 }}
              text={
                mistakes.length
                  ? `The coach found **${mistakes.length}** moment${mistakes.length > 1 ? 's' : ''} where a different card would have done better. They're marked on the tricks below.`
                  : earliest
                    ? `From trick ${earliest.trickIndex + 1} on, you played perfectly: ${earliest.bestTotal} tricks was the most anyone could take from there.`
                    : 'This hand was too complex to study precisely. Rewatch it below and look at how each trick was won.'
              }
            />
            <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft, marginTop: 8 }}>
              The coach compares your play with perfect play, all four hands visible. A sensible play can still lose when the cards lie badly, so read each note as a lesson about the layout.
            </Text>
            </FadeIn>
          )}
          {studied >= decisions.length && mistakes.length ? (
            <View style={{ marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {mistakes.map((m) => (
                <Btn key={m.i} title={`Trick ${m.r.trickIndex + 1}`} kind="ghost" small onPress={() => { setAuto(false); setTrick(m.r.trickIndex); }} />
              ))}
            </View>
          ) : null}
        </Card>
      </ScrollView>
    </View>
  );
}

function who(seat: Seat) {
  return SEAT_NAME[seat];
}

/** "West led ♦5. You won it with the ♦A." */
function trickSummary(t: PlayState['tricks'][number]): string {
  const lead = t.cards[0];
  const win = t.cards.find((x) => x.seat === t.winner)!;
  return `${who(lead.seat)} led ${cardLabel(lead.card)}. ${who(win.seat)} won it with ${cardLabel(win.card)}.`;
}
