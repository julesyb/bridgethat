/**
 * Play the computer (and pass-and-play with friends on one device).
 * You are declarer in the South seat and also play dummy (North). Robots defend unless friends take East or West.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { shareOrCopy } from '../ui/share';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Rich } from '../ui/kit';
import { font, radius, size, space, useTheme } from '../ui/theme';
import { GameTable } from '../ui/GameTable';
import { TableButton, TableHeader } from '../ui/TableHeader';
import { ROBOT_AVATAR } from '../ui/Avatar';
import { IconClose } from '../ui/icons';
import { SEAT_NAME, partnerOf, losersBySuit, sideOf, isRed, SUITS, SUIT_SYMBOL, sureWinners, tricksNeeded, type Card as C, type Seat, sameCard } from '../engine/cards';
import { newPlay, playCard, legalCards, isOver, type PlayState } from '../engine/play';
import { robotCard, type Level } from '../engine/robots';
import { duplicateScore, contractLabel } from '../engine/scoring';
import { liveCount, tipFor, canClaimAll, playOutClaim, type Decision, type LiveCount } from '../engine/coach';
import { challengeUrl } from '../engine/challenge';
import { freshDeal, randomSetup, rotate, vulnerability, type FreshDeal, type PlaySetup } from '../engine/setup';
import { Bidding } from './Bidding';
import { addXp, recordResult, today, useProgress, type HandResult } from '../progress';
import { cue } from '../ui/feedback';
import { Debrief, type Review } from './Debrief';
import { FadeIn, SlideUp } from '../ui/motion';

/** Which person controls a seat. Declarer runs South and dummy. */
const personOf = (s: Seat) => (sideOf(s) === 'NS' ? 'S' : s);

/** Holds the deal; each new or replayed deal remounts a fresh Game, so no state needs resetting by hand. */
/**
 * `coached`: a practice hand from Learn, with tips, a plan before trick one, and a debrief.
 * Without it, Play with computer is plain bridge: just you, partner and the robots.
 */
/** `level`: fixed robot strength (practice hands); left out, Play with computer uses the strength chosen in Settings. */
export function PlayHand({ onExit, initial, people = [], level, coached = false }: { onExit: () => void; initial?: PlaySetup; people?: Seat[]; level?: Level; coached?: boolean }) {
  // a fixed deal (today's hand, a friend's challenge) or pass and play skips the bidding; everything else is bid first
  const bidFirst = !initial && people.length === 0;
  const [game, setGame] = useState<{ id: number; setup: PlaySetup | null; fresh: FreshDeal | null; replay?: boolean }>(() => ({
    id: 0,
    setup: initial ?? (bidFirst ? null : randomSetup()),
    fresh: bidFirst ? freshDeal() : null,
  }));
  const next = () =>
    setGame((g) => ({ id: g.id + 1, setup: bidFirst ? null : randomSetup(), fresh: bidFirst ? freshDeal(((g.fresh?.board ?? 0) % 16) + 1) : null }));
  /** running total for this sitting, in points for your side */
  /** the score pad for this sitting: points go in the We or They column, like a bridge score sheet */
  const [session, setSession] = useState<Session>({ we: 0, they: 0, hands: 0 });
  const scored = (n: number) => setSession((x) => ({ we: x.we + Math.max(0, n), they: x.they + Math.max(0, -n), hands: x.hands + 1 }));
  // playing the same deal again is practice: it doesn't go on the score pad or your record a second time
  const restart = (setup?: PlaySetup) => (setup ? setGame((g) => ({ ...g, id: g.id + 1, setup, replay: true })) : next());
  if (!game.setup)
    return (
      <FadeIn key={game.id} style={{ flex: 1 }}>
        <Bidding fresh={game.fresh!} coached={coached} onExit={onExit} onDone={(s) => (s ? setGame((g) => ({ ...g, setup: s })) : next())} />
      </FadeIn>
    );
  return (
    <FadeIn key={`play-${game.id}`} style={{ flex: 1 }}>
      <Game setup={game.setup} people={people} level={level} coached={coached} session={session} onScored={game.replay ? () => {} : scored} replay={!!game.replay} onExit={onExit} onRestart={restart} />
    </FadeIn>
  );
}

const ORDER: Seat[] = ['N', 'E', 'S', 'W'];
/** Turn the table so `viewer` sits at the bottom (pass and play hands the device round). */
export const toScreen = (seat: Seat, viewer: Seat): Seat => ORDER[(ORDER.indexOf(seat) - ORDER.indexOf(viewer) + 2 + 4) % 4];
export const fromScreen = (seat: Seat, viewer: Seat): Seat => ORDER[(ORDER.indexOf(seat) + ORDER.indexOf(viewer) - 2 + 4) % 4];

function Game({ setup, people, level: fixedLevel, coached, session, onScored, replay, onExit, onRestart }: { setup: PlaySetup; people: Seat[]; level?: Level; coached: boolean; session: Session; onScored: (n: number) => void; replay: boolean; onExit: () => void; onRestart: (s?: PlaySetup) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { p, update } = useProgress();
  const level: Level = fixedLevel ?? p.robots;
  const declarer: Seat = setup.declarer ?? 'S';
  /** the opponents won the auction: you and partner defend */
  const defending = sideOf(declarer) === 'EW';
  const dummy = partnerOf(declarer);
  const [st, setSt] = useState<PlayState>(() => newPlay(setup.deal, setup.strain, declarer));
  const [phase, setPhase] = useState<'play' | 'done' | 'debrief'>('play');
  const [planSeen, setPlanSeen] = useState(false);
  const [pause, setPause] = useState(false);
  /** the tip bubble: 'auto' follows the Tips setting; a number hides it until that many cards have been played */
  const [tipOpenAt, setTipOpenAt] = useState<number | null>(null);
  const [tipClosedAt, setTipClosedAt] = useState<number | null>(null);
  const [cover, setCover] = useState<Seat | null>(null);
  const lastPerson = useRef<string>('S');
  const decisions = useRef<Decision[]>([]);
  const reviews = useRef<Review[]>([]); // the coach's study survives leaving and reopening the debrief
  const shownTricks = useRef(0);
  const humans: Seat[] = defending ? ['S'] : ['S', 'N', ...people];
  const need = tricksNeeded(setup.level);
  const over = isOver(st);
  const dummyDown = st.tricks.length > 0 || st.trick.length > 0;
  const count = useMemo(() => liveCount(st, setup.level), [st, setup.level]);

  // robots play; pass-and-play hands the device over between people
  useEffect(() => {
    if (phase !== 'play' || over) return;
    if (st.trick.length === 0 && st.tricks.length > shownTricks.current) {
      // pause once on each finished trick so everyone can see who won it
      shownTricks.current = st.tricks.length;
      setPause(true);
      return;
    }
    if (pause || cover) return;
    if (humans.includes(st.turn)) {
      if (people.length && personOf(st.turn) !== lastPerson.current) setCover(st.turn);
      return;
    }
    const t = setTimeout(() => setSt((s) => playCard(s, robotCard(s, level))), 650);
    return () => clearTimeout(t);
  }, [st, pause, phase, cover]); // eslint-disable-line react-hooks/exhaustive-deps

  // end each trick pause after a beat (its own effect, so the play loop re-running can't cancel it)
  useEffect(() => {
    if (!pause) return;
    const t = setTimeout(() => setPause(false), 1200);
    return () => clearTimeout(t);
  }, [pause]);

  useEffect(() => {
    if (!over) return;
    const made = st.declarerTricks >= need;
    cue(made !== defending ? 'complete' : 'wrong', p);
    // against a friend's challenge you win by taking more tricks than they did; otherwise your side wins by making or beating the contract
    const ch = setup.challenge;
    const result: HandResult = ch ? (st.declarerTricks > ch.tricks ? 'won' : st.declarerTricks === ch.tricks ? 'tied' : 'lost') : made !== defending ? 'won' : 'lost';
    update((x) =>
      addXp(
        {
          ...x,
          record: replay ? x.record : recordResult(x, result).record,
          hands: { played: x.hands.played + 1, made: x.hands.made + (made && !defending ? 1 : 0) },
          dailyHands: setup.daily ? { ...x.dailyHands, [setup.daily]: st.declarerTricks } : x.dailyHands,
          // keep the hand so it can be studied later (last 30 hands, on this device only)
          handLog: people.length || replay
            ? x.handLog ?? []
            : [...(x.handLog ?? []), { date: today(), setup: { ...setup, challenge: undefined }, cards: st.tricks.flatMap((t) => t.cards.map((pc) => pc.card)), score: ourScore(setup, st.declarerTricks) }].slice(-30),
        },
        made !== defending ? 20 : 8,
      ),
    );
    onScored(ourScore(setup, st.declarerTricks));
    setPhase('done');
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const planning = coached && !defending && dummyDown && st.tricks.length === 0 && !planSeen;
  const myTurn = phase === 'play' && !pause && !cover && !planning && humans.includes(st.turn) && !over;
  const legal = useMemo(() => (myTurn ? legalCards(st.hands[st.turn], st.trick) : []), [myTurn, st]);
  const isLegal = (cd: C) => legal.some((l) => sameCard(l, cd));
  const play = (seat: Seat, card: C) => {
    if (!myTurn || seat !== st.turn || !isLegal(card)) return;
    cue('card', p);
    if (!defending && sideOf(seat) === 'NS') decisions.current.push({ before: st, card });
    lastPerson.current = personOf(seat);
    setSt((s) => playCard(s, card));
  };

  const declarerTurn = !defending && sideOf(st.turn) === 'NS';
  const played = st.tricks.length * 4 + st.trick.length;
  const tip = useMemo(() => (coached && myTurn && declarerTurn ? tipFor(st) : null), [coached, myTurn, declarerTurn, st]);
  // tips show on their own when Tips is on; either way the Tip button opens this turn's tip, and X closes it
  const tipShown = !!tip && tipClosedAt !== played && (p.tips || tipOpenAt === played);
  // a finished trick stays on the table through its pause (and the render before the pause starts, so it never blinks)
  const holding = st.trick.length === 0 && st.tricks.length > 0 && (pause || st.tricks.length > shownTricks.current);
  const showTrick = st.trick.length ? st.trick : holding ? st.tricks[st.tricks.length - 1].cards : [];
  const lastWinner = holding ? st.tricks[st.tricks.length - 1].winner : null;
  // whose eyes are on the screen: declarer, or a friend defending in pass and play
  // during a trick pause the screen stays with whoever played the last card, so the next person's hand is never shown early
  const viewerFor = (seat: Seat): Seat => (people.length && !(!defending && sideOf(seat) === 'NS') && humans.includes(seat) ? seat : 'S');
  const handoff = !!people.length && humans.includes(st.turn) && personOf(st.turn) !== lastPerson.current;
  const viewer: Seat = holding ? viewerFor(st.tricks[st.tricks.length - 1].cards[3].seat) : cover || handoff ? (lastPerson.current as Seat) : viewerFor(st.turn);
  const showCounts = coached && !defending && !cover && viewer === 'S';
  const claimable = useMemo(() => myTurn && declarerTurn && canClaimAll(st), [myTurn, declarerTurn, st]);

  if (phase === 'debrief') return <FadeIn style={{ flex: 1 }}><Debrief setup={setup} final={st} decisions={decisions.current} reviews={reviews.current} onBack={() => setPhase('done')} /></FadeIn>;

  const nameOf = (seat: Seat): string => SEAT_NAME[seat];
  const avatarFor = (seat: Seat) => (seat === 'S' ? p.avatar || ROBOT_AVATAR.S : ROBOT_AVATAR[seat]);
  const screen = <T,>(rec: Record<Seat, T>): Record<Seat, T> => Object.fromEntries(ORDER.map((seat) => [toScreen(seat, viewer), rec[seat]])) as Record<Seat, T>;
  const seats = screen({
    N: { name: nameOf('N'), avatar: avatarFor('N') },
    S: { name: nameOf('S'), avatar: avatarFor('S') },
    E: { name: nameOf('E'), avatar: avatarFor('E') },
    W: { name: nameOf('W'), avatar: avatarFor('W') },
  });
  // your own hand, plus dummy once the opening lead is made; when North declares you play North's cards, so you see them throughout
  const faceUp: Partial<Record<Seat, boolean>> = { S: true, ...(declarer === 'N' ? { [toScreen('N', viewer)]: true } : {}), ...(dummyDown ? { [toScreen(dummy, viewer)]: true } : {}) };

  return (
    <View style={{ flex: 1, backgroundColor: c.table }}>
      {/* top of the table: the contract in brackets, details as chips */}
      <View style={{ backgroundColor: c.table }}>
        <TableHeader
          level={setup.level}
          strain={setup.strain}
          doubled={setup.doubled ?? 0}
          by={nameOf(declarer)}
          onExit={onExit}
          score={p.showScore ? { we: session.we, they: session.they } : undefined}
          chips={[
            ...(setup.board ? [{ text: `Board ${setup.board}` }] : setup.daily ? [{ text: "Today's hand" }] : []),
            { text: `Vulnerable: ${vulLabel(setup)}` },
            ...(setup.challenge ? [{ text: `Challenge from ${setup.challenge.name ?? 'a friend'}` }] : []),
            ...(p.showScore && phase === 'play'
              ? [
                  { text: `NS ${defending ? st.defenderTricks : st.declarerTricks}  \u00b7  EW ${defending ? st.declarerTricks : st.defenderTricks}` },
                ]
              : []),
          ]}
          right={
            tip && !planning ? (
              <TableButton label={tipShown ? 'Hide tip' : 'Show tip'} active={tipShown} onPress={() => (tipShown ? setTipClosedAt(played) : (setTipOpenAt(played), setTipClosedAt(null)))}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: tipShown ? '#FFFFFF' : c.tableInk }}>Tip</Text>
              </TableButton>
            ) : null
          }
        />
        {showCounts ? <CountStrip count={count} /> : null}
      </View>

      <View style={{ flex: 1 }}>
        <GameTable
          trump={setup.strain}
          hands={screen(st.hands)}
          faceUp={faceUp}
          seats={seats}
          trick={showTrick.map((t) => ({ seat: toScreen(t.seat, viewer), card: t.card }))}
          turn={phase === 'play' && !over && !pause ? toScreen(st.turn, viewer) : null}
          winner={lastWinner ? toScreen(lastWinner, viewer) : null}
          active={myTurn ? toScreen(st.turn, viewer) : null}
          bottomInset={insets.bottom}
          aboveHand={
            (tipShown && !planning) || claimable ? (
              <View style={{ width: '100%', alignItems: 'center', gap: 8 }} pointerEvents="box-none">
                {tipShown && !planning ? (
                  <TipBubble
                    text={tip!}
                    onClose={() => setTipClosedAt(played)}
                    onOff={p.tips ? () => { update((x) => ({ ...x, tips: false })); setTipClosedAt(played); } : undefined}
                  />
                ) : null}
                {claimable ? <Btn title="Claim the rest" kind="ghost" small onPress={() => setSt(playOutClaim(st))} style={{ backgroundColor: c.surface }} /> : null}
              </View>
            ) : null
          }
          isLegal={(seat, cd) => myTurn && fromScreen(seat, viewer) === st.turn && isLegal(cd)}
          onCard={(seat, cd) => play(fromScreen(seat, viewer), cd)}
          center={
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.tableInk, opacity: 0.9, textAlign: 'center' }}>
              {''}
            </Text>
          }
        />
      </View>

      {/* sheets over the table */}
      {cover ? (
        <Sheet bottom={insets.bottom}>
          <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, textAlign: 'center' }}>Pass to {personOf(cover) === 'S' ? 'declarer' : SEAT_NAME[cover]}</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, textAlign: 'center', marginVertical: 12 }}>Everyone else, look away. Cards stay hidden until the right player taps.</Text>
          <Btn title={`I'm ${personOf(cover) === 'S' ? 'declarer' : SEAT_NAME[cover]}, show my cards`} onPress={() => { lastPerson.current = personOf(cover); setCover(null); }} />
        </Sheet>
      ) : null}
      {phase === 'play' && planning ? (
        <Sheet bottom={insets.bottom}>
          <PlanCard setup={setup} onStart={() => setPlanSeen(true)} />
        </Sheet>
      ) : null}
      {phase === 'done' ? (
        <ResultScreen
          setup={setup}
          final={st}
          name={p.name}
          session={session}
          onDebrief={coached && !defending ? () => setPhase('debrief') : undefined}
          onReplay={() => onRestart(setup)}
          onNew={() => onRestart()}
          onExit={onExit}
        />
      ) : null}
    </View>
  );
}

/** A small tip that floats above your hand. Close it for this turn, or turn tips off. */
function TipBubble({ text, onClose, onOff }: { text: string; onClose: () => void; onOff?: () => void }) {
  const c = useTheme();
  return (
    <FadeIn rise={6} style={{ width: '100%', alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 520, backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, paddingVertical: 10, paddingLeft: 14, paddingRight: 4, flexDirection: 'row', alignItems: 'flex-start', gap: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
        <View style={{ flex: 1, paddingTop: 2 }}>
          <Rich text={text} style={{ fontSize: size.small, lineHeight: size.small * 1.4 }} />
          {onOff ? (
            <Pressable onPress={onOff} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 2 }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, textDecorationLine: 'underline' }}>Turn tips off</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={onClose} accessibilityLabel="Close tip" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <IconClose color={c.inkSoft} size={18} />
        </Pressable>
      </View>
    </FadeIn>
  );
}

function Sheet({ children, bottom }: { children: ReactNode; bottom: number }) {
  const c = useTheme();
  return (
    <SlideUp style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, borderColor: c.line, padding: 20, paddingBottom: 20 + bottom }}>
      <View style={{ maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>{children}</View>
    </SlideUp>
  );
}

/** One quiet line of the counts a declarer keeps in their head. */
function CountStrip({ count }: { count: LiveCount }) {
  const c = useTheme();
  const toGo = Math.max(0, count.need - count.won);
  const item = (label: string, v: string) => (
    <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.tableInk }}>
      {label} <Text style={{ fontFamily: font.bold }}>{v}</Text>
    </Text>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, paddingBottom: 2 }}>
      {item('Won', String(count.won))}
      {item(toGo ? 'Still need' : 'Made', toGo ? String(toGo) : '\u2713')}
      {item('Lost', String(count.lost))}
      {count.trumpsOut !== null ? item('Trumps out', String(count.trumpsOut)) : null}
      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.tableInk, opacity: 0.85 }}>
        Out: {SUITS.map((x) => `${SUIT_SYMBOL[x]}${count.outBySuit[x]}`).join(' ')}
      </Text>
    </View>
  );
}

function PlanCard({ setup, onStart }: { setup: PlaySetup; onStart: () => void }) {
  const c = useTheme();
  const need = tricksNeeded(setup.level);
  const w = useMemo(() => sureWinners(setup.deal.N, setup.deal.S), [setup]);
  const total = SUITS.reduce((t, s) => t + w[s], 0);
  const l = useMemo(() => losersBySuit(setup.deal.N, setup.deal.S), [setup]);
  const losers = SUITS.reduce((t, s) => t + l[s], 0);
  const canLose = 13 - need;
  return (
    <View>
      <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>Plan before trick one</Text>
      <Rich
        text={
          setup.strain === 'NT'
            ? `${setup.declarer === 'N' ? 'East' : 'West'} has led and dummy is down. Before you play a card, count.\n\nYou need **${need} tricks**. Sure winners (top cards you can cash right now): **${total}** (${SUITS.map((s) => `${SUIT_SYMBOL[s]} ${w[s]}`).join(', ')}). ${total >= need ? 'Enough on top: take them safely and don\u2019t give the lead away needlessly.' : `You need ${need - total} more. Which suit can you set up, and do you have the entries to reach it?`}`
            : `${setup.declarer === 'N' ? 'East' : 'West'} has led and dummy is down. In a suit contract, count **losers**.\n\nYou can afford **${canLose}**. Quick count, top three cards of each suit: **${losers}** (${SUITS.map((s) => `${SUIT_SYMBOL[s]} ${l[s]}`).join(', ')}). ${losers <= canLose ? 'Within budget: draw trumps when it\u2019s safe and take your tricks.' : `That's ${losers - canLose} too many. Look for losers to ruff in dummy, to throw on extra winners, or a finesse.`}`
        }
        style={{ fontSize: size.small, marginTop: 6 }}
      />
      <View style={{ marginTop: 14 }}>
        <Btn title="I have a plan" onPress={onStart} />
        <Btn title="Skip" kind="ghost" small onPress={onStart} style={{ marginTop: 8 }} />
      </View>
    </View>
  );
}

/** The score pad for a sitting: total points for your side (We) and the other side (They). */
interface Session {
  we: number;
  they: number;
  hands: number;
}

/** Who is vulnerable, in full words: None, North-South, East-West or Both. */
function vulLabel(setup: PlaySetup): string {
  if (setup.board) return { None: 'None', NS: 'North-South', EW: 'East-West', Both: 'Both' }[vulnerability(setup.board)];
  return setup.vul ? (sideOf(setup.declarer ?? 'S') === 'NS' ? 'North-South' : 'East-West') : 'None';
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** Points for your side on a finished hand (negative when the other side scores). */
function ourScore(setup: PlaySetup, declarerTricks: number): number {
  const defending = sideOf(setup.declarer ?? 'S') === 'EW';
  return (defending ? -1 : 1) * duplicateScore({ level: setup.level, strain: setup.strain, doubled: setup.doubled ?? 0 }, declarerTricks, setup.vul);
}

/** The end of a hand: a clean full screen with the result, three numbers, and one clear next step. */
function ResultScreen({ setup, final, name, session, onDebrief, onReplay, onNew, onExit }: { setup: PlaySetup; final: PlayState; name: string; session: Session; onDebrief?: () => void; onReplay: () => void; onNew: () => void; onExit: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [note, setNote] = useState('');
  const { p } = useProgress();
  const need = tricksNeeded(setup.level);
  const made = final.declarerTricks >= need;
  const defending = sideOf(setup.declarer ?? 'S') === 'EW';
  const score = ourScore(setup, final.declarerTricks);
  const good = defending ? !made : made;
  const ch = setup.challenge;
  const share = async (reply: boolean) => {
    const url = challengeUrl(
      reply && ch
        ? { ...ch, reply: { tricks: final.declarerTricks, name } }
        : { deal: setup.declarer === 'N' ? rotate(setup.deal) : setup.deal, level: setup.level, strain: setup.strain, tricks: final.declarerTricks, name },
    );
    const msg = reply
      ? `I took ${final.declarerTricks} tricks on your Bridge That deal: ${url}`
      : `I took ${final.declarerTricks} tricks in ${contractLabel({ level: setup.level, strain: setup.strain, doubled: 0 })} on this deal: ${url}`;
    const r = await shareOrCopy(msg);
    if (r === 'copied') setNote('Link copied.');
  };
  const red = setup.strain !== 'NT' && isRed(setup.strain);
  const numbers: [string, string][] = [
    // declarer's tricks, the score from North-South's side, and the running totals, as a score card shows them
    ['Tricks', String(final.declarerTricks)],
    ...(p.showScore ? ([['Score NS', signed(score)], ['Total NS', String(session.we)], ['Total EW', String(session.they)]] as [string, string][]) : []),
  ];
  return (
    <FadeIn style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.bg }}>
      <View style={{ flex: 1, paddingTop: insets.top + 4, paddingBottom: insets.bottom + 16, paddingHorizontal: 20 }}>
        <Pressable onPress={onExit} accessibilityLabel="Close" style={{ padding: 12, marginLeft: -10, minWidth: 48, minHeight: 48, justifyContent: 'center' }}>
          <IconClose color={c.ink} />
        </Pressable>
        <View style={{ flex: 1, justifyContent: 'center', maxWidth: 480, width: '100%', alignSelf: 'center' }}>
          {/* everything about the result sits on one white card, nothing floats on the blue */}
          <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, overflow: 'hidden' }}>
            <View style={{ alignItems: 'center', paddingTop: 22, paddingBottom: 18, paddingHorizontal: 16 }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft }}>
                {setup.board ? `Board ${setup.board}` : setup.daily ? "Today's hand" : 'Result'}
              </Text>
              <Text style={{ fontFamily: font.display, fontSize: 44, color: c.ink, marginTop: 4 }}>
                {setup.level}
                <Text style={{ color: red ? c.heart : c.ink }}>{setup.strain === 'NT' ? 'NT' : SUIT_SYMBOL[setup.strain]}</Text>
                {setup.doubled === 2 ? 'XX' : setup.doubled === 1 ? 'X' : ''}
                <Text style={{ fontFamily: font.regular, fontSize: size.heading, color: c.inkSoft }}> by {SEAT_NAME[setup.declarer ?? 'S']}</Text>
              </Text>
              <View style={{ marginTop: 10, paddingVertical: 6, paddingHorizontal: 16, borderRadius: 999, backgroundColor: good ? c.goodSoft : c.badSoft }}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: good ? c.good : c.bad }}>
                  {made ? (final.declarerTricks > need ? `Made, +${final.declarerTricks - need}` : 'Made') : `Down ${need - final.declarerTricks}`}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.line }}>
              {numbers.map(([label, v], i) => (
                <View key={label} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
                  <Text style={{ fontFamily: font.number, fontSize: size.title, color: c.ink }}>{v}</Text>
                  <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, marginTop: 2 }}>{label}</Text>
                </View>
              ))}
            </View>
          </View>
          {ch ? (
            <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.ink, textAlign: 'center', marginTop: 14 }}>
              {ch.name ?? 'Friend'}: {ch.tricks} tricks. You: {final.declarerTricks} tricks. {final.declarerTricks > ch.tricks ? 'Won.' : final.declarerTricks === ch.tricks ? 'Tied.' : 'Lost.'}
            </Text>
          ) : null}

          <View style={{ gap: 10, marginTop: 28 }}>
            <Btn title="Next board" onPress={onNew} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn title="Play it again" kind="ghost" onPress={onReplay} style={{ flex: 1 }} />
              {onDebrief ? <Btn title="Debrief" kind="ghost" onPress={onDebrief} style={{ flex: 1 }} /> : null}
            </View>
            {!defending ? (
              <Pressable onPress={() => share(!!ch)} accessibilityRole="button" style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
                <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.primary }}>{note || (ch ? 'Send your result back' : 'Challenge a friend with this deal')}</Text>
              </Pressable>
            ) : null}
          </View>

        </View>
      </View>
    </FadeIn>
  );
}
