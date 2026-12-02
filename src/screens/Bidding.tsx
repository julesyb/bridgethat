/**
 * The auction, before the play. You sit South; partner and the robots bid in turn, starting with the dealer.
 * When the bidding ends, the contract decides who declares: your side (you play it) or theirs (you defend).
 */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../ui/kit';
import { AuctionView, BidBox } from '../ui/bridge';
import { PlayingCard } from '../ui/GameTable';
import { FadeIn } from '../ui/motion';
import { Brackets } from '../ui/Brackets';
import { GameControls } from '../ui/GameControls';
import { useLayout } from '../ui/layout';
import { HomeButton } from '../ui/HomeButton';
import { font, radius, size, space, useTheme } from '../ui/theme';
import { SEAT_NAME, SUIT_SYMBOL, hcp, isRed, sideOf, suitCards, type Card } from '../engine/cards';
import { auctionOver, contractOf, robotCall, toCall, type Auction } from '../engine/auction';
import { hintFor } from '../engine/review';
import { dealerFor, setupFromAuction, vulnerability, type FreshDeal, type PlaySetup } from '../engine/setup';
import { useProgress } from '../progress';
import { cue } from '../ui/feedback';


/** Your thirteen cards in one row, sized to the screen. */
function HandRow({ cards, maxCard = 104 }: { cards: Card[]; maxCard?: number }) {
  const [w, setW] = useState(360);
  const list = (['S', 'H', 'C', 'D'] as const).flatMap((s) => suitCards(cards, s));
  const cw = Math.min(maxCard, w / 5.2);
  const step = list.length > 1 ? Math.min(cw * 0.75, (w - cw) / (list.length - 1)) : 0;
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: cw * 1.4, width: '100%' }}>
      {list.map((cd, i) => (
        <View key={`${cd.suit}${cd.rank}`} style={{ position: 'absolute', left: (w - (cw + step * (list.length - 1))) / 2 + i * step, top: 0, zIndex: i }}>
          <PlayingCard card={cd} w={cw} h={cw * 1.4} />
        </View>
      ))}
    </View>
  );
}

export function Bidding({ fresh, onExit, onDone }: { fresh: FreshDeal; onExit: () => void; onDone: (s: PlaySetup | null) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { short, big, huge, height } = useLayout();
  const { p } = useProgress();
  const [a, setA] = useState<Auction>({ dealer: dealerFor(fresh.board), calls: [] });
  const [explain, setExplain] = useState(false);
  const over = auctionOver(a);
  const turn = toCall(a);
  const myTurn = !over && turn === 'S';

  // a soft ding when the auction comes round to you
  useEffect(() => {
    if (myTurn) cue('turn', p);
  }, [myTurn]); // eslint-disable-line react-hooks/exhaustive-deps

  // robots call one at a time, so you can follow the auction
  useEffect(() => {
    if (over || turn === 'S') return;
    const t = setTimeout(() => setA((x) => ({ ...x, calls: [...x.calls, robotCall(fresh.deal[toCall(x)], x)] })), 750);
    return () => clearTimeout(t);
  }, [a, over, turn, fresh]);

  // hints are the player's choice, from the bulb button: off unless they turn it on
  const hint = useMemo(() => (myTurn && p.tips ? hintFor(fresh.deal.S, a) : null), [myTurn, p.tips, fresh, a]);
  const showHint = !!hint;
  const call = (x: string) => {
    cue('card', p);
    setA((cur) => ({ ...cur, calls: [...cur.calls, x] }));
  };

  const v = vulnerability(fresh.board);
  const contract = over ? contractOf(a) : null;
  const setup = over ? setupFromAuction(fresh, a) : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top + 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center' }}>
        <View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <HomeButton onPress={onExit} />
            {/* a phone has no hover: tap for what Dealer and the red lines mean */}
            <Pressable onPress={() => setExplain((x) => !x)} accessibilityRole="button" accessibilityLabel={explain ? 'Hide explanation' : 'What do the marks mean?'} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: radius.chip, backgroundColor: explain ? c.cardBack : 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: explain ? '#FFFFFF' : c.ink }}>i</Text>
            </Pressable>
          </View>
        </View>
        <View style={{ flex: 1, alignItems: 'center' }}>

        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <GameControls />
        </View>
      </View>

      {/* the auction is the moment: everything sits together in one focused block in the middle.
          A phone held sideways splits it into two columns (auction left, bid box and hand right) so nothing falls below the fold. */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: space.page, paddingTop: short ? 2 : 8, paddingBottom: (short ? 4 : 16) + insets.bottom }}>
        <View style={{ width: '100%', maxWidth: short ? 980 : huge ? 760 : big ? 640 : 480, alignSelf: 'center', gap: 12, flexDirection: short ? 'row' : 'column', alignItems: short ? 'center' : 'stretch' }}>
          <View style={{ gap: 12, flex: short ? 1 : undefined }}>
            <AuctionView large board={fresh.board} vul={v} explain={explain} a={{ dealer: a.dealer, calls: myTurn ? [...a.calls, '?'] : a.calls }} />
            {showHint ? (
              <FadeIn key={a.calls.length} style={{ backgroundColor: c.surface, borderRadius: radius.card, padding: 14 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>Coach would bid {hint!.call === 'P' ? 'Pass' : hint!.call === 'X' ? 'Dbl' : hint!.call.replace(/[CDHS]$/, (m) => SUIT_SYMBOL[m as 'S'])}</Text>
                <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, lineHeight: size.small * 1.4 }}>{hint!.why}</Text>
              </FadeIn>
            ) : null}
          </View>
          <View style={{ gap: 12, flex: short ? 1.2 : undefined }}>
            {over ? (
              // the auction is over: the result takes the bid box's place, so nothing sits behind a sheet
              <FadeIn style={{ backgroundColor: c.surface, borderRadius: radius.xl, paddingTop: 22, paddingBottom: 20, paddingHorizontal: 20, alignItems: 'center' }}>
                {contract && setup ? (
                  <>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.5, color: c.inkSoft }}>CONTRACT</Text>
                    <View style={{ marginTop: 10 }}>
                      <Brackets color={c.ink} arm={18} weight={3} pad={10}>
                        <Text style={{ fontFamily: font.display, fontSize: 52, lineHeight: 58, color: c.ink, textAlign: 'center' }}>
                          {contract.level}
                          <Text style={{ color: contract.strain !== 'NT' && isRed(contract.strain) ? c.heart : c.ink }}>{contract.strain === 'NT' ? 'NT' : SUIT_SYMBOL[contract.strain]}</Text>
                          {contract.doubled === 2 ? 'XX' : contract.doubled === 1 ? 'X' : ''}
                        </Text>
                      </Brackets>
                    </View>
                    <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft, marginTop: 10 }}>
                      by {contract.declarer === 'S' ? 'you' : SEAT_NAME[contract.declarer]}
                      {contract.doubled === 2 ? ', redoubled' : contract.doubled === 1 ? ', doubled' : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14 }}>
                      {[
                        (({ N: 'E', E: 'S', S: 'W', W: 'N' } as const)[contract.declarer] === 'S' ? 'You lead' : `${SEAT_NAME[({ N: 'E', E: 'S', S: 'W', W: 'N' } as const)[contract.declarer]]} leads`),
                        sideOf(contract.declarer) === 'EW' ? 'You defend' : contract.declarer === 'N' ? 'You play both hands' : 'Partner is dummy',
                      ].map((t) => (
                        <View key={t} style={{ backgroundColor: 'rgba(91,140,255,0.16)', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14 }}>
                          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink }}>{t}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={{ marginTop: 18, alignSelf: 'stretch' }}>
                      <Btn title={sideOf(contract.declarer) === 'NS' ? 'Play the hand' : 'Defend'} onPress={() => onDone(setup)} />
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.5, color: c.inkSoft }}>NO CONTRACT</Text>
                    <Text style={{ fontFamily: font.display, fontSize: 40, color: c.ink, marginTop: 8 }}>Passed out</Text>
                    <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>Four passes. No score.</Text>
                    <View style={{ marginTop: 18, alignSelf: 'stretch' }}>
                      <Btn title="Next hand" onPress={() => onDone(null)} />
                    </View>
                  </>
                )}
              </FadeIn>
            ) : (
              /* the box stays in place while the others bid (dimmed), so nothing jumps; brackets frame it when it's your turn */
              <View>
              <View style={{ alignItems: 'center', minHeight: 36, justifyContent: 'center' }}>
                {myTurn ? (
                  <FadeIn key={a.calls.length} rise={4} style={{ backgroundColor: c.cardBack, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 16 }}>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: '#FFFFFF' }}>Your turn</Text>
                  </FadeIn>
                ) : null}
              </View>
              <Brackets color={myTurn ? c.primary : 'transparent'} arm={24} weight={3} pad={short ? 8 : 12} style={{ marginHorizontal: short ? -8 : -12 }}>
                <View pointerEvents={myTurn ? 'auto' : 'none'} style={{ opacity: myTurn ? 1 : 0.45 }}>
                  <BidBox large key={`box-${a.calls.length}`} auction={{ dealer: a.dealer, calls: a.calls }} onBid={call} glow={showHint ? hint!.call : undefined} />
                </View>
              </Brackets>
              </View>
            )}
            {p.tips ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{hcp(fresh.deal.S)} high-card points</Text> : null}
            <HandRow cards={fresh.deal.S} maxCard={short ? height * 0.14 : 104} />
          </View>
        </View>
      </ScrollView>

    </View>
  );
}
