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
import { isRed, tricksNeeded } from '../engine/cards';
import { seatName, strainText as strainName, t } from '../i18n';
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
  const result = made ? (diff === 0 ? t('review.madeExactly') : diff === 1 ? t('review.overOne') : t('review.overMany', { n: diff })) : t('review.down', { n: -diff });
  const youWon = made !== defending;
  const off = calls.filter((x) => x.mine !== x.coach).length;
  const strainText = strainName(s.strain);

  return (
    <Screen title={s.board ? t('bid.explainBoard', { n: s.board }) : t('review.yourHand')} onBack={onBack}>
      {/* 1. the outcome */}
      <Card pad={18}>
        <Text style={{ fontFamily: font.display, fontSize: size.title + 6, color: youWon ? c.good : c.bad, marginBottom: 4 }}>{youWon ? t('play.youWon') : t('play.youLost')}</Text>
        <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>
          {s.level}
          <Text style={{ color: s.strain !== 'NT' && isRed(s.strain) ? c.heart : c.ink }}>{strainText}</Text>
          {s.doubled === 2 ? t('review.redoubled') : s.doubled === 1 ? t('review.doubled') : ''} {declarer === 'S' ? t('bid.byYou') : t('bid.by', { seat: seatName(declarer) })}
        </Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.ink, marginTop: 6 }}>
          {result}{' '}
          {declarer === 'S' ? t('play.neededYou', { need, got: final.declarerTricks }) : t('play.needed', { seat: seatName(declarer), need, got: final.declarerTricks })}
        </Text>
        <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: youWon ? c.good : c.bad, marginTop: 4 }}>
          {t('review.nsScore', { score: hand.score > 0 ? `+${hand.score}` : hand.score })}
        </Text>
      </Card>

      {/* 2. the bidding */}
      {s.auction ? (
        <View style={{ marginTop: 22 }}>
          <Text style={{ fontFamily: font.display, fontSize: size.heading, color: c.ink }}>{t('review.theBidding')}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>
            {calls.length === 0 ? t('review.noCalls') : off === 0 ? t('review.allMatch') : t('review.couldBeBetter', { off, n: calls.length })}
          </Text>
          <AuctionView a={s.auction} />
          <View style={{ gap: 10 }}>
            {calls.map((x, i) => {
              const ok = x.mine === x.coach;
              return (
                <View key={i} style={{ backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, borderLeftWidth: 5, borderLeftColor: ok ? c.goodMark : c.badMark, padding: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft }}>{t('review.you')}</Text>
                    <CallText call={x.mine} size={size.body + 2} />
                    {ok ? (
                      <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.good }}>{t('review.goodCall')}</Text>
                    ) : (
                      <>
                        <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft }}>{'  '}{t('review.betterCall')}</Text>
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
        <Text style={{ fontFamily: font.display, fontSize: size.heading, color: c.ink }}>{t('review.thePlay')}</Text>
        {decisions.length ? (
          <>
            <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4, marginBottom: 12 }}>{defending ? t('review.playSubDefend', { seat: seatName(declarer) }) : t('review.playSub')}</Text>
            <Btn title={t('review.reviewPlay')} onPress={() => setPlayOpen(true)} />
          </>
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>
            {t('review.noCards')}
          </Text>
        )}
      </View>
    </Screen>
  );
}
