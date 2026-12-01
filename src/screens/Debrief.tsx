/**
 * Game debrief: rewatch the hand trick by trick with all four hands open,
 * while the coach studies each of your decisions double-dummy and points out what would have worked better.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, Progress as Bar, Rich } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { Table, SEAT_NAME } from '../ui/Table';
import { sameCard, sideOf, cardLabel, type Card as C, type Seat } from '../engine/cards';
import type { PlayState } from '../engine/play';
import { reviewDecision, explainReview, type Decision, type DecisionReview } from '../engine/coach';
import type { PlaySetup } from './PlayHand';

type Review = DecisionReview | null | undefined; // undefined = not studied yet, null = too big to solve

export function Debrief({ setup, final, decisions, onBack }: { setup: PlaySetup; final: PlayState; decisions: Decision[]; onBack: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const need = setup.level + 6;
  const [trick, setTrick] = useState(0);
  const [auto, setAuto] = useState(false);
  const [reviews, setReviews] = useState<Review[]>(() => decisions.map(() => undefined));
  const cancelled = useRef(false);

  // Study decisions from the end of the hand backwards (endings are quick), yielding between each so the screen stays smooth.
  useEffect(() => {
    cancelled.current = false;
    let i = decisions.length - 1;
    const step = () => {
      if (cancelled.current || i < 0) return;
      const r = reviewDecision(decisions[i], 150_000);
      const idx = i;
      setReviews((old) => old.map((x, k) => (k === idx ? r : x)));
      i--;
      setTimeout(step, 0);
    };
    const t = setTimeout(step, 50);
    return () => {
      cancelled.current = true;
      clearTimeout(t);
    };
  }, [decisions]);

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
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, maxWidth: 600, width: '100%', alignSelf: 'center' }}>
        <Pressable onPress={onBack} style={{ padding: 10, minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.primary }}>{'‹'} Back</Text>
        </Pressable>
        <Text style={{ flex: 1, textAlign: 'center', fontFamily: font.semibold, fontSize: size.heading, color: c.ink, marginRight: 60 }}>Debrief</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 + insets.bottom, maxWidth: 600, width: '100%', alignSelf: 'center' }}>
        <Card pad={18}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>
            {made ? 'You made it' : `Down ${need - final.declarerTricks}`} with {final.declarerTricks} tricks
          </Text>
          {studied < decisions.length ? (
            <View style={{ marginTop: 10, gap: 6 }}>
              <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>The coach is studying your play...</Text>
              <Bar value={studied / Math.max(1, decisions.length)} />
            </View>
          ) : (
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
          )}
          {mistakes.length ? (
            <View style={{ marginTop: 10, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {mistakes.map((m) => (
                <Btn key={m.i} title={`Trick ${m.r.trickIndex + 1}`} kind="secondary" small onPress={() => { setAuto(false); setTrick(m.r.trickIndex); }} />
              ))}
            </View>
          ) : null}
        </Card>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 8 }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>Trick {trick + 1} of 13</Text>
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: won ? c.good : c.bad }}>
            {SEAT_NAME[t.winner]} won it{won ? ' for your side' : ''}
          </Text>
        </View>
        <Table hands={hands} trick={t.cards.map((x) => ({ seat: x.seat, card: x.card }))} winner={t.winner} compactSides />

        {notes.length ? (
          notes.map((n) => (
            <View key={n.i} style={{ backgroundColor: c.accentSoft, borderRadius: 16, padding: 14, marginTop: 12 }}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.accent, marginBottom: 4 }}>Coach</Text>
              <Rich text={explainReview(n.r, need)} style={{ fontSize: size.small }} />
            </View>
          ))
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 12 }}>
            {reviews.some((r, i) => r === undefined && decisions[i].before.tricks.length === trick) ? 'Studying this trick...' : trickSummary(t)}
          </Text>
        )}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Btn title="Previous" kind="ghost" small disabled={trick === 0} onPress={() => { setAuto(false); setTrick((x) => Math.max(0, x - 1)); }} style={{ flex: 1 }} />
          <Btn title={auto ? 'Pause' : 'Watch'} kind="secondary" small onPress={() => setAuto((a) => !a)} style={{ flex: 1 }} />
          <Btn title="Next" kind="ghost" small disabled={trick === 12} onPress={() => { setAuto(false); setTrick((x) => Math.min(12, x + 1)); }} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </View>
  );
}

function who(seat: Seat) {
  return seat === 'S' ? 'You' : seat === 'N' ? 'Dummy' : SEAT_NAME[seat];
}

/** "West led ♦5. You won it with the ♦A." */
function trickSummary(t: PlayState['tricks'][number]): string {
  const lead = t.cards[0];
  const win = t.cards.find((x) => x.seat === t.winner)!;
  return `${who(lead.seat)} led ${cardLabel(lead.card)}. ${who(win.seat)} won it with ${cardLabel(win.card)}.`;
}
