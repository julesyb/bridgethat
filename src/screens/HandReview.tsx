/**
 * Learn from a hand you played: the result first, then your calls next to the coach's, then the play.
 * The verdicts are direct ("A better call was 3♠") with the reason, never scolding.
 */
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Btn, Card } from '../ui/kit';
import { AuctionView, CallText } from '../ui/bridge';
import { GameMode } from '../ui/GameMode';
import { FadeIn } from '../ui/motion';
import { font, radius, size, useTheme } from '../ui/theme';
import { SEAT_NAME, SUIT_SYMBOL, isRed, tricksNeeded } from '../engine/cards';
import { reviewAuction, replayHand, type LoggedHand } from '../engine/review';
import { Debrief } from './Debrief';
import { useProgress } from '../progress';

export function HandReview({ hand, onBack }: { hand: LoggedHand; onBack: () => void }) {
  const c = useTheme();
  const [playOpen, setPlayOpen] = useState(false);
  const s = hand.setup;
  const declarer = s.declarer ?? 'S';
  const { final, decisions, defending } = useMemo(() => replayHand(hand), [hand]);
  const { p } = useProgress();
  const calls = useMemo(() => (s.auction ? reviewAuction(s.deal.S, s.auction, p.system ?? 'standard') : []), [s, p.system]);
  const reviews = useMemo(() => [], []);

  if (playOpen)
    return (
      <GameMode>
        <FadeIn style={{ flex: 1 }}>
          <Debrief setup={s} final={final} decisions={decisions} reviews={reviews} onBack={() => setPlayOpen(false)} />
        </FadeIn>
      </GameMode>
    );

  const need = tricksNeeded(s.level);
  const made = final.declarerTricks >= need;
  const diff = final.declarerTricks - need;
  const result = made ? (diff === 0 ? 'Made exactly.' : `Made with ${diff} overtrick${diff > 1 ? 's' : ''}.`) : `Down ${-diff}.`;
  const youWon = made !== defending;
  const off = calls.filter((x) => x.mine !== x.coach).length;
  const strainText = s.strain === 'NT' ? 'NT' : SUIT_SYMBOL[s.strain];

  return (
    <Screen title={s.board ? `Board ${s.board}` : 'Your hand'} onBack={onBack}>
      {/* 1. the outcome */}
      <Card pad={18}>
        <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>
          {s.level}
          <Text style={{ color: s.strain !== 'NT' && isRed(s.strain) ? c.heart : c.ink }}>{strainText}</Text>
          {s.doubled === 2 ? ' redoubled' : s.doubled === 1 ? ' doubled' : ''} by {SEAT_NAME[declarer]}
        </Text>
        <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: youWon ? c.good : c.bad, marginTop: 6 }}>
          {defending ? (made ? 'They made it.' : `You beat it by ${-diff}.`) : result} {final.declarerTricks} tricks for {declarer === 'S' ? 'you' : SEAT_NAME[declarer]}.
        </Text>
        <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: youWon ? c.good : c.bad, marginTop: 4 }}>
          North-South {hand.score > 0 ? `+${hand.score}` : hand.score}
        </Text>
      </Card>

      {/* 2. the bidding */}
      {s.auction ? (
        <View style={{ marginTop: 22 }}>
          <Text style={{ fontFamily: font.display, fontSize: size.heading, color: c.ink }}>The bidding</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>
            {calls.length === 0 ? 'You made no calls.' : off === 0 ? 'Every call you made matches the coach.' : `${off} of your ${calls.length} calls could be better.`}
          </Text>
          <AuctionView a={s.auction} />
          <View style={{ gap: 10 }}>
            {calls.map((x, i) => {
              const ok = x.mine === x.coach;
              return (
                <View key={i} style={{ backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, borderLeftWidth: 5, borderLeftColor: ok ? c.goodMark : c.badMark, padding: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft }}>You:</Text>
                    <CallText call={x.mine} size={size.body + 2} />
                    {ok ? (
                      <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.good }}>Good call.</Text>
                    ) : (
                      <>
                        <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft }}>  A better call was</Text>
                        <CallText call={x.coach} size={size.body + 2} />
                      </>
                    )}
                  </View>
                  {!ok ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 6, lineHeight: size.small * 1.4 }}>{x.why}</Text> : null}
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* 3. the play */}
      <View style={{ marginTop: 22, marginBottom: 12 }}>
        <Text style={{ fontFamily: font.display, fontSize: size.heading, color: c.ink }}>The play</Text>
        {decisions.length ? (
          <>
            <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4, marginBottom: 12 }}>{defending ? `Trick by trick, with the cards that would have held ${SEAT_NAME[declarer]} to fewer tricks.` : 'Trick by trick, with the cards that would have taken more tricks.'}</Text>
            <Btn title="Review the play" onPress={() => setPlayOpen(true)} />
          </>
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>
            No cards to review.
          </Text>
        )}
      </View>
    </Screen>
  );
}
