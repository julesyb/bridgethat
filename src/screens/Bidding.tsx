/**
 * The auction, before the play. You sit South; partner and the robots bid in turn, starting with the dealer.
 * When the bidding ends, the contract decides who declares: your side (you play it) or theirs (you defend).
 *
 * The same screen serves live rooms (`auction`, `seat`, `onCall`: the host runs the auction and this device calls only for its own seat).
 */
import { textSuits } from '../ui/glyph';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn } from '../ui/kit';
import { AuctionView, BidBox } from '../ui/bridge';
import { PlayingCard } from '../ui/GameTable';
import { ROW2_DY, ROW2_WIDTHS, STEP2, STEP2_MIN, SUIT_GAP, splitRows } from '../ui/playLayout';
import { dur, FadeIn } from '../ui/motion';
import { Brackets } from '../ui/Brackets';
import { GameControls, REDEAL_GAP, RedealButton, UndoButton } from '../ui/GameControls';
import { useLayout } from '../ui/layout';
import { HomeButton } from '../ui/HomeButton';
import { font, onFill, onFillInk, paper, radius, size, softFill, space, useTheme } from '../ui/theme';
import { Felt } from '../ui/Felt';
import { decorative } from '../ui/a11y';
import { handSpoken, hcp, isRed, partnerOf, sideOf, suitCards, type Card, type Seat } from '../engine/cards';
import { auctionOver, contractOf, meaningOf, robotCall, seatAt, toCall, type Auction, type Call } from '../engine/auction';
import { hintFor } from '../engine/review';
import type { BiddingSystem } from '../engine/bidding';
import { dealerOf, setupFromAuction, vulOf, type FreshDeal, type PlaySetup } from '../engine/setup';
import { useProgress } from '../progress';
import { cue } from '../ui/feedback';
import { callText, rankText, seatName, strainText, t } from '../i18n';


/** High-card points per card: ace 4, king 3, queen 2, jack 1. */
const HCP_OF: Record<number, number> = { 14: 4, 13: 3, 12: 2, 11: 1 };

/** Your thirteen cards in one row, or on a narrow phone with room below two rows of bigger cards, sized to the screen. */
function HandRow({ cards, maxCard = 104, counted = false, twoRows = false }: { cards: Card[]; maxCard?: number; counted?: boolean; /** room below for a second row: a narrow phone lays a full hand in two rows of bigger cards */ twoRows?: boolean }) {
  const [w, setW] = useState(360);
  const list = (['S', 'H', 'C', 'D'] as const).flatMap((s) => suitCards(cards, s));
  const breaksIn = (r: Card[]) => r.filter((cd, i) => i > 0 && cd.suit !== r[i - 1].suit).length;
  // sized so each card shows at least a third of its width: room for its rank and its suit, on iOS too
  const one = Math.min(maxCard, w / 5.8);
  // two rows of seven at most, each card showing a little over two fifths of its width, as on the table
  const two = twoRows ? Math.min(maxCard, w / ROW2_WIDTHS) : 0;
  const cw = Math.max(one, two);
  const gap = cw * SUIT_GAP;
  const widthAt = (r: Card[], step: number) => cw + step * Math.max(0, r.length - 1) + breaksIn(r) * gap;
  const lines = two > one && widthAt(list, cw * STEP2) > w ? splitRows(list, (r) => widthAt(r, cw * STEP2_MIN) <= w) : [list];
  const ch = cw * 1.4;
  const rowDy = ch * ROW2_DY;
  // every row takes the same step, the tightest any row needs, and starts at the same left edge, so the two rows
  // line up as one block
  const step = Math.max(
    cw * (lines.length > 1 ? STEP2_MIN : 0.3),
    Math.min(cw * 0.75, ...lines.filter((r) => r.length > 1).map((r) => (w - cw - breaksIn(r) * gap) / (r.length - 1))),
  );
  const rowXs = lines.map((r) => {
    const xs: number[] = [];
    r.forEach((cd, i) => xs.push(i === 0 ? 0 : xs[i - 1] + step + (cd.suit !== r[i - 1].suit ? gap : 0)));
    return xs;
  });
  const start = (w - Math.max(...rowXs.map((xs) => cw + (xs[xs.length - 1] ?? 0)))) / 2;
  const placed = lines.flatMap((r, li) => {
    const xs = rowXs[li];
    const n = r.length;
    // how much of each card shows: the strip up to the next card across, and above the row below
    return r.map((cd, i) => ({ cd, x: start + xs[i], y: li * rowDy, shown: i < n - 1 ? xs[i + 1] - xs[i] : cw, under: li < lines.length - 1 }));
  });
  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={handSpoken(cards)} style={{ height: ch + (lines.length - 1) * rowDy, width: '100%' }}>
      {placed.map(({ cd, x, y, shown, under }, i) => {
        const badge = Math.max(14, Math.min(22, Math.min(shown, cw) - 4));
        return (
          <View key={`${cd.suit}${cd.rank}`} {...decorative} style={{ position: 'absolute', left: x, top: y, zIndex: i }}>
            <PlayingCard card={cd} w={cw} h={ch} />
            {counted && HCP_OF[cd.rank] ? (
              // the card's points, in the strip of the card that stays visible
              // sized to that strip, so on a narrow phone the badges don't run into each other; on an upper row it
              // sits just above the row below
              <View style={{ position: 'absolute', left: Math.max(2, Math.min(shown, cw) / 2 - badge / 2), ...(under ? { top: rowDy - badge - 4 } : { bottom: 6 }), width: badge, height: badge, borderRadius: badge / 2, backgroundColor: '#0F1B47', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.semibold, fontSize: Math.round(badge * 0.6), color: '#FFFFFF' }}>{HCP_OF[cd.rank]}</Text>
              </View>
            ) : null}
          </View>
        );
      })}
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
  auction,
  seat = 'S',
  onCall,
  waiting,
  notice,
  prompt,
  exitLabel,
  initial,
  onChange,
  who,
  onRedeal,
  allowUndo,
  system,
  friends,
}: {
  fresh: FreshDeal;
  onExit: () => void;
  /** left out in a live room, where the host moves the table on */
  onDone?: (s: PlaySetup | null) => void;
  /** live room: the auction as the host has it */
  auction?: Auction;
  /** live room: the seat this device calls for */
  seat?: Seat;
  onCall?: (call: Call) => void;
  /** shown under the result while waiting for the host */
  waiting?: string;
  /** a line at the top, such as the connection state */
  notice?: string;
  /** live room: something to answer above the auction (a friend who has kept the table waiting) */
  prompt?: React.ReactNode;
  exitLabel?: string;
  /** an auction picked up part way (a saved hand) */
  initial?: Auction;
  /** told of each call, so the hand can be kept */
  onChange?: (a: Auction) => void;
  /** live room: who sits in each seat (a friend's name, or Computer) */
  who?: Partial<Record<Seat, string>>;
  /** against the computer, with Allow redeal on: throw this hand in for a new one */
  onRedeal?: () => void;
  /** against the computer, with Allow undo on: a button takes back your last call (and the robots' calls after it) */
  allowUndo?: boolean;
  /** live room: the table's bidding system (the host's), so hints, meanings and the computer players all follow one system */
  system?: BiddingSystem;
  /** live room: seats held by friends, whose calls are read by the system but may mean something else */
  friends?: Seat[];
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { short, big, huge, height, width } = useLayout();
  // auction left, bid box and hand right: a phone held sideways, or a wide window that isn't tall
  const side = short || (width >= 900 && width > height && height < 900);
  // a single column in a window that isn't tall: smaller auction rows, bid box and cards, so the hand stays on screen
  const compact = !side && height < 860;
  // a small phone held upright: every gap and card is drawn a step tighter so nothing falls below the fold
  const petite = !side && height < 700;
  // a wide screen with height to spare: the auction and the calls side by side, tops level, and your hand across the full width under them
  const split = side && !short;
  // the wide layout with height to spare; under this the auction and the calls give up room so your hand keeps the full width
  const roomy = split && height >= 760;
  // Redeal and Undo show their words only where the gap between Home and the hint and sound buttons has room for them,
  // measured, so a longer word in another language or a narrow phone falls back to the icons instead of touching its neighbours
  const [gap, setGap] = useState(0);
  const wordRoom = (word: string) => 54 + word.length * 10;
  const { p, update } = useProgress();
  const [own, setA] = useState<Auction>(() => initial ?? { dealer: dealerOf(fresh), calls: [] });
  useEffect(() => {
    if (!auction) onChange?.(own);
  }, [own]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = !!auction;
  // whenever the bidding opens, hints are off: at a table with friends, and on coming back to a hand. Count points stays as you left it
  useEffect(() => {
    update((x) => (x.tips ? { ...x, tips: false } : x));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const a = auction ?? own;
  const sys: BiddingSystem = system ?? p.system ?? 'standard';
  const humans: Seat[] = live ? (onCall ? [seat] : []) : ['S'];
  const [explain, setExplain] = useState(false);
  // tap a call in the auction to read what it shows (by the system: the computer's calls always follow it, a friend's may not)
  const [picked, setPicked] = useState<number | null>(null);
  const over = auctionOver(a);
  const turn = toCall(a);
  const viewer: Seat | null = live ? (onCall ? seat : null) : 'S';
  const myTurn = !over && humans.includes(turn);
  const you: Seat | null = viewer;

  // one soft riffle as the cards are picked up: each new hand opens here
  useEffect(() => {
    cue('deal', p);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // robots call one at a time, so you can follow the auction (a live room's host runs its robots)
  useEffect(() => {
    if (live || over || humans.includes(turn)) return;
    const timer = setTimeout(() => setA((x) => ({ ...x, calls: [...x.calls, robotCall(fresh.deal[toCall(x)], x, sys)] })), 750);
    return () => clearTimeout(timer);
  }, [a, over, turn, fresh]); // eslint-disable-line react-hooks/exhaustive-deps

  // hints are the player's choice, from the bulb button: off unless they turn it on
  const hint = useMemo(() => (myTurn && p.tips && viewer ? hintFor(fresh.deal[viewer], a, sys) : null), [myTurn, p.tips, fresh, a, viewer, sys]);
  const showHint = !!hint;
  // a tap in the bid box only chooses a call; the Bid button beside Pass places it
  const [chosen, setChosen] = useState<string | null>(null);
  const call = (x: string) => {
    if (!myTurn) return;
    setChosen(null);
    cue('card', p);
    // a hint is for one turn: the bulb goes off once you've called, and you tap it again when you want another
    if (p.tips) update((x) => ({ ...x, tips: false }));
    if (onCall) onCall(x);
    else setA((cur) => ({ ...cur, calls: [...cur.calls, x] }));
  };

  // undo: back to just before your last call, which also takes back whatever the robots called after it
  const undoOn = !!allowUndo && !live;
  const myLast = undoOn ? a.calls.reduce((last, _, i) => (seatAt(a, i) === 'S' ? i : last), -1) : -1;
  const undo = () => {
    if (myLast < 0) return;
    setPicked(null);
    setA((cur) => ({ ...cur, calls: cur.calls.slice(0, myLast) }));
  };

  const v = vulOf(fresh);
  const contract = over ? contractOf(a) : null;
  const setup = over ? setupFromAuction(fresh, a) : null;

  // a small phone held sideways: the bid box drops to its regular size and the turn pill goes (the brackets show it)
  const tight = short && height < 400;
  // count the high-card points for you: the switch, then the sum (or just the total with hints on)
  const countBlock = viewer ? (
              // the sum sits beside the button where there is room, so it costs no height
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 12, rowGap: 6 }}>
                {/* count the high-card points for you: a mark on each honour and the sum */}
                <Pressable
                  onPress={() => update((x) => ({ ...x, countPoints: !x.countPoints }))}
                  accessibilityRole="switch"
                  aria-checked={!!p.countPoints}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 14, borderRadius: 999, backgroundColor: p.countPoints ? onFill(c) : softFill(c), opacity: pressed ? 0.8 : 1 })}
                >
                  <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: p.countPoints ? onFillInk(c) : c.ink }}>{'\u2211'}</Text>
                  <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: p.countPoints ? onFillInk(c) : c.ink }}>{t('bid.count')}</Text>
                </Pressable>
                {p.countPoints ? (
                  <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink, textAlign: 'center' }}>{countLine(fresh.deal[viewer])}</Text>
                ) : p.tips ? (
                  <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{t(hcp(fresh.deal[viewer]) === 1 ? 'bid.pointOne' : 'bid.points', { n: hcp(fresh.deal[viewer]) })}</Text>
                ) : null}
              </View>
  ) : null;

  const tapHint = !over && a.calls.some((x) => x !== 'P');
  // your hand lies on the felt, as at the table
  const handBlock = viewer ? (
    <Felt style={{ flexGrow: 0, flexShrink: 0, flexBasis: 'auto', paddingVertical: petite ? 6 : short || (split && !roomy) ? 10 : 16, paddingHorizontal: 12, borderRadius: 20 }}>
      <HandRow key={viewer} counted={!!p.countPoints} twoRows={!side && !petite && height >= 740} cards={fresh.deal[viewer]} maxCard={short ? height * 0.13 : side ? Math.min(110, height * 0.15) : compact ? Math.max(56, height * 0.095) : 104} />
    </Felt>
  ) : null;

  const small = tight || compact;
  const hintPass = showHint && hint!.call === 'P';
  // a pulsing green light and the words in headline type; while the others bid, the same line names who is up
  const turnWords = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <TurnLight color={c.brand} />
      <Text style={{ fontFamily: font.display, fontSize: small ? size.body + 3 : size.title, color: c.ink }}>{t('bid.yourTurn')}</Text>
    </View>
  );
  const waitWords = !myTurn && !over ? <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkFaint }}>{t('bid.theirTurn', { seat: who?.[turn] ?? seatName(turn) })}</Text> : null;
  const turnLine = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: small ? 40 : 48, marginBottom: small ? 4 : 8 }}>
      <View style={{ flex: 1, minWidth: '30%' }}>
        {myTurn ? (
          <FadeIn key={a.calls.length} rise={4}>
            {turnWords}
          </FadeIn>
        ) : (
          waitWords
        )}
      </View>
      {humans.length ? (
        // with large text the two buttons take their own full-width line, so "Annoncer" never breaks or cuts off
        <View style={{ width: p.textScale >= 1.3 ? '100%' : '58%', flexDirection: 'row', gap: 8 }}>
          <Pressable
            testID="call-P"
            onPress={() => call('P')}
            disabled={!myTurn}
            accessibilityRole="button"
            accessibilityLabel={t('call.pass')}
            aria-disabled={!myTurn}
            style={({ pressed }) => ({ flex: 1, minHeight: 44, justifyContent: 'center', paddingVertical: small ? 9 : 12, borderRadius: 12, alignItems: 'center', backgroundColor: c.surface, borderWidth: hintPass ? 2.5 : 1, borderColor: hintPass ? c.accent : c.line, opacity: !myTurn ? 0.6 : pressed ? 0.8 : 1 })}
          >
            <Text style={{ fontFamily: font.semibold, fontSize: small ? size.body - 1 : size.body + 1, color: c.ink }}>{t('call.pass')}</Text>
          </Pressable>
          {/* the call chosen in the box below is placed here, so a stray tap never bids */}
          <Pressable
            testID="call-go"
            onPress={() => chosen && call(chosen)}
            disabled={!myTurn || !chosen}
            accessibilityRole="button"
            aria-disabled={!myTurn || !chosen}
            // off: an outline with readable text rather than a faded green, which all but vanished in dark mode
            style={({ pressed }) => ({ flex: 1.2, minHeight: 44, justifyContent: 'center', paddingVertical: small ? 9 : 12, paddingHorizontal: 6, borderRadius: 12, alignItems: 'center', backgroundColor: !myTurn || !chosen ? 'transparent' : c.primary, borderWidth: 1, borderColor: !myTurn || !chosen ? c.lineControl : c.primary, opacity: pressed ? 0.8 : 1 })}
          >
            <Text numberOfLines={2} style={{ textAlign: 'center', fontFamily: font.semibold, fontSize: small ? size.body - 1 : size.body + 1, color: !myTurn || !chosen ? c.inkSoft : c.onPrimary }}>
              {chosen === 'X' ? t('call.double') : chosen === 'XX' ? t('call.redouble') : chosen ? t('bid.placeCall', { call: textSuits(callText(chosen)) }) : t('bid.place')}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  // what a call means (the one you have chosen, or one you tapped in the auction) and the hint: under the auction, or under the bid box on the wide screen
  const meaningBlock =
    chosen && myTurn ? (
              // the call you have chosen but not yet placed: what it would tell the table
              <FadeIn key={`c${chosen}`} style={{ backgroundColor: c.surface, borderRadius: radius.card, paddingVertical: petite ? 8 : 14, paddingHorizontal: 14 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{t('bid.meansYou', { call: textSuits(callText(chosen)) })}</Text>
                <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, lineHeight: size.small * 1.4 }}>{meaningOf({ ...a, calls: [...a.calls, chosen] }, a.calls.length, sys)}</Text>
              </FadeIn>
            ) : picked !== null && picked < a.calls.length ? (
              <FadeIn key={`m${picked}`} style={{ backgroundColor: c.surface, borderRadius: radius.card, paddingVertical: petite ? 8 : 14, paddingHorizontal: 14 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>
                  {seatAt(a, picked) === viewer ? t('bid.meansYou', { call: textSuits(callText(a.calls[picked])) }) : t('bid.means', { seat: seatName(seatAt(a, picked)), call: textSuits(callText(a.calls[picked])) })}
                </Text>
                <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, lineHeight: size.small * 1.4 }}>{meaningOf(a, picked, sys)}</Text>
                {friends?.includes(seatAt(a, picked)) ? <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft, marginTop: 4, fontStyle: 'italic' }}>{t('bid.friendMeaning')}</Text> : null}
              </FadeIn>
            ) : null;
  const hintBlock = showHint ? (
              <FadeIn key={a.calls.length} style={{ backgroundColor: c.surface, borderRadius: radius.card, paddingVertical: petite ? 8 : 14, paddingHorizontal: 14 }}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink }}>{t('bid.recommended', { call: textSuits(callText(hint!.call)) })}</Text>
                <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4, lineHeight: size.small * 1.4 }}>{t('bid.why', { why: hint!.why })}</Text>
              </FadeIn>
            ) : null;
  // with hints on you can still tap a call to see what it means: the meaning and the hint share one card, the meaning first
  const both = !!meaningBlock && !!hintBlock;
  const noteBlock = both ? (
    <View style={{ borderRadius: radius.card, overflow: 'hidden', backgroundColor: c.surface }}>
      {meaningBlock}
      <View style={{ height: 1, backgroundColor: c.line, marginHorizontal: 14 }} />
      {hintBlock}
    </View>
  ) : (meaningBlock ?? hintBlock);
  // side by side on a short screen there is no room under the auction: while the pad's lower lines are still empty, the note sits on them
  const usedRows = Math.ceil((['W', 'N', 'E', 'S'].indexOf(a.dealer) + a.calls.length + 1) / 4);
  // no room to grow: two columns on a short screen, or the wide layout on a window that is not tall
  const fixedTop = side && !roomy;
  // the result card after the auction is drawn smaller wherever height is scarce
  const snug = fixedTop || petite;
  const noted = fixedTop && !!noteBlock;
  // how many lines of the pad fit above a full-width hand
  const cardRoom = Math.min(110, height * 0.15) + 32 + 78;
  const fullLines = !side
    ? height < 700 ? 3 : 4 // a phone held upright: a long auction keeps its latest rounds in view, the earlier ones scroll inside the pad
    : !split
      ? 4
      : roomy
        ? Math.max(3, Math.floor((height - 56 - cardRoom - 156) / 52))
        : Math.max(2, Math.min(4, Math.floor((height - 56 - cardRoom - 100) / 46)));
  const pinned = noted && !both && usedRows <= fullLines - 2;
  // a longer auction has no empty lines to sit on: the pad shows its latest two rounds and the note takes the room that frees
  const padLines = noted && !pinned ? 2 : petite && (over || !!noteBlock) ? (over ? 2 : 1) : !side && !!noteBlock ? Math.max(2, fullLines - (both ? 2 : 1)) : fullLines;
  const words = gap >= 28 + (onRedeal ? wordRoom(t('bid.redeal')) : 0) + (undoOn ? wordRoom(t('play.undo')) : 0) + (onRedeal && undoOn ? REDEAL_GAP : 0);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top + 4, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center' }}>
        <View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {/* on a phone Home is its arrow alone, so Redeal and Undo have room between it and the hint and sound buttons */}
            <HomeButton onPress={onExit} label={exitLabel} compact={width < 460} />
            {/* a phone has no hover: tap for what Dealer and the red lines mean */}
            <Pressable onPress={() => setExplain((x) => !x)} accessibilityRole="button" accessibilityLabel={explain ? t('bid.hideExplain') : t('bid.marks')} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: radius.chip, backgroundColor: explain ? onFill(c) : softFill(c), alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: explain ? onFillInk(c) : c.ink }}>i</Text>
            </Pressable>
          </View>
        </View>
        <View onLayout={(e) => setGap(e.nativeEvent.layout.width)} style={{ flex: 1, minWidth: 0, alignItems: 'center', paddingHorizontal: 6 }}>
          {/* a narrow phone closes the gap between the two icons rather than push one into the hint button */}
          <View style={{ flexDirection: 'row', gap: onRedeal && undoOn && !words && gap && gap < 12 + 2 * 44 + REDEAL_GAP ? 6 : REDEAL_GAP, maxWidth: '100%' }}>
            {onRedeal ? <RedealButton onPress={onRedeal} label={words} /> : null}
            {undoOn ? <UndoButton onPress={undo} disabled={myLast < 0} label={words} /> : null}
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <GameControls />
        </View>
      </View>

      {/* the auction is the moment: everything sits together in one focused block in the middle.
          A phone held sideways splits it into two columns (auction left, bid box and hand right) so nothing falls below the fold. */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-start', paddingHorizontal: space.page, paddingTop: side ? 2 : petite ? 4 : 8, paddingBottom: (side ? 4 : petite ? 6 : 16) + insets.bottom }}>
        <View style={{ width: '100%', maxWidth: side ? 1100 : huge ? 760 : big ? 640 : 480, alignSelf: 'center', gap: petite ? 6 : side ? 8 : 16 }}>
        <View style={{ gap: side ? 14 : petite ? 6 : 12, flexDirection: side ? 'row' : 'column', alignItems: split ? 'stretch' : side ? 'center' : 'stretch' }}>
          <View style={{ gap: petite ? 6 : 12, flex: side ? 1 : undefined }}>
            {notice ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{notice}</Text> : null}
            {prompt}
            <View>
              <AuctionView maxLines={padLines} written={side ? Math.min(4, padLines) : 2} large fill={split} dense={tight || compact || (split && !roomy)} who={who} board={fresh.board} vul={v} explain={explain} you={live ? you : viewer} onPick={(i) => setPicked((x) => (x === i ? null : i))} picked={picked} a={{ dealer: a.dealer, calls: myTurn ? [...a.calls, '?'] : a.calls }} />
              {/* the note sits on the pad's empty lower lines: a strip of the pad's own paper hides the ruled lines around it,
                  so the card has the same clear gap on every side, and a soft shadow lifts it off the paper */}
              {pinned ? (
                <View style={{ position: 'absolute', left: 1, right: 1, bottom: 9, padding: 8, backgroundColor: c.dark ? paper.dark : paper.light, borderBottomLeftRadius: radius.card - 1, borderBottomRightRadius: radius.card - 1 }}>
                  <View style={{ borderRadius: radius.card, borderWidth: 1, borderColor: c.line, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>{noteBlock}</View>
                </View>
              ) : null}
            </View>
            {roomy ? null : meaningBlock && !pinned ? (
              noteBlock
            ) : tapHint && !split ? (
              <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft, textAlign: 'center', marginTop: split ? 2 : -6 }}>{t('bid.tapCall')}</Text>
            ) : null}
            {roomy || pinned || meaningBlock ? null : hintBlock}
            {side && !split ? countBlock : null}
          </View>
          <View style={{ gap: petite ? 6 : short ? 8 : 12, flex: split ? 1 : side ? 1.2 : undefined }}>
            {over ? (
              // the auction is over: the result takes the bid box's place, so nothing sits behind a sheet
              <FadeIn style={{ backgroundColor: c.surface, borderRadius: radius.xl, paddingTop: snug ? 12 : 22, paddingBottom: snug ? 12 : 20, paddingHorizontal: 20, alignItems: 'center' }}>
                {contract && setup ? (
                  <>
                    <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.5, color: c.inkSoft }}>{t('bid.contract')}</Text>
                    <View style={{ marginTop: snug ? 4 : 10 }}>
                      <Brackets color={c.ink} arm={snug ? 12 : 18} weight={3} pad={snug ? 5 : 10}>
                        <Text style={{ fontFamily: font.display, fontSize: snug ? 34 : 52, lineHeight: snug ? 38 : 58, color: c.ink, textAlign: 'center' }}>
                          {contract.level}
                          <Text style={{ color: contract.strain !== 'NT' && isRed(contract.strain) ? c.heart : c.ink }}>{textSuits(strainText(contract.strain))}</Text>
                          {contract.doubled === 2 ? 'XX' : contract.doubled === 1 ? 'X' : ''}
                        </Text>
                      </Brackets>
                    </View>
                    <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft, marginTop: snug ? 4 : 10 }}>
                      {contract.declarer === you ? t('bid.byYou') : t('bid.by', { seat: seatName(contract.declarer) })}
                      {contract.doubled === 2 ? t('bid.redoubled') : contract.doubled === 1 ? t('bid.doubled') : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: snug ? 8 : 14 }}>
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
                    <View style={{ marginTop: snug ? 10 : 18, alignSelf: 'stretch' }}>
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
                    <View style={{ marginTop: snug ? 10 : 18, alignSelf: 'stretch' }}>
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
              // on the wide screen the calls sit on their own card, a pair with the auction's
              <View style={split ? { backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14, marginVertical: 8 } : undefined}>
              {turnLine}
              <Brackets color={myTurn ? c.primary : 'transparent'} arm={24} weight={3} pad={short ? 8 : 12} style={{ marginHorizontal: short ? -8 : -12 }}>
                <View pointerEvents={myTurn ? 'auto' : 'none'} style={{ opacity: myTurn ? 1 : 0.6 }}>
                  <BidBox noPass large={!tight && !compact && !(split && !roomy)} key={`box-${a.calls.length}`} auction={{ dealer: a.dealer, calls: a.calls }} chosen={chosen} onBid={(x) => { setPicked(null); setChosen((cur) => (cur === x ? null : x)); }} glow={showHint ? hint!.call : undefined} />
                </View>
              </Brackets>
              </View>
            )}
            {roomy ? noteBlock : null}
            {split ? null : handBlock}
            {/* your hand first, so on a small phone it never falls below the fold; the point count follows */}
            {side ? null : countBlock}
          </View>
        </View>
        {/* on the wide screen the tip sits under the auction card, so the two cards can be the same height */}
        {split && tapHint && !chosen && !(picked !== null && picked < a.calls.length) ? (
          <View style={{ flexDirection: 'row', gap: 24, marginTop: -16 }}>
            <Text style={{ flex: 1, fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft, textAlign: 'center' }}>{t('bid.tapCall')}</Text>
            <View style={{ flex: 1 }} />
          </View>
        ) : null}
        {split ? handBlock : null}
        {split ? countBlock : null}
        </View>
      </ScrollView>
    </View>
  );
}

/** A small green light that breathes while it is your turn (steady when the device asks for less motion). */
function TurnLight({ color }: { color: string }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!dur(1)) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 0.3, duration: 700, useNativeDriver: true }),
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color, opacity: v }} />;
}
