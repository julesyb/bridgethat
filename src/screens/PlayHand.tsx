/**
 * Play the computer (and pass-and-play with friends on one device).
 * You sit South. The auction decides who declares; declarer plays dummy too. Robots take the seats nobody sits in.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Rich } from '../ui/kit';
import { font, radius, size, useTheme } from '../ui/theme';
import { GameTable } from '../ui/GameTable';
import { TableHeader } from '../ui/TableHeader';
import { GameControls } from '../ui/GameControls';
import { ROBOT_AVATAR } from '../ui/Avatar';
import { IconClose } from '../ui/icons';
import { HomeButton } from '../ui/HomeButton';
import { partnerOf, losersBySuit, sideOf, isRed, SUITS, SUIT_SYMBOL, sureWinners, tricksNeeded, type Card as C, type Seat, sameCard } from '../engine/cards';
import { newPlay, playCard, legalCards, isOver, type PlayState } from '../engine/play';
import { robotCard, type Level } from '../engine/robots';
import { duplicateScore } from '../engine/scoring';
import { liveCount, tipFor, canClaimAll, playOutClaim, type Decision, type LiveCount } from '../engine/coach';
import { freshDeal, randomSetup, type FreshDeal, type PlaySetup } from '../engine/setup';
import { Bidding } from './Bidding';
import { addXp, recordResult, today, useProgress, type HandResult } from '../progress';
import { cue } from '../ui/feedback';
import { Debrief, type Review } from './Debrief';
import { FadeIn } from '../ui/motion';
import { useLayout } from '../ui/layout';
import { PassCover, Sheet } from '../ui/Sheet';
import { seatInfo, tableProps, useTrickPause } from './useTable';
import { clearHand, saveHand, type SavedHand } from '../savedHand';
import type { Auction } from '../engine/auction';
import { seatName, strainText, t } from '../i18n';

/** Holds the deal; each new or replayed deal remounts a fresh Game, so no state needs resetting by hand. */
/**
 * Hints (the bulb button on the table) bring the coach: tips, a plan before trick one, and the live count.
 * Without it, Play with computer is plain bridge: just you, partner and the robots.
 */
/**
 * `level`: fixed robot strength (practice hands); left out, Play with computer uses the strength chosen in Settings.
 * `resume`: an unfinished hand against the computer, picked up where it was left.
 */
export function PlayHand({ onExit, initial, people = [], level: levelProp, resume }: { onExit: () => void; initial?: PlaySetup; people?: Seat[]; level?: Level; coached?: boolean; resume?: SavedHand }) {
  const level = resume ? resume.level : levelProp;
  // a fixed deal (today's hand, a friend's challenge) skips the bidding; everything else is bid first
  const bidFirst = !initial;
  // a hand against the computer is kept on the device until it ends, so leaving mid-hand loses nothing
  const keep = bidFirst && people.length === 0;
  const [game, setGame] = useState<{ id: number; setup: PlaySetup | null; fresh: FreshDeal | null }>(() =>
    resume
      ? { id: 0, setup: resume.setup ?? null, fresh: resume.fresh }
      : {
          id: 0,
          setup: initial ?? (bidFirst ? null : randomSetup()),
          fresh: bidFirst ? freshDeal() : null,
        },
  );
  const next = () =>
    setGame((g) => ({ id: g.id + 1, setup: bidFirst ? null : randomSetup(), fresh: bidFirst ? freshDeal(((g.fresh?.board ?? 0) % 16) + 1) : null }));
  /** running total for this sitting, in points for your side */
  /** the score pad for this sitting: points go in the We or They column, like a bridge score sheet */
  const [session, setSession] = useState<Session>(() => resume?.session ?? { we: 0, they: 0, hands: 0 });
  const sessionNow = useRef(session);
  sessionNow.current = session;
  const scored = (n: number) => {
    if (keep) clearHand();
    setSession((x) => ({ we: x.we + Math.max(0, n), they: x.they + Math.max(0, -n), hands: x.hands + 1 }));
  };
  const keepAuction = (a: Auction) => keep && saveHand({ level, session: sessionNow.current, fresh: game.fresh!, auction: a });
  const keepPlay = (st: PlayState) => keep && !isOver(st) && saveHand({ level, session: sessionNow.current, fresh: game.fresh!, setup: game.setup!, play: st });
  const restart = () => next();
  // the saved auction or play belongs to the first deal only
  const resumed = game.id === 0 ? resume : undefined;
  if (!game.setup)
    return (
      <FadeIn key={game.id} style={{ flex: 1 }}>
        <Bidding fresh={game.fresh!} people={people} initial={resumed?.auction} onChange={keepAuction} onExit={onExit} onDone={(s) => (s ? setGame((g) => ({ ...g, setup: s })) : next())} />
      </FadeIn>
    );
  return (
    <FadeIn key={`play-${game.id}`} style={{ flex: 1 }}>
      <Game setup={game.setup} people={people} level={level} session={session} initialPlay={resumed?.play} onChange={keepPlay} onScored={scored} onExit={onExit} onRestart={restart} />
    </FadeIn>
  );
}

function Game({ setup, people, level: fixedLevel, session, initialPlay, onChange, onScored, onExit, onRestart }: { setup: PlaySetup; people: Seat[]; level?: Level; session: Session; initialPlay?: PlayState; onChange?: (st: PlayState) => void; onScored: (n: number) => void; onExit: () => void; onRestart: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { p, update } = useProgress();
  const level: Level = fixedLevel ?? p.robots;
  const declarer: Seat = setup.declarer ?? 'S';
  /** the opponents won the auction: you and partner defend */
  const defending = sideOf(declarer) === 'EW';
  const dummy = partnerOf(declarer);
  const [st, setSt] = useState<PlayState>(() => initialPlay ?? newPlay(setup.deal, setup.strain, declarer));
  const [phase, setPhase] = useState<'play' | 'done' | 'debrief'>('play');
  // a hand picked up again has had its plan already
  const [planSeen, setPlanSeen] = useState(!!initialPlay);
  useEffect(() => {
    onChange?.(st);
  }, [st]); // eslint-disable-line react-hooks/exhaustive-deps
  /** the tip bubble: 'auto' follows the Tips setting; a number hides it until that many cards have been played */
  const [tipClosedAt, setTipClosedAt] = useState<number | null>(null);
  const [cover, setCover] = useState<Seat | null>(null);
  const human = (s: Seat) => s === 'S' || people.includes(s);
  /** who plays a seat's cards (null: a robot). Declarer plays dummy; when declarer is a robot, a person in dummy's seat plays both. */
  const controller = (s: Seat): Seat | null =>
    sideOf(s) === sideOf(declarer) ? (human(declarer) ? declarer : human(dummy) ? dummy : null) : human(s) ? s : null;
  // pass and play: who holds the device ('' until the first person takes it after the auction)
  const lastPerson = useRef<Seat | ''>(people.length ? '' : 'S');
  const decisions = useRef<Decision[]>([]);
  const reviews = useRef<Review[]>([]); // the coach's study survives leaving and reopening the debrief
  const need = tricksNeeded(setup.level);
  const over = isOver(st);
  const dummyDown = st.tricks.length > 0 || st.trick.length > 0;
  const count = useMemo(() => liveCount(st, setup.level), [st, setup.level]);
  // pause once on each finished trick so everyone can see who won it
  const { pause, holding, trick: showTrick, winner: lastWinner } = useTrickPause(st, phase === 'play' && !over);

  // robots play; pass-and-play hands the device over between people
  useEffect(() => {
    if (phase !== 'play' || over) return;
    if (holding || cover) return;
    if (controller(st.turn)) {
      if (people.length && controller(st.turn) !== lastPerson.current) setCover(st.turn);
      return;
    }
    const t = setTimeout(() => setSt((s) => playCard(s, robotCard(s, level))), 650);
    return () => clearTimeout(t);
  }, [st, pause, phase, cover]); // eslint-disable-line react-hooks/exhaustive-deps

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
          record: recordResult(x, result).record,
          hands: { played: x.hands.played + 1, made: x.hands.made + (made && !defending ? 1 : 0) },
          dailyHands: setup.daily ? { ...x.dailyHands, [setup.daily]: st.declarerTricks } : x.dailyHands,
          // keep the hand so it can be studied later (last 30 hands, on this device only)
          handLog: people.length
            ? x.handLog ?? []
            : [...(x.handLog ?? []), { date: today(), setup: { ...setup, challenge: undefined }, cards: st.tricks.flatMap((t) => t.cards.map((pc) => pc.card)), score: ourScore(setup, st.declarerTricks) }].slice(-30),
        },
        made !== defending ? 20 : 8,
      ),
    );
    onScored(ourScore(setup, st.declarerTricks));
    setPhase('done');
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  // hints (the bulb button) bring the coach: the plan before trick one, tips, and the live count
  const hints = p.tips;
  const planning = hints && !defending && dummyDown && st.tricks.length === 0 && !planSeen;
  const myTurn = phase === 'play' && !pause && !cover && !planning && !!controller(st.turn) && !over;
  // a soft ding each time play comes round to you
  useEffect(() => {
    if (myTurn) cue('turn', p);
  }, [myTurn]); // eslint-disable-line react-hooks/exhaustive-deps
  const legal = useMemo(() => (myTurn ? legalCards(st.hands[st.turn], st.trick) : []), [myTurn, st]);
  const isLegal = (cd: C) => legal.some((l) => sameCard(l, cd));
  const play = (seat: Seat, card: C) => {
    if (!myTurn || seat !== st.turn || !isLegal(card)) return;
    cue('card', p);
    if (defending ? seat === 'S' : sideOf(seat) === 'NS') decisions.current.push({ before: st, card });
    lastPerson.current = controller(seat)!;
    setSt((s) => playCard(s, card));
  };

  const declarerTurn = !defending && sideOf(st.turn) === 'NS';
  const played = st.tricks.length * 4 + st.trick.length;
  const tip = useMemo(() => (hints && myTurn && declarerTurn ? tipFor(st) : null), [hints, myTurn, declarerTurn, st]);
  // with hints on, each turn's tip shows above your hand; X closes it for this turn
  const tipShown = !!tip && tipClosedAt !== played;
  // whose eyes are on the screen: you, or in pass and play whoever holds the device. It changes hands only at the cover,
  // so through a trick pause and a hand-over the next person's hand is never shown early.
  const viewer: Seat = lastPerson.current || 'S';
  const blind = !lastPerson.current;
  const showCounts = hints && !defending && !cover && viewer === 'S';
  const claimable = useMemo(() => myTurn && declarerTurn && canClaimAll(st), [myTurn, declarerTurn, st]);

  if (phase === 'debrief') return <FadeIn style={{ flex: 1 }}><Debrief setup={setup} final={st} decisions={decisions.current} reviews={reviews.current} onBack={() => setPhase('done')} /></FadeIn>;

  // against the computer your seat reads You, so you can find yourself at a glance
  const nameOf = (seat: Seat): string => (seat === 'S' && !people.length ? t('seat.you') : seatName(seat));
  const avatarFor = (seat: Seat) => (seat === 'S' ? p.avatar || ROBOT_AVATAR.S : ROBOT_AVATAR[seat]);
  // your own hand, plus dummy once the opening lead is made; when North declares you play North's cards, so you see them throughout
  const faceUp: Seat[] = [...(blind ? [] : [viewer]), ...(!blind && declarer !== viewer && controller(declarer) === viewer ? [declarer] : []), ...(dummyDown ? [dummy] : [])];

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
            ...(setup.daily ? [{ text: t('play.today') }] : []),
            ...(setup.challenge ? [{ text: t('play.challengeFrom', { name: setup.challenge.name ?? t('play.aFriend') }) }] : []),
            ...(p.showScore && phase === 'play'
              ? [
                  { text: t('play.tricksChip', { ns: defending ? st.defenderTricks : st.declarerTricks, ew: defending ? st.declarerTricks : st.defenderTricks }) },
                ]
              : []),
          ]}
          right={<GameControls />}
        />
        {showCounts ? <CountStrip count={count} /> : null}
      </View>

      <View style={{ flex: 1 }}>
        <GameTable
          trump={setup.strain}
          {...tableProps({
            st,
            viewer,
            faceUp,
            seats: seatInfo(nameOf, avatarFor),
            trick: showTrick,
            winner: lastWinner,
            turn: phase === 'play' && !over && !pause ? st.turn : null,
            active: myTurn ? st.turn : null,
            legal,
            onPlay: play,
          })}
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
                {claimable ? <Btn title={t('play.claim')} kind="ghost" small onPress={() => setSt(playOutClaim(st))} style={{ backgroundColor: c.surface }} /> : null}
              </View>
            ) : null
          }
          center={
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.tableInk, opacity: 0.9, textAlign: 'center' }}>
              {''}
            </Text>
          }
        />
      </View>

      {/* sheets over the table */}
      {cover ? (
        <PassCover
          who={seatName(controller(cover)!)}
          declarer={controller(cover) === declarer}
          bottom={insets.bottom}
          onReady={() => {
            lastPerson.current = controller(cover)!;
            setCover(null);
          }}
        />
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
          session={session}
          onDebrief={!people.length ? () => setPhase('debrief') : undefined}
          onNew={() => onRestart()}
          onExit={onExit}
        />
      ) : null}
    </View>
  );
}

/** A small tip that floats above your hand. Close it for this turn, or turn hints off. */
function TipBubble({ text, onClose, onOff: offProp }: { text: string; onClose: () => void; onOff?: () => void }) {
  const c = useTheme();
  // a phone held sideways has little height: a narrower tip in smaller type, without the link (the Hints button is up top)
  const { short } = useLayout();
  const onOff = short ? undefined : offProp;
  return (
    <FadeIn rise={6} style={{ width: '100%', alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: short ? 340 : 520, backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, paddingVertical: 10, paddingLeft: 14, paddingRight: 4, flexDirection: 'row', alignItems: 'flex-start', gap: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
        <View style={{ flex: 1, paddingTop: 2 }}>
          <Rich text={text} style={{ fontSize: short ? size.tiny : size.small, lineHeight: (short ? size.tiny : size.small) * 1.35 }} />
          {onOff ? (
            <Pressable onPress={onOff} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginTop: 2 }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, textDecorationLine: 'underline' }}>{t('play.turnHintsOff')}</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={onClose} accessibilityLabel={t('play.closeTip')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <IconClose color={c.inkSoft} size={18} />
        </Pressable>
      </View>
    </FadeIn>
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
      {item(t('count.won'), String(count.won))}
      {item(toGo ? t('count.stillNeed') : t('play.made'), toGo ? String(toGo) : '\u2713')}
      {item(t('count.lost'), String(count.lost))}
      {count.trumpsOut !== null ? item(t('count.trumpsOut'), String(count.trumpsOut)) : null}
      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.tableInk, opacity: 0.85 }}>
        {t('count.out')} {SUITS.map((x) => `${SUIT_SYMBOL[x]}${count.outBySuit[x]}`).join(' ')}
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
      <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>{t('play.planTitle')}</Text>
      <Rich
        text={
          setup.strain === 'NT'
            ? `${setup.declarer === 'N' ? 'East' : 'West'} has led and dummy is down. Before you play a card, count.\n\nYou need **${need} tricks**. Sure winners (top cards you can cash right now): **${total}** (${SUITS.map((s) => `${SUIT_SYMBOL[s]} ${w[s]}`).join(', ')}). ${total >= need ? 'Enough on top: take them safely and don\u2019t give the lead away needlessly.' : `You need ${need - total} more. Which suit can you set up, and do you have the entries to reach it?`}`
            : `${setup.declarer === 'N' ? 'East' : 'West'} has led and dummy is down. In a suit contract, count **losers**.\n\nYou can afford **${canLose}**. Quick count, top three cards of each suit: **${losers}** (${SUITS.map((s) => `${SUIT_SYMBOL[s]} ${l[s]}`).join(', ')}). ${losers <= canLose ? 'Within budget: draw trumps when it\u2019s safe and take your tricks.' : `That's ${losers - canLose} too many. Look for losers to ruff in dummy, to throw on extra winners, or a finesse.`}`
        }
        style={{ fontSize: size.small, marginTop: 6 }}
      />
      <View style={{ marginTop: 14 }}>
        <Btn title={t('play.havePlan')} onPress={onStart} />
        <Btn title={t('play.skip')} kind="ghost" small onPress={onStart} style={{ marginTop: 8 }} />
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


const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** Points for your side on a finished hand (negative when the other side scores). */
function ourScore(setup: PlaySetup, declarerTricks: number): number {
  const defending = sideOf(setup.declarer ?? 'S') === 'EW';
  return (defending ? -1 : 1) * duplicateScore({ level: setup.level, strain: setup.strain, doubled: setup.doubled ?? 0 }, declarerTricks, setup.vul);
}

/** The end of a hand: a clean full screen with the result, three numbers, and one clear next step. */
function ResultScreen({ setup, final, session, onDebrief, onNew, onExit }: { setup: PlaySetup; final: PlayState; session: Session; onDebrief?: () => void; onNew: () => void; onExit: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { p } = useProgress();
  const need = tricksNeeded(setup.level);
  const made = final.declarerTricks >= need;
  const defending = sideOf(setup.declarer ?? 'S') === 'EW';
  const score = ourScore(setup, final.declarerTricks);
  const good = defending ? !made : made;
  const ch = setup.challenge;
  const red = setup.strain !== 'NT' && isRed(setup.strain);
  const numbers: [string, string][] = [
    // declarer's tricks, the score from North-South's side, and the running totals, as a score card shows them
    [t('play.tricks'), String(final.declarerTricks)],
    ...(p.showScore ? ([[t('play.scoreNS'), signed(score)], [t('play.totalNS'), String(session.we)], [t('play.totalEW'), String(session.they)]] as [string, string][]) : []),
  ];
  return (
    <FadeIn style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.bg }}>
      <View style={{ flex: 1, paddingTop: insets.top + 4, paddingBottom: insets.bottom + 16, paddingHorizontal: 20 }}>
        <View style={{ alignItems: 'flex-start' }}>
          <HomeButton onPress={onExit} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', maxWidth: 480, width: '100%', alignSelf: 'center' }}>
          {/* everything about the result sits on one white card, nothing floats on the blue */}
          <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, overflow: 'hidden' }}>
            <View style={{ alignItems: 'center', paddingTop: 22, paddingBottom: 18, paddingHorizontal: 16 }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft }}>
                {setup.board ? t('bid.explainBoard', { n: setup.board }) : setup.daily ? t('play.today') : t('play.result')}
              </Text>
              <Text style={{ fontFamily: font.display, fontSize: 44, color: c.ink, marginTop: 4 }}>
                {setup.level}
                <Text style={{ color: red ? c.heart : c.ink }}>{setup.strain === 'NT' ? strainText(setup.strain) : SUIT_SYMBOL[setup.strain]}</Text>
                {setup.doubled === 2 ? 'XX' : setup.doubled === 1 ? 'X' : ''}
                <Text style={{ fontFamily: font.regular, fontSize: size.heading, color: c.inkSoft }}> {t('bid.by', { seat: seatName(setup.declarer ?? 'S') })}</Text>
              </Text>
              <View style={{ marginTop: 10, paddingVertical: 6, paddingHorizontal: 16, borderRadius: 999, backgroundColor: good ? c.goodSoft : c.badSoft }}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: good ? c.good : c.bad }}>
                  {defending
                    ? made
                      ? t('play.theyMade')
                      : t('play.youBeat', { n: need - final.declarerTricks })
                    : made
                      ? final.declarerTricks > need
                        ? t('play.madePlus', { n: final.declarerTricks - need })
                        : t('play.made')
                      : t('play.down', { n: need - final.declarerTricks })}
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
              {t('play.challengeLine', { name: ch.name ?? t('play.friend'), theirs: ch.tricks, mine: final.declarerTricks })} {final.declarerTricks > ch.tricks ? t('play.won') : final.declarerTricks === ch.tricks ? t('play.tied') : t('play.lost')}
            </Text>
          ) : null}

          <View style={{ gap: 10, marginTop: 28 }}>
            <Btn title={t('play.nextHand')} onPress={onNew} />
            {onDebrief ? <Btn title={t('play.review')} kind="ghost" onPress={onDebrief} /> : null}
          </View>

        </View>
      </View>
    </FadeIn>
  );
}
