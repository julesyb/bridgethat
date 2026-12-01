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
import { FadeIn, SlideUp } from '../ui/motion';
import { Brackets } from '../ui/Brackets';
import { IconClose } from '../ui/icons';
import { font, radius, size, space, useTheme } from '../ui/theme';
import { SEAT_NAME, SUIT_SYMBOL, hcp, isRed, sideOf, suitCards, type Card, type Seat } from '../engine/cards';
import { auctionOver, contractOf, parseBid, robotCall, seatAt, toCall, type Auction } from '../engine/auction';
import { openingBid, respondTo1NT, respondToMajor, directAction } from '../engine/bidding';
import { dealerFor, setupFromAuction, vulnerability, type FreshDeal, type PlaySetup } from '../engine/setup';
import { useProgress } from '../progress';
import { cue } from '../ui/feedback';

const who = (s: Seat) => (s === 'S' ? 'You' : s === 'N' ? 'Partner' : SEAT_NAME[s]);

/** The coach's suggestion for your call, with the reason when it's a standard situation. */
function hintFor(hand: Card[], a: Auction): { call: string; why: string } {
  const call = robotCall(hand, a);
  const calls = a.calls.map((c, i) => ({ c, seat: seatAt(a, i) }));
  const bids = calls.filter((x) => parseBid(x.c));
  const mine = calls.filter((x) => x.seat === 'S' && x.c !== 'P');
  const ours = calls.filter((x) => sideOf(x.seat) === 'NS' && x.c !== 'P');
  const reasonIf = (adv: { call: string; reason: string }) => (adv.call === call && adv.reason ? adv.reason : '');
  let why = '';
  if (!bids.length) why = reasonIf(openingBid(hand));
  else if (bids[0].seat === 'N' && !mine.length && bids.length === 1) {
    const o = parseBid(bids[0].c)!;
    if (o.level === 1 && o.strain === 'NT') why = reasonIf(respondTo1NT(hand));
    else if (o.level === 1 && (o.strain === 'H' || o.strain === 'S')) why = reasonIf(respondToMajor(hand, o.strain));
  } else if (sideOf(bids[0].seat) === 'EW' && !ours.length && bids.length === 1) {
    const o = parseBid(bids[0].c)!;
    if (o.level === 1 && o.strain !== 'NT') why = reasonIf(directAction(hand, o.strain));
  }
  if (!why) why = call === 'P' ? 'Nothing more to show.' : 'Your points plus what partner has shown.';
  return { call, why };
}

/** Your thirteen cards in one row, sized to the screen. */
function HandRow({ cards }: { cards: Card[] }) {
  const [w, setW] = useState(360);
  const list = (['S', 'H', 'C', 'D'] as const).flatMap((s) => suitCards(cards, s));
  const cw = Math.min(78, w / 5.2);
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

export function Bidding({ fresh, coached, onExit, onDone }: { fresh: FreshDeal; coached: boolean; onExit: () => void; onDone: (s: PlaySetup | null) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { p } = useProgress();
  const [a, setA] = useState<Auction>({ dealer: dealerFor(fresh.board), calls: [] });
  const [hintOpen, setHintOpen] = useState(false);
  const over = auctionOver(a);
  const turn = toCall(a);
  const myTurn = !over && turn === 'S';

  // robots call one at a time, so you can follow the auction
  useEffect(() => {
    if (over || turn === 'S') return;
    const t = setTimeout(() => setA((x) => ({ ...x, calls: [...x.calls, robotCall(fresh.deal[toCall(x)], x)] })), 750);
    return () => clearTimeout(t);
  }, [a, over, turn, fresh]);

  const hint = useMemo(() => (myTurn && coached ? hintFor(fresh.deal.S, a) : null), [myTurn, coached, fresh, a]);
  const showHint = !!hint && (hintOpen || p.tips);
  const call = (x: string) => {
    cue('card', p);
    setHintOpen(false);
    setA((cur) => ({ ...cur, calls: [...cur.calls, x] }));
  };

  const v = vulnerability(fresh.board);
  const vulText = v === 'None' ? 'Nobody vulnerable' : v === 'Both' ? 'Both sides vulnerable' : v === 'NS' ? 'Your side vulnerable' : 'They are vulnerable';
  const contract = over ? contractOf(a) : null;
  const setup = over ? setupFromAuction(fresh, a) : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top + 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={onExit} accessibilityLabel="Close" style={{ padding: 12, minWidth: 48, minHeight: 48, justifyContent: 'center' }}>
          <IconClose color={c.ink} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>Bidding</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>
            Board {fresh.board} {'·'} {who(a.dealer)} {a.dealer === 'S' ? 'deal' : 'deals'} {'·'} {vulText}
          </Text>
        </View>
        <View style={{ minWidth: 48, alignItems: 'flex-end' }}>
          {hint && !p.tips ? (
            <Pressable onPress={() => setHintOpen((o) => !o)} accessibilityLabel={hintOpen ? 'Hide hint' : 'Show hint'} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: radius.chip, borderWidth: 1, borderColor: c.lineControl, backgroundColor: hintOpen ? c.surfaceAlt : 'transparent', justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink }}>Hint</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* the auction is the moment: everything sits together in one focused column in the middle */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: space.page, paddingTop: 8, paddingBottom: 16 + insets.bottom }}>
        <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', gap: 12 }}>
          <AuctionView large a={{ dealer: a.dealer, calls: myTurn ? [...a.calls, '?'] : a.calls }} />
          <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink, textAlign: 'center', minHeight: size.body * 1.4 }}>
            {over ? '' : myTurn ? 'Your call' : `${who(turn)} is thinking...`}
          </Text>
          {showHint ? (
            <FadeIn key={a.calls.length} style={{ backgroundColor: c.surface, borderRadius: radius.card, padding: 14 }}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>Coach would bid {hint!.call === 'P' ? 'Pass' : hint!.call === 'X' ? 'Double' : hint!.call.replace(/[CDHS]$/, (m) => SUIT_SYMBOL[m as 'S'])}</Text>
              <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, lineHeight: size.small * 1.4 }}>{hint!.why}</Text>
            </FadeIn>
          ) : null}
          {/* the box stays in place while the others bid (dimmed), so nothing jumps; brackets frame it when it's your turn */}
          <Brackets color={myTurn ? c.primary : 'transparent'} arm={24} weight={3} pad={12}>
            <View pointerEvents={myTurn ? 'auto' : 'none'} style={{ opacity: myTurn ? 1 : 0.45 }}>
              <BidBox large key={`box-${a.calls.length}`} auction={{ dealer: a.dealer, calls: a.calls }} onBid={call} glow={showHint ? hint!.call : undefined} />
            </View>
          </Brackets>
          {coached ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{hcp(fresh.deal.S)} high-card points</Text> : null}
          <HandRow cards={fresh.deal.S} />
        </View>
      </ScrollView>

      {over ? (
        <SlideUp style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, borderColor: c.line, padding: 20, paddingBottom: 20 + insets.bottom }}>
          <View style={{ maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>
            {contract && setup ? (
              <>
                <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>
                  {contract.level}
                  <Text style={{ color: contract.strain !== 'NT' && isRed(contract.strain) ? c.heart : c.ink }}>{contract.strain === 'NT' ? 'NT' : SUIT_SYMBOL[contract.strain]}</Text>
                  {contract.doubled === 2 ? ' redoubled' : contract.doubled === 1 ? ' doubled' : ''} by {contract.declarer === 'S' ? 'you' : contract.declarer === 'N' ? 'partner' : SEAT_NAME[contract.declarer]}
                </Text>
                <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6, lineHeight: size.body * 1.4 }}>
                  {contract.declarer === 'S'
                    ? 'You declare. West leads.'
                    : contract.declarer === 'N'
                      ? "Partner declares. You play from partner's seat; your cards are dummy. The opponent on your left leads."
                      : contract.declarer === 'E'
                        ? 'East declares. You lead.'
                        : 'West declares. Partner leads.'}
                </Text>
                <View style={{ marginTop: 16 }}>
                  <Btn title={sideOf(contract.declarer) === 'NS' ? 'Play the hand' : 'Defend'} onPress={() => onDone(setup)} />
                </View>
              </>
            ) : (
              <>
                <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>Passed out</Text>
                <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 6 }}>All four passed.</Text>
                <View style={{ marginTop: 16 }}>
                  <Btn title="Next board" onPress={() => onDone(null)} />
                </View>
              </>
            )}
          </View>
        </SlideUp>
      ) : null}
    </View>
  );
}
