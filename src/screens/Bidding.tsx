/**
 * The auction, before the play. You sit South; partner and the robots bid in turn, starting with the dealer.
 * When the bidding ends, the contract decides who declares: your side (you play it) or theirs (you defend).
 *
 * The same screen serves pass and play (`people`: friends' seats on this device, passed round with a cover between them)
 * and live rooms (`auction`, `seat`, `onCall`: the host runs the auction and this device calls only for its own seat).
 */
import { useEffect, useMemo, useState } from 'react';
import { PassCover } from '../ui/Sheet';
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
import { hcp, isRed, partnerOf, sideOf, suitCards, type Card, type Seat } from '../engine/cards';
import { auctionOver, contractOf, robotCall, toCall, type Auction, type Call } from '../engine/auction';
import { hintFor } from '../engine/review';
import { dealerFor, setupFromAuction, vulnerability, type FreshDeal, type PlaySetup } from '../engine/setup';
import { useProgress } from '../progress';
import { cue } from '../ui/feedback';
import { callText, rankText, seatName, strainText, t } from '../i18n';


/** Your thirteen cards in one row, sized to the screen. */
/** High-card points per card: ace 4, king 3, queen 2, jack 1. */
const HCP_OF: Record<number, number> = { 14: 4, 13: 3, 12: 2, 11: 1 };

function HandRow({ cards, maxCard = 104, counted = false }: { cards: Card[]; maxCard?: number; counted?: boolean }) {
  const [w, setW] = useState(360);
  const list = (['S', 'H', 'C', 'D'] as const).flatMap((s) => suitCards(cards, s));
  const cw = Math.min(maxCard, w / 5.2);
  const step = list.length > 1 ? Math.min(cw * 0.75, (w - cw) / (list.length - 1)) : 0;
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: cw * 1.4, width: '100%' }}>
      {list.map((cd, i) => (
        <View key={`${cd.suit}${cd.rank}`} style={{ position: 'absolute', left: (w - (cw + step * (list.length - 1))) / 2 + i * step, top: 0, zIndex: i }}>
          <PlayingCard card={cd} w={cw} h={cw * 1.4} />
          {counted && HCP_OF[cd.rank] ? (
            // the card's points, in the strip of the card that stays visible
            <View style={{ position: 'absolute', left: Math.max(2, Math.min(step, cw) / 2 - 11), bottom: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: '#0F1B47', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.semibold, fontSize: 13, color: '#FFFFFF' }}>{HCP_OF[cd.rank]}</Text>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** "A 4 + K 3 + Q 2 = 9 high-card points", in the order the cards sit in the hand. */
function countLine(cards: Card[]): string {
  const list = (['S', 'H', 'C', 'D'] as const).flatMap((s) => suitCards(cards, s)).filter((c) => HCP_OF[c.rank]);
  const total = list.reduce((n, c) => n + HCP_OF[c.rank], 0);
  if (!list.length) return t('bid.countNone');
  return t('bid.countSum', { sum: list.map((c) => `${rankText(c.rank)} ${HCP_OF[c.rank]}`).join(' + '), n: total });
}

const LEADER: Record<Seat, Seat> = { N: 'E', E: 'S', S: 'W', W: 'N' };

export function Bidding({
  fresh,
  onExit,
  onDone,
  people = [],
  auction,
  seat = 'S',
  onCall,
  waiting,
  notice,
  exitLabel,
  initial,
  onChange,
}: {
  fresh: FreshDeal;
  onExit: () => void;
  /** left out in a live room, where the host moves the table on */
  onDone?: (s: PlaySetup | null) => void;
  /** pass and play: friends' seats besides South on this device */
  people?: Seat[];
  /** live room: the auction as the host has it */
  auction?: Auction;
  /** live room: the seat this device calls for */
  seat?: Seat;
  onCall?: (call: Call) => void;
  /** shown under the result while waiting for the host */
  waiting?: string;
  /** a line at the top, such as the connection state */
  notice?: string;
  exitLabel?: string;
  /** an auction picked up part way (a saved hand) */
  initial?: Auction;
  /** told of each call, so the hand can be kept */
  onChange?: (a: Auction) => void;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { short, big, huge, height } = useLayout();
  const { p, update } = useProgress();
  const [own, setA] = useState<Auction>(() => initial ?? { dealer: dealerFor(fresh.board), calls: [] });
  useEffect(() => {
    if (!auction) onChange?.(own);
  }, [own]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = !!auction;
  const passing = !live && people.length > 0;
  const a = auction ?? own;
  const humans: Seat[] = live ? (onCall ? [seat] : []) : ['S', ...people];
  const [explain, setExplain] = useState(false);
  const over = auctionOver(a);
  const turn = toCall(a);
  // pass and play: whoever called last holds the device; '' until the first person takes it
  const [holder, setHolder] = useState<Seat | ''>('');
  const cover = passing && !over && humans.includes(turn) && turn !== holder;
  // pass and play hides the last hand once the auction is over, ready to hand the device on
  const viewer: Seat | null = live ? (onCall ? seat : null) : passing ? (over ? null : holder || null) : 'S';
  const myTurn = !over && !cover && humans.includes(turn);
  const you: Seat | null = live ? (onCall ? seat : null) : passing ? null : 'S';

  // a soft ding when the auction comes round to you
  useEffect(() => {
    if (myTurn) cue('turn', p);
  }, [myTurn]); // eslint-disable-line react-hooks/exhaustive-deps

  // robots call one at a time, so you can follow the auction (a live room's host runs its robots)
  useEffect(() => {
    if (live || over || humans.includes(turn)) return;
    const timer = setTimeout(() => setA((x) => ({ ...x, calls: [...x.calls, robotCall(fresh.deal[toCall(x)], x, p.system ?? 'standard')] })), 750);
    return () => clearTimeout(timer);
  }, [a, over, turn, fresh]); // eslint-disable-line react-hooks/exhaustive-deps

  // hints are the player's choice, from the bulb button: off unless they turn it on
  const hint = useMemo(() => (myTurn && p.tips && viewer ? hintFor(fresh.deal[viewer], a, p.system ?? 'standard') : null), [myTurn, p.tips, fresh, a, viewer, p.system]);
  const showHint = !!hint;
  const call = (x: string) => {
    if (!myTurn) return;
    cue('card', p);
    if (onCall) onCall(x);
    else setA((cur) => ({ ...cur, calls: [...cur.calls, x] }));
  };

  const v = vulnerability(fresh.board);
  const contract = over ? contractOf(a) : null;
  const setup = over ? setupFromAuction(fresh, a) : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top + 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center' }}>
        <View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <HomeButton onPress={onExit} label={exitLabel} />
            {/* a phone has no hover: tap for what Dealer and the red lines mean */}
            <Pressable onPress={() => setExplain((x) => !x)} accessibilityRole="button" accessibilityLabel={explain ? t('bid.hideExplain') : t('bid.marks')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: radius.chip, backgroundColor: explain ? c.cardBack : 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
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
            {notice ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{notice}</Text> : null}
            <AuctionView large board={fresh.board} vul={v} explain={explain} you={live ? you : viewer} a={{ dealer: a.dealer, calls: myTurn ? [...a.calls, '?'] : a.calls }} />
            {showHint ? (
              <FadeIn key={a.calls.length} style={{ backgroundColor: c.surface, borderRadius: radius.card, padding: 14 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{t('bid.recommended', { call: callText(hint!.call) })}</Text>
                <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, lineHeight: size.small * 1.4 }}>{t('bid.why', { why: hint!.why })}</Text>
              </FadeIn>
            ) : null}
          </View>
          <View style={{ gap: 12, flex: short ? 1.2 : undefined }}>
            {over ? (
              // the auction is over: the result takes the bid box's place, so nothing sits behind a sheet
              <FadeIn style={{ backgroundColor: c.surface, borderRadius: radius.xl, paddingTop: 22, paddingBottom: 20, paddingHorizontal: 20, alignItems: 'center' }}>
                {contract && setup ? (
                  <>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.5, color: c.inkSoft }}>{t('bid.contract')}</Text>
                    <View style={{ marginTop: 10 }}>
                      <Brackets color={c.ink} arm={18} weight={3} pad={10}>
                        <Text style={{ fontFamily: font.display, fontSize: 52, lineHeight: 58, color: c.ink, textAlign: 'center' }}>
                          {contract.level}
                          <Text style={{ color: contract.strain !== 'NT' && isRed(contract.strain) ? c.heart : c.ink }}>{strainText(contract.strain)}</Text>
                          {contract.doubled === 2 ? 'XX' : contract.doubled === 1 ? 'X' : ''}
                        </Text>
                      </Brackets>
                    </View>
                    <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft, marginTop: 10 }}>
                      {contract.declarer === you ? t('bid.byYou') : t('bid.by', { seat: seatName(contract.declarer) })}
                      {contract.doubled === 2 ? t('bid.redoubled') : contract.doubled === 1 ? t('bid.doubled') : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 14 }}>
                      {[
                        LEADER[contract.declarer] === you ? t('bid.youLead') : t('bid.leads', { seat: seatName(LEADER[contract.declarer]) }),
                        you !== 'S' || live
                          ? partnerOf(contract.declarer) === you
                            ? t('bid.youDummy')
                            : t('bid.isDummy', { seat: seatName(partnerOf(contract.declarer)) })
                          : sideOf(contract.declarer) === 'EW'
                            ? t('bid.youDefend')
                            : contract.declarer === 'N'
                              ? t('bid.youPlayBoth')
                              : t('bid.partnerDummy'),
                      ].map((line) => (
                        <View key={line} style={{ backgroundColor: 'rgba(91,140,255,0.16)', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14 }}>
                          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink }}>{line}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={{ marginTop: 18, alignSelf: 'stretch' }}>
                      {onDone ? (
                        <Btn title={you && sideOf(contract.declarer) !== sideOf(you) ? t('bid.defend') : t('bid.playHand')} onPress={() => onDone(setup)} />
                      ) : (
                        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{waiting}</Text>
                      )}
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.5, color: c.inkSoft }}>{t('bid.noContract')}</Text>
                    <Text style={{ fontFamily: font.display, fontSize: 40, color: c.ink, marginTop: 8 }}>{t('bid.passedOut')}</Text>
                    <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>{t('bid.fourPasses')}</Text>
                    <View style={{ marginTop: 18, alignSelf: 'stretch' }}>
                      {onDone ? (
                        <Btn title={t('play.nextHand')} onPress={() => onDone(null)} />
                      ) : (
                        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{waiting}</Text>
                      )}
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
                    <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: '#FFFFFF' }}>{t('bid.yourTurn')}</Text>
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
            {viewer && !cover ? (
              <View style={{ alignItems: 'center', gap: 6 }}>
                {/* count the high-card points for you: a mark on each honour and the sum */}
                <Pressable
                  onPress={() => update((x) => ({ ...x, countPoints: !x.countPoints }))}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: !!p.countPoints }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 14, borderRadius: 999, backgroundColor: p.countPoints ? c.cardBack : 'rgba(255,255,255,0.55)', opacity: pressed ? 0.8 : 1 })}
                >
                  <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: p.countPoints ? '#FFFFFF' : c.ink }}>{'\u2211'}</Text>
                  <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: p.countPoints ? '#FFFFFF' : c.ink }}>{t('bid.count')}</Text>
                </Pressable>
                {p.countPoints ? (
                  <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink, textAlign: 'center' }}>{countLine(fresh.deal[viewer])}</Text>
                ) : p.tips ? (
                  <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{t('bid.points', { n: hcp(fresh.deal[viewer]) })}</Text>
                ) : null}
              </View>
            ) : null}
            {viewer && !cover ? <HandRow key={viewer} counted={!!p.countPoints} cards={fresh.deal[viewer]} maxCard={short ? height * 0.14 : height < 700 ? Math.max(56, height * 0.09) : 104} /> : null}
          </View>
        </View>
      </ScrollView>
      {cover ? <PassCover who={seatName(turn)} bottom={insets.bottom} onReady={() => setHolder(turn)} /> : null}
    </View>
  );
}
