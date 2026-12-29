/**
 * Play the computer.
 * You sit South. The auction decides who declares; declarer plays dummy too. Robots take the seats nobody sits in.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { SUIT_TEXT } from '../ui/glyph';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Rich } from '../ui/kit';
import { board, font, radius, size, textScale, ThemeContext, useTheme } from '../ui/theme';
import { TableFrame } from '../ui/Felt';
import { PlayTable } from '../ui/PlayTable';
import { TableHeader } from '../ui/TableHeader';
import { GameControls, RedealButton, UndoButton } from '../ui/GameControls';
import { ROBOT_AVATAR } from '../ui/Avatar';
import { IconClose } from '../ui/icons';
import { useBack } from '../ui/back';
import { type SeatInfo } from '../ui/GameTable';
import { partnerOf, losersBySuit, sideOf, isRed, sureWinners, tricksNeeded, dealHands, type Card as C, type Seat, type Strain, sameCard } from '../engine/cards';
import { newPlay, playCard, legalCards, isOver, type PlayState } from '../engine/play';
import { robotThink, type Level } from '../engine/robots';
import { runInSlices } from '../engine/slice';
import { unlinked } from '../engine/review';
import { handStarted, robotThought } from '../perf';
import { duplicateScore, madeParts } from '../engine/scoring';
import { addPassedOut, addPlayed, bestPoints, dealsPlayed, newSession, roundOver, type GameMode, type Session } from '../engine/scorePad';
import { CHICAGO_DEALS, chicagoFresh } from '../engine/chicago';
import { rubberFresh } from '../engine/rubber';
import { ScoreCard, resultText } from '../ui/ScoreCard';
import { Header } from '../ui/Header';
import { Pill } from '../ui/Tiles';
import { liveCount, tipFor, planText, canClaimAll, playOutClaim, type Decision, type LiveCount } from '../engine/coach';
import { freshDeal, randomSetup, vulOf, type FreshDeal, type PlaySetup } from '../engine/setup';
import { Bidding } from './Bidding';
import type { PointsFor } from './ScoreStory';
import { addXp, recordResult, today, useProgress, type HandResult } from '../progress';
import { cue } from '../ui/feedback';
import { Debrief, type Review } from './Debrief';
import { FadeIn } from '../ui/motion';
import { SuitShower } from '../ui/Celebration';
import { useLayout } from '../ui/layout';
import { seatInfo, tableProps, useTrickPause, TRICK_PAUSE_MS } from './useTable';
import { clearHand, saveHand, type SavedHand } from '../savedHand';
import { seatAt, suitsShown, type Auction } from '../engine/auction';
import { seatName, strainText, t } from '../i18n';

/** Holds the deal; each new or replayed deal remounts a fresh Game, so no state needs resetting by hand. */
/**
 * Hints (the bulb button on the table) bring the coach: tips, a plan before trick one, and the live count.
 * Without it, Play with computer is plain bridge: just you, partner and the robots.
 */
/**
 * `level`: fixed robot strength (practice hands); left out, Play with computer uses the strength chosen in Settings.
 * `resume`: an unfinished game against the computer, picked up where it was left (mid-hand, or at the next board).
 */
export function PlayHand({ onExit, initial, level: levelProp, resume }: { onExit: () => void; initial?: PlaySetup; level?: Level; coached?: boolean; resume?: SavedHand }) {
  const level = resume ? resume.level : levelProp;
  // a fixed deal (today's hand, a friend's challenge) skips the bidding; everything else is bid first
  const bidFirst = !initial;
  // a hand against the computer is kept on the device until it ends, so leaving mid-hand loses nothing
  const keep = bidFirst;
  const { p, update } = useProgress();
  // Chicago (rounds of four deals) or single hands; a saved game keeps the way it was started
  // against the computer the game is Chicago unless Rubber is chosen; a hand with no bidding is a single hand
  const mode: GameMode = resume?.session.mode ?? (bidFirst ? (p.game === 'rubber' ? 'rubber' : 'chicago') : 'single');
  const rubberDeal = (s: Session) => rubberFresh(s.hands, (s.rows ?? []).length + 1, s.games ?? { NS: 0, EW: 0 });
  /** the deal after this sitting's last: Chicago follows its round (a new round after deal 4), single hands the board cycle */
  const freshAfter = (s: Session, board: number) => (mode === 'chicago' ? chicagoFresh(roundOver(s) ? 0 : dealsPlayed(s)) : mode === 'rubber' ? rubberDeal(roundOver(s) ? newSession('rubber') : s) : freshDeal((board % 16) + 1));
  const [game, setGame] = useState<{ id: number; setup: PlaySetup | null; fresh: FreshDeal | null; /** the bidding to pick up at, after Undo takes the play back into it */ auction?: Auction; /** the same deal played again for practice: nothing is scored or kept */ replay?: boolean }>(() =>
    resume
      ? { id: 0, setup: resume.setup ?? null, fresh: resume.fresh }
      : {
          id: 0,
          setup: initial ?? (bidFirst ? null : randomSetup()),
          fresh: bidFirst ? (mode === 'chicago' ? chicagoFresh(0) : mode === 'rubber' ? rubberDeal(newSession('rubber')) : freshDeal()) : null,
        },
  );
  /** the next board, dealt as soon as a hand ends so the sitting (and its score sheet) is kept if you leave now */
  const upcoming = useRef<FreshDeal | null>(null);
  const next = () => {
    // a finished Chicago round: the sheet is kept, and the next deal starts a fresh one
    const s = sessionNow.current;
    if (roundOver(s)) {
      keepSheet(s);
      setSession(newSession(mode));
    }
    setGame((g) => {
      const fresh = bidFirst ? upcoming.current ?? freshAfter(s, g.fresh?.board ?? 0) : null;
      upcoming.current = null;
      return { id: g.id + 1, setup: bidFirst ? null : randomSetup(), fresh };
    });
  };
  /** the score pad for this sitting: a row per board, points in the We or They column, like a bridge score sheet */
  const [session, setSession] = useState<Session>(() => resume?.session ?? newSession(mode));
  const sessionNow = useRef(session);
  sessionNow.current = session;
  /** a finished sitting goes on the list of past score sheets */
  const keepSheet = (s: Session) => {
    if (!keep || !(s.rows ?? []).some((r) => r.contract)) return;
    update((x) => ({ ...x, sheets: [...(x.sheets ?? []), { date: today(), mode, we: s.we, they: s.they, rows: s.rows ?? [] }].slice(-20) }));
  };
  /** after a board is scored, keep the sitting with the next deal waiting, so Continue picks up at the next board */
  const keepSitting = (s: Session) => {
    if (!keep) return;
    upcoming.current = freshAfter(s, game.fresh?.board ?? 0);
    // a finished round is not carried on: Continue starts the next round
    saveHand({ level, session: roundOver(s) ? newSession(mode) : s, fresh: upcoming.current });
  };
  /** the board just scored, and the pad before it: best play's score is worked out against the same pad */
  type ScoredAt = { before: Session; board: number; index: number; setup: PlaySetup; vul?: 'None' | 'NS' | 'EW' | 'Both' };
  const scoredAt = useRef<ScoredAt | null>(null);
  const scored = (setup: PlaySetup, final: PlayState) => {
    const board = setup.board ?? game.fresh?.board ?? sessionNow.current.hands + 1;
    const a: ScoredAt = { before: sessionNow.current, board, index: (sessionNow.current.rows ?? []).length, setup, vul: game.fresh ? vulOf(game.fresh) : undefined };
    scoredAt.current = a;
    const s = addPlayed(sessionNow.current, board, setup, final.declarerTricks);
    setSession(s);
    keepSitting(s);
  };
  /** points for your side on this board with `tricks` for declarer, scored as the pad scores it; `alt` scores another contract instead */
  const pointsFor: PointsFor = (tricks, alt) => {
    const a = scoredAt.current;
    if (!a) return 0;
    if (!alt) return bestPoints(a.before, a.board, a.setup, tricks);
    const declarer = alt.declarer ?? a.setup.declarer ?? 'S';
    // the other side declaring is vulnerable or not on its own account
    const vul = a.vul ? ['Both', sideOf(declarer)].includes(a.vul) : a.setup.vul;
    return bestPoints(a.before, a.board, { ...a.setup, level: alt.level ?? a.setup.level, strain: alt.strain ?? a.setup.strain, declarer, vul, doubled: alt.doubled ?? 0 }, tricks);
  };
  const passedOut = () => {
    // a replay that ends passed out scores nothing: the board was already scored the first time
    if (game.replay) return next();
    const s = addPassedOut(sessionNow.current, game.fresh?.board ?? sessionNow.current.hands + 1);
    setSession(s);
    keepSitting(s);
    next();
  };
  /** the bidding as it last stood, so Undo can take the play back into it */
  const lastAuction = useRef<Auction | null>(null);
  const keepAuction = (a: Auction) => {
    lastAuction.current = a;
    if (keep && !game.replay) saveHand({ level, session: sessionNow.current, fresh: game.fresh!, auction: a });
  };
  /**
   * Undo past the first card: back into the bidding, to just before your last call (and the robots' calls after it),
   * so you can bid again. Any cards on the table go back into the hands.
   */
  const rebid = () => {
    const a = lastAuction.current;
    if (!a) return;
    const mine = a.calls.reduce((last, _, i) => (seatAt(a, i) === 'S' ? i : last), -1);
    if (mine < 0) return;
    setGame((g) => ({ id: g.id + 1, setup: null, fresh: g.fresh, auction: { ...a, calls: a.calls.slice(0, mine) }, replay: g.replay }));
  };
  const keepPlay = (st: PlayState) => keep && !game.replay && !isOver(st) && saveHand({ level, session: sessionNow.current, fresh: game.fresh!, setup: game.setup!, play: st });
  const restart = () => next();
  /**
   * Play the hand just finished again, from the first call (or the first card when the deal came with its contract).
   * It is practice: the score sheet, your record and the hand kept for later are left as the first play left them,
   * so you can try other calls and cards, with Undo and hints, and see what the computer recommends.
   */
  const replay = () => {
    lastAuction.current = null;
    setGame((g) => ({ id: g.id + 1, setup: bidFirst ? null : g.setup, fresh: g.fresh, replay: true }));
  };
  /**
   * Settings > Allow redeal, against the computer only: throw the hand in and get a new one, nothing scored.
   * New cards only: the board keeps its number, its dealer and who is vulnerable.
   */
  const redeal = () => {
    const old = game.fresh!;
    const fresh = { ...old, deal: dealHands(Math.random) };
    setGame((g) => ({ id: g.id + 1, setup: null, fresh }));
    // the hand kept for later is the new one, so coming back does not bring the old cards with it
    if (keep) saveHand({ level, session: sessionNow.current, fresh });
  };
  // the saved auction or play belongs to the first deal only
  // every new hand starts without hints: they are help you ask for, hand by hand. Count points stays on once you turn it on
  useEffect(() => {
    update((x) => (x.tips ? { ...x, tips: false } : x));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.id]);
  const resumed = game.id === 0 ? resume : undefined;
  // leaving a game against the computer asks first: keep it for later, end it, or stay
  const [leaving, setLeaving] = useState(false);
  // a redeal in the middle of the play asks first: there are tricks on the table to lose
  const [redealing, setRedealing] = useState(false);
  const exit = keep ? () => setLeaving(true) : onExit;
  const body = !game.setup ? (
    <FadeIn key={game.id} style={{ flex: 1 }}>
      <Bidding fresh={game.fresh!} initial={game.auction ?? resumed?.auction} onChange={keepAuction} onExit={exit} onRedeal={p.redeal !== false && !game.replay ? redeal : undefined} allowUndo={p.undo !== false} onDone={(s) => (s ? setGame((g) => ({ ...g, setup: s })) : passedOut())} />
    </FadeIn>
  ) : (
    <FadeIn key={`play-${game.id}`} style={{ flex: 1 }}>
      <Game setup={game.setup} level={level} session={session} initialPlay={resumed?.play} onChange={keepPlay} onScored={scored} pointsFor={game.replay ? undefined : pointsFor} onExit={exit} onRestart={restart} onReplay={replay} practice={game.replay} onRedeal={bidFirst && !game.replay && p.redeal !== false ? () => setRedealing(true) : undefined} allowUndo={(bidFirst || !!game.replay) && p.undo !== false} onRebid={bidFirst && p.undo !== false && lastAuction.current ? rebid : undefined} />
    </FadeIn>
  );
  return (
    <View style={{ flex: 1 }}>
      {body}
      {leaving ? (
        <LeaveCard
          onSave={onExit}
          onEnd={() => {
            keepSheet(sessionNow.current);
            clearHand();
            onExit();
          }}
          onStay={() => setLeaving(false)}
        />
      ) : null}
      {redealing ? (
        <RedealCard
          onRedeal={() => {
            setRedealing(false);
            redeal();
          }}
          onStay={() => setRedealing(false)}
        />
      ) : null}
    </View>
  );
}

/** Asked when you leave a game against the computer: save it for later, end it, or keep playing. */
function LeaveCard({ onSave, onEnd, onStay }: { onSave: () => void; onEnd: () => void; onStay: () => void }) {
  const c = useTheme();
  // back on a question closes it and keeps playing
  useBack(onStay);
  return (
    <FadeIn rise={0} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(15,20,40,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 100 }}>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, backgroundColor: c.surface, borderRadius: radius.xl, padding: 22, gap: 10 }}>
        <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{t('play.leaveTitle')}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, lineHeight: size.body * 1.4, marginBottom: 8 }}>{t('play.leaveSub')}</Text>
        <Btn title={t('play.saveLeave')} onPress={onSave} />
        <Btn title={t('play.endGame')} kind="ghost" onPress={onEnd} />
        <Btn title={t('play.keepPlaying')} kind="ghost" onPress={onStay} />
      </View>
    </FadeIn>
  );
}

/** Asked when you redeal in the middle of the play. */
function RedealCard({ onRedeal, onStay }: { onRedeal: () => void; onStay: () => void }) {
  const c = useTheme();
  useBack(onStay);
  return (
    <FadeIn rise={0} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(15,20,40,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 100 }}>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, backgroundColor: c.surface, borderRadius: radius.xl, padding: 22, gap: 10 }}>
        <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{t('play.redealTitle')}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, lineHeight: size.body * 1.4, marginBottom: 8 }}>{t('play.redealSub')}</Text>
        <Btn title={t('bid.redeal')} onPress={onRedeal} />
        <Btn title={t('play.keepPlaying')} kind="ghost" onPress={onStay} />
      </View>
    </FadeIn>
  );
}

function Game({ setup, level: fixedLevel, session, initialPlay, onChange, onScored, pointsFor, onExit, onRestart, onReplay, practice, onRedeal, allowUndo, onRebid }: { setup: PlaySetup; level?: Level; session: Session; initialPlay?: PlayState; onChange?: (st: PlayState) => void; onScored: (setup: PlaySetup, final: PlayState) => void; pointsFor?: PointsFor; onExit: () => void; onRestart: () => void; /** play this deal again, for practice */ onReplay?: () => void; /** a replay: the result is shown but not scored or recorded */ practice?: boolean; onRedeal?: () => void; allowUndo?: boolean; /** Undo with no card of yours left to take back: back into the bidding */ onRebid?: () => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  const level: Level = fixedLevel ?? p.robots;
  const declarer: Seat = setup.declarer ?? 'S';
  /** the opponents won the auction: you and partner defend */
  const defending = sideOf(declarer) === 'EW';
  const dummy = partnerOf(declarer);
  const [st, setSt] = useState<PlayState>(() => initialPlay ?? newPlay(setup.deal, setup.strain, declarer, { level: setup.level, ...(setup.auction ? { shown: suitsShown(setup.auction, p.system ?? 'standard') } : {}) }));
  const [phase, setPhase] = useState<'play' | 'ending' | 'done' | 'debrief'>('play');
  // a hand picked up again has had its plan already
  const [planSeen, setPlanSeen] = useState(!!initialPlay);
  useEffect(() => {
    onChange?.(st);
  }, [st]); // eslint-disable-line react-hooks/exhaustive-deps
  /** the tip bubble: 'auto' follows the Tips setting; a number hides it until that many cards have been played */
  const [tipClosedAt, setTipClosedAt] = useState<number | null>(null);
  const human = (s: Seat) => s === 'S';
  /** who plays a seat's cards (null: a robot). Declarer plays dummy; when declarer is a robot, a person in dummy's seat plays both. */
  const controller = (s: Seat): Seat | null =>
    sideOf(s) === sideOf(declarer) ? (human(declarer) ? declarer : human(dummy) ? dummy : null) : human(s) ? s : null;
  const decisions = useRef<Decision[]>([]);
  const reviews = useRef<Review[]>([]); // the coach's study survives leaving and reopening the debrief
  const need = tricksNeeded(setup.level);
  const over = isOver(st);
  const dummyDown = st.tricks.length > 0 || st.trick.length > 0;
  const count = useMemo(() => liveCount(st, setup.level), [st, setup.level]);
  // pause once on each finished trick so everyone can see who won it
  const { pause, holding, trick: showTrick, winner: lastWinner } = useTrickPause(st, phase === 'play' && !over);

  useEffect(() => handStarted(), []);
  // robots play their cards
  useEffect(() => {
    if (phase !== 'play' || over) return;
    if (holding) return;
    if (controller(st.turn)) return;
    // the robot thinks a few milliseconds at a time, so the table keeps moving and answering taps while it does;
    // its card goes down once it has decided and the usual short pause has passed
    const from = st;
    const shown = Date.now() + 650;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const asked = Date.now();
    const stop = runInSlices(
      (clock) => robotThink(from, level, Math.random, clock),
      (card, done) => {
        const thought = Date.now() - asked;
        const due = Math.max(shown, Date.now());
        wait = setTimeout(() => {
          // how late the card goes down past its pause: a busy phone runs its timers late
          robotThought(thought, done.spent, done.slices, Date.now() - due, level);
          setSt((s) => (s === from ? playCard(s, card) : s));
        }, due - Date.now());
      },
    );
    return () => {
      stop();
      clearTimeout(wait);
    };
  }, [st, pause, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!over) return;
    const made = st.declarerTricks >= need;
    cue(made !== defending ? 'complete' : 'wrong', p);
    if (practice) {
      setPhase('ending');
      const timer = setTimeout(() => setPhase((ph) => (ph === 'ending' ? 'done' : ph)), TRICK_PAUSE_MS + 1800);
      return () => clearTimeout(timer);
    }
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
          // keep the hand so it can be studied later (last 30 hands, on this device only). A copy, not the hand in play:
          // the hand in play keys the background studies of it, and the log must not keep those alive
          handLog: [...(x.handLog ?? []), { date: today(), setup: unlinked({ ...setup, challenge: undefined }), cards: st.tricks.flatMap((t) => t.cards.map((pc) => pc.card)), score: ourScore(setup, st.declarerTricks) }].slice(-30),
        },
        made !== defending ? 20 : 8,
      ),
    );
    onScored(setup, st);
    // the last trick and the result stay on the table for a moment before the score sheet comes up
    setPhase('ending');
    const timer = setTimeout(() => setPhase((ph) => (ph === 'ending' ? 'done' : ph)), TRICK_PAUSE_MS + 1800);
    return () => clearTimeout(timer);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  // hints (the bulb button) bring the coach: the plan before trick one, tips, and the live count
  const hints = p.tips;
  const planning = hints && !defending && dummyDown && st.tricks.length === 0 && !planSeen;
  // the plan is a tip, not a stop: you can play straight away
  const myTurn = phase === 'play' && !pause && !!controller(st.turn) && !over;
  const legal = useMemo(() => (myTurn ? legalCards(st.hands[st.turn], st.trick) : []), [myTurn, st]);
  const isLegal = (cd: C) => legal.some((l) => sameCard(l, cd));
  // one card per position: a second press landing before the screen has caught up is dropped
  const pressedAt = useRef<PlayState | null>(null);
  // cleared once the position moves on, so an undo back to the same position can be played again
  useEffect(() => { pressedAt.current = null; }, [st]);
  const play = (seat: Seat, card: C) => {
    if (!myTurn || seat !== st.turn || !isLegal(card) || pressedAt.current === st) return;
    pressedAt.current = st;
    cue('card', p);
    if (defending ? seat === 'S' : sideOf(seat) === 'NS') decisions.current.push({ before: st, card });
    setUndoable((u) => [...u, st]);
    setSt((s) => (s === st ? playCard(s, card) : s));
    // a hint is for one turn: the bulb goes off once you've played, and you tap it again when you want another
    if (p.tips) update((x) => ({ ...x, tips: false }));
  };

  /** the table as it was before each card you played this sitting, newest last: Undo goes back one (and takes the robots' cards after it too) */
  const [undoable, setUndoable] = useState<PlayState[]>([]);
  const undo = () => {
    const before = undoable[undoable.length - 1];
    if (phase !== 'play' || over) return;
    // nothing of yours left to take back in the play: Undo goes on into the bidding
    if (!before) return onRebid?.();
    // the review only studies cards that stood
    const d = decisions.current;
    if (d.length && d[d.length - 1].before === before) d.pop();
    setUndoable((u) => u.slice(0, -1));
    setTipClosedAt(null);
    setSt(before);
  };

  const declarerTurn = !defending && sideOf(st.turn) === 'NS';
  const played = st.tricks.length * 4 + st.trick.length;
  const plan = useMemo(() => {
    if (!planning) return null;
    const need = tricksNeeded(setup.level);
    return planText(setup.strain, declarer, need, sureWinners(setup.deal.N, setup.deal.S), losersBySuit(setup.deal.N, setup.deal.S, setup.strain === 'NT' ? undefined : setup.strain));
  }, [planning, setup]);
  const turnTip = useMemo(() => (hints && myTurn && declarerTurn ? tipFor(st) : null), [hints, myTurn, declarerTurn, st]);
  // with hints on, one small tip shows above your hand (before trick one, the plan); X closes it
  const tip = plan ?? turnTip;
  const tipShown = plan ? true : !!turnTip && tipClosedAt !== played;
  const viewer: Seat = 'S';
  // the count stays up while Count points is on (it's kept until you turn it off), or for a turn with the bulb
  const showCounts = (hints || !!p.countPoints) && !defending;
  const claimable = useMemo(() => myTurn && declarerTurn && canClaimAll(st), [myTurn, declarerTurn, st]);

  const canUndo = !!allowUndo && phase === 'play' && !over && (undoable.length > 0 || !!onRebid);

  // the review keeps the full green board it always had
  if (phase === 'debrief')
    return (
      <ThemeContext.Provider value={board}>
        <FadeIn style={{ flex: 1, backgroundColor: board.bg }}>
          <Debrief setup={setup} final={st} decisions={decisions.current} reviews={reviews.current} pointsFor={pointsFor} onBack={() => setPhase('done')} onHome={onExit} />
        </FadeIn>
      </ThemeContext.Provider>
    );

  // against the computer your seat reads You, so you can find yourself at a glance
  const nameOf = (seat: Seat): string => (seat === 'S' ? t('seat.you') : seatName(seat));
  const avatarFor = (seat: Seat) => (seat === 'S' ? p.avatar || ROBOT_AVATAR.S : ROBOT_AVATAR[seat]);
  // your own hand, plus dummy once the opening lead is made; when North declares you play North's cards, so you see them throughout
  const faceUp: Seat[] = [viewer, ...(declarer !== viewer && controller(declarer) === viewer ? [declarer] : []), ...(dummyDown ? [dummy] : [])];

  // the tip, Claim and Undo sit in the header, never on the table: the felt is all for the cards, and nothing
  // there moves or shrinks when a tip comes and goes
  const upTop = true;
  const tipEl = tipShown ? (
    <TipBubble
      key={plan ? 'plan' : played}
      text={tip!}
      onClose={() => (plan ? setPlanSeen(true) : setTipClosedAt(played))}
      onOff={p.tips ? () => { update((x) => ({ ...x, tips: false })); setTipClosedAt(played); } : undefined}
    />
  ) : null;
  const claimEl = claimable ? <Btn title={t('play.claim')} kind="ghost" small onPress={() => setSt(playOutClaim(st))} style={{ backgroundColor: '#FFFFFF' }} /> : null;
  const undoEl = canUndo ? <UndoButton onPress={undo} onFelt /> : null;
  const header = (column: boolean) => (
    <TableHeader
      column={column}
      level={setup.level}
      strain={setup.strain}
      doubled={setup.doubled ?? 0}
      by={nameOf(declarer)}
      onExit={onExit}
      chips={[
        ...(practice ? [{ text: t('play.replayChip') }] : session.mode === 'chicago' ? [{ text: t('chicago.dealOf', { n: Math.min(CHICAGO_DEALS, dealsPlayed(session) + (phase === 'play' ? 1 : 0)), of: CHICAGO_DEALS }) }] : session.mode === 'rubber' ? [{ text: t('rubber.games', { we: session.games?.NS ?? 0, they: session.games?.EW ?? 0 }) }] : []),
        ...(setup.daily ? [{ text: t('play.today') }] : []),
        ...(setup.challenge ? [{ text: t('play.challengeFrom', { name: setup.challenge.name ?? t('play.aFriend') }) }] : []),
        ...(p.showScore && session.hands ? [{ text: t('score.totalLine', { we: session.we, they: session.they }) }] : []),
      ]}
      right={<GameControls compact={!column} />}
      beside={onRedeal && phase === 'play' ? <RedealButton onPress={onRedeal} /> : undefined}
      inline={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
          {upTop && tipEl ? <View style={{ flexShrink: 1 }}>{tipEl}</View> : <GoalBar inline us={defending ? st.defenderTricks : st.declarerTricks} them={defending ? st.declarerTricks : st.defenderTricks} goal={defending ? 14 - need : need} beat={defending} strain={setup.strain} />}
          {upTop ? claimEl : null}
          {upTop ? undoEl : null}
        </View>
      }
      below={
        <View style={{ gap: 8, alignSelf: 'stretch' }}>
          {/* one row that never changes height: the goal, or the coach's tip in its place, with Claim and Undo at its end */}
          <View style={{ height: goalRowH(), flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1, minWidth: 0 }}>{tipEl ?? <GoalBar us={defending ? st.defenderTricks : st.declarerTricks} them={defending ? st.declarerTricks : st.defenderTricks} goal={defending ? 14 - need : need} beat={defending} strain={setup.strain} />}</View>
            {claimEl}
            {undoEl}
          </View>
          {showCounts ? <CountStrip count={count} column={column} /> : null}
        </View>
      }
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* the contract, score and details: beside the table on wide screens, above it on phones */}
      <TableFrame side={header(true)} details={header(false)} top>
        <PlayTable
          vignette
          trump={setup.strain}
          {...tableProps({
            st,
            viewer,
            faceUp,
            // each seat carries its side's tricks, shown on the table beside the pair that won them
            seats: withTricks(seatInfo(nameOf, avatarFor), st),
            trick: showTrick,
            winner: lastWinner,
            turn: phase === 'play' && !over && !pause ? st.turn : null,
            active: myTurn ? st.turn : null,
            legal,
            onPlay: play,
            dummy,
          })}
          bottomInset={8}
          initials
          center={
            phase === 'ending' ? (
              <Pressable onPress={() => setPhase('done')} accessibilityRole="button" style={{ backgroundColor: '#FFFFFF', borderRadius: 18, paddingVertical: 14, paddingHorizontal: 22, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 4 }}>
                <Text style={{ fontFamily: font.display, fontSize: size.title, color: (st.declarerTricks >= need) !== defending ? '#1E7F4E' : '#C0392B' }}>
                  {grandSlam(setup, st.declarerTricks, defending) ? t('play.grandSlam') : st.declarerTricks >= need ? (st.declarerTricks > need ? t('play.madePlus', { n: st.declarerTricks - need }) : t('play.made')) : t('play.down', { n: need - st.declarerTricks })}
                </Text>
                <Text style={{ fontFamily: font.medium, fontSize: size.small, color: '#3A3F45', marginTop: 2 }}>{t('play.tricksOf', { n: st.declarerTricks, need })}</Text>
              </Pressable>
            ) : (
            phase === 'play' && !dummyDown && dummy !== viewer ? (
              // before the opening lead: one small label saying who leads
              <View style={{ backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: size.small, color: '#FFFFFF' }}>
                  {st.turn === viewer ? t('play.youLead') : t('play.theyLead', { seat: nameOf(st.turn) })}
                </Text>
              </View>
            ) : null
            )
          }
        />
      </TableFrame>

      {/* sheets over the table */}
      {phase === 'done' ? (
        <ResultScreen
          setup={setup}
          final={st}
          session={practice ? practiceSheet(setup, st) : session}
          practice={practice}
          onDebrief={() => setPhase('debrief')}
          onNew={() => onRestart()}
          onReplay={onReplay}
          onExit={onExit}
        />
      ) : null}
    </View>
  );
}

/** your side bid seven and took all thirteen tricks: worth a celebration */
export function grandSlam(setup: PlaySetup, declarerTricks: number, defending: boolean): boolean {
  return setup.level === 7 && declarerTricks >= 13 && !defending;
}

/** a replay's own one-line sheet, so its result reads like any other while the real sheet is left alone */
function practiceSheet(setup: PlaySetup, final: PlayState): Session {
  return addPlayed(newSession('single'), setup.board ?? 1, setup, final.declarerTricks);
}

/** the room kept for Undo at the right of the strip over your hand (its button is 44 across, 52 on a big screen) */
/** the header's goal row: the coach's tip takes its place at the same height, so the table never changes size */
export const GOAL_ROW_H = 52;
/** the goal row's height at the chosen text size: a larger size wraps the goal onto more lines, and the row makes room
 * for them rather than letting them spill over the header above */
export const goalRowH = () => Math.round(GOAL_ROW_H * Math.max(1, textScale() * textScale()));

/** A small tip that floats above your hand. Close it for this turn, or turn hints off. */
export function TipBubble({ text, onClose }: { text: string; onClose: () => void; onOff?: () => void }) {
  const c = useTheme();
  const { short } = useLayout();
  // small by default: the first sentence, with More for the rest
  const [open, setOpen] = useState(false);
  const firstEnd = (() => {
    const m = text.search(/(\.\s|\n)/);
    return m > 0 ? m + 1 : text.length;
  })();
  const head = text.slice(0, firstEnd).trim();
  const fs = short ? size.tiny : size.small;
  // it takes the goal's place in the header and never grows past two lines there, so the table keeps its size:
  // a longer tip opens whole over the screen
  const more = text.length - firstEnd > 2 || head.length > 70;
  return (
    <FadeIn rise={6} style={{ width: '100%', alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 520, backgroundColor: c.surface, borderRadius: radius.card, paddingVertical: 4, paddingLeft: 14, paddingRight: 2, flexDirection: 'row', alignItems: 'center', gap: 4, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 }}>
        <View style={{ flexShrink: 1, flexGrow: 1, maxHeight: Math.ceil(fs * 1.35 * 2) + 1, overflow: 'hidden' }}>
          <Rich text={head} style={{ fontSize: fs, lineHeight: fs * 1.35 }} />
        </View>
        {more ? (
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={12} style={{ paddingLeft: 6, minHeight: 32, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.semibold, fontSize: fs, color: c.primary }}>{t('play.more')}</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('play.closeTip')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <IconClose color={c.inkSoft} size={16} />
        </Pressable>
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel={t('play.closeTip')} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <View style={{ width: '100%', maxWidth: 480, backgroundColor: c.surface, borderRadius: radius.card, padding: 20 }}>
            <Rich text={text} style={{ fontSize: size.body, lineHeight: size.body * 1.45 }} />
          </View>
        </Pressable>
      </Modal>
    </FadeIn>
  );
}

/** One quiet line of the counts a declarer keeps in their head. */
export function CountStrip({ count, column }: { count: LiveCount; column?: boolean }) {
  const c = useTheme();
  const item = (label: string, v: string) => (
    <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>
      {label} <Text style={{ fontFamily: font.bold, color: c.ink }}>{v}</Text>
    </Text>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: column ? 'flex-start' : 'center', gap: 16, paddingBottom: 2 }}>
      {/* just the two numbers that matter: tricks still needed, and trumps the defenders hold */}
      {count.trumpsOut !== null ? item(t('count.trumpsOut'), String(count.trumpsOut)) : null}
    </View>
  );
}




/**
 * Your side's goal in words, and the tricks as players keep them: yours on a card standing up, theirs on a card
 * lying sideways, each with its count.
 */
export function GoalBar({ us, them = 0, goal, beat, inline, strain }: { us: number; them?: number; goal: number; beat: boolean; /** one short row, for the header of a short screen */ inline?: boolean; /** the contract's strain: trumps are named here, so the table keeps its room for the cards */ strain: Strain }) {
  const c = useTheme();
  const nt = strain === 'NT';
  // the trump suit, small, after what's left to do: "♠ trumps", or "No trumps"
  const trumps = (fs: number) => (
    <Text style={{ fontFamily: font.medium, fontSize: fs, color: c.inkSoft }}>
      {nt ? t('table.noTrumps') : <><Text style={{ color: isRed(strain) ? c.cardRed : c.ink }}>{SUIT_TEXT[strain]}</Text> {t('table.trumps').toLowerCase()}</>}
    </Text>
  );
  const won = us >= goal;
  // the tricks so far, as well as on the table: "Us 3 · Them 2"
  const tally = (fs: number) => (
    <Text numberOfLines={1} style={{ fontFamily: font.medium, fontSize: fs, color: c.inkSoft, fontVariant: ['tabular-nums'] }}>
      {t('play.tally', { us, them })}
    </Text>
  );
  const label = `${t(beat ? 'play.goalBeat' : 'play.goalMake', { n: goal })}. ${won ? t(beat ? 'play.beaten' : 'play.made') : t('play.toGo', { n: goal - us })}. ${t('play.tally', { us, them })}`;
  // a short screen: what is left to do and the trumps, in one row
  if (inline) {
    const type = { fontSize: size.small, lineHeight: size.small * 1.3 } as const;
    return (
      <View accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Text numberOfLines={1} style={[type, { fontFamily: font.semibold, color: won ? c.good : c.ink }]}>{won ? t(beat ? 'play.beaten' : 'play.made') : t('play.toGo', { n: goal - us })}</Text>
        {trumps(size.small)}
        {tally(size.small)}
      </View>
    );
  }
  // the goal, what is left, trumps and the tricks so far: the one place the trick count shows
  return (
    <View accessibilityLabel={label} style={{ backgroundColor: c.surface, borderRadius: 16, borderWidth: 1, borderColor: c.line, paddingVertical: 6, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 10, rowGap: 2 }}>
      <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: won ? c.good : c.ink }}>{won ? t(beat ? 'play.beaten' : 'play.made') : t(beat ? 'play.goalBeat' : 'play.goalMake', { n: goal })}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>
        {won ? null : <>{t('play.toGo', { n: goal - us })} · </>}
        {trumps(size.tiny)}
      </Text>
      {tally(size.tiny)}
    </View>
  );
}

/** Points for your side on a finished hand (negative when the other side scores). */
/** Each seat with the tricks that player won, for the chips on the table: the four add up to the tricks played. `you` marks your side's. */
export function withTricks(seats: Record<Seat, SeatInfo>, st: PlayState, you: Seat = 'S'): Record<Seat, SeatInfo> {
  return Object.fromEntries((Object.keys(seats) as Seat[]).map((s) => [s, { ...seats[s], tricks: st.tricks.filter((t) => t.winner === s).length, ours: sideOf(s) === sideOf(you) }])) as Record<Seat, SeatInfo>;
}

export function ourScore(setup: PlaySetup, declarerTricks: number): number {
  const defending = sideOf(setup.declarer ?? 'S') === 'EW';
  return (defending ? -1 : 1) * duplicateScore({ level: setup.level, strain: setup.strain, doubled: setup.doubled ?? 0 }, declarerTricks, setup.vul);
}

/**
 * The end of a hand: a clean full screen with the result, three numbers, and one clear next step.
 * Against the computer you are South; at a table with friends `you` is your own seat, `nameOf` names the others,
 * and only the host deals the next hand (`onNew` left out shows `waiting` instead).
 */
export function ResultScreen({ setup, final, session, onDebrief, onNew, onReplay, practice, onExit, you = 'S', nameOf, waiting, exitTitle }: { setup: PlaySetup; final: PlayState; session: Session; onDebrief?: () => void; onNew?: () => void; /** play the same deal again, for practice */ onReplay?: () => void; /** this was a replay: say it was not scored */ practice?: boolean; onExit: () => void; you?: Seat; nameOf?: (s: Seat) => string; waiting?: string; exitTitle?: string }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const need = tricksNeeded(setup.level);
  const made = final.declarerTricks >= need;
  const us = sideOf(you);
  const defending = sideOf(setup.declarer ?? 'S') !== us;
  const byText = (s: Seat) => (s === you ? t('bid.byYou') : t('bid.by', { seat: nameOf ? nameOf(s) : seatName(s) }));
  // the sheet keeps North-South first; everything said here is from your side
  const ours = (ns: number, ew: number) => (us === 'NS' ? ns : ew);
  const good = defending ? !made : made;
  const grand = grandSlam(setup, final.declarerTricks, defending);
  // a grand slam gets its own cheer, on top of the one at the end of the play
  const { p } = useProgress();
  useEffect(() => {
    if (grand) cue('complete', p);
  }, [grand]); // eslint-disable-line react-hooks/exhaustive-deps
  // Chicago: which deal this was, and after deal 4 who won the round
  const chicago = session.mode === 'chicago';
  const dealNo = dealsPlayed(session);
  const [explained, setExplained] = useState(false);
  const rubber = session.mode === 'rubber';
  const over = roundOver(session);
  const ch = setup.challenge;
  const red = setup.strain !== 'NT' && isRed(setup.strain);
  const rows = session.rows ?? [];
  const row = rows[rows.length - 1];
  const pts = row ? ours(row.we, row.they) - ours(row.they, row.we) : null;
  const result = final.declarerTricks - need;
  const diff = ours(session.we, session.they) - ours(session.they, session.we);
  const lead = rubber
    ? diff === 0 ? t('rubber.tied') : diff > 0 ? t('rubber.wonBy', { n: diff }) : t('rubber.lostBy', { n: -diff })
    : diff === 0 ? t(over ? 'chicago.roundTied' : 'chicago.level') : diff > 0 ? t(over ? 'chicago.wonBy' : 'chicago.leadBy', { n: diff }) : t(over ? 'chicago.lostBy' : 'chicago.behindBy', { n: -diff });
  const label = chicago ? t('chicago.dealOf', { n: dealNo, of: CHICAGO_DEALS }) : setup.board ? t('bid.explainBoard', { n: setup.board }) : setup.daily ? t('play.today') : t('play.result');
  // how the points came about, line by line as a label and a figure; only shown when asked for
  const why = ((): [string, string][] => {
    if (pts === null) return [];
    const vul = !!setup.vul;
    const c0 = { level: setup.level, strain: setup.strain, doubled: setup.doubled ?? 0 };
    const hon = row?.honors;
    // the contract's own points, with any honors taken back out
    const total = Math.abs(pts - (hon ? (hon.side === us ? hon.points : -hon.points) : 0));
    const by = byText(setup.declarer ?? 'S');
    const k = Math.abs(result);
    const out: [string, string][] = [
      [t('explain.contract'), `${setup.level}${strainText(setup.strain)}${c0.doubled === 2 ? 'XX' : c0.doubled === 1 ? 'X' : ''} ${by}`],
      [t('explain.needed'), t('explain.nTricks', { n: need })],
      [t('explain.taken'), t(result === 0 ? 'explain.exact' : result > 0 ? 'explain.over' : 'explain.short', { n: final.declarerTricks, k })],
    ];
    if (!made) out.push(c0.doubled ? [t('explain.shortDoubled'), String(total)] : [t('explain.eachShort'), t(vul ? 'explain.eachVul' : 'explain.eachNot')]);
    else {
      const m = madeParts(c0, final.declarerTricks, vul, total);
      if (m.tricks) out.push([t('explain.madeTricks'), String(m.tricks)]);
      if (m.over) out.push([t('explain.madeOver'), String(m.over)]);
      if (m.insult) out.push([t('explain.madeInsult'), String(m.insult)]);
      if (m.bonus > 0) out.push([t(chicago || rubber ? 'explain.bonus' : setup.level >= 6 ? 'explain.bonusSlam' : m.tricks >= 100 ? 'explain.bonusGame' : 'explain.bonusPart'), String(m.bonus)]);
    }
    if (hon) out.push([t('explain.honors', { seat: hon.seat === you ? t('explain.honorsYou') : nameOf ? nameOf(hon.seat) : seatName(hon.seat) }), t(hon.side === us ? 'explain.toYou' : 'explain.toThem', { pts: hon.points })]);
    if (pts) out.push([t('explain.total'), t(pts > 0 ? 'explain.toYou' : 'explain.toThem', { pts: Math.abs(pts) })]);
    return out;
  })();
  return (
    // above everything on the table, the table's own buttons included, so they don't show through the sheet
    <FadeIn style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.bg, zIndex: 100, elevation: 10 }}>
      <Header onBack={onExit} title={exitTitle ?? t('common.home')} soft />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: insets.bottom + 24 }}>
        <View style={{ maxWidth: 420, width: '100%', alignSelf: 'center' }}>
          {grand ? (
            <View accessibilityRole="header" style={{ alignItems: 'center', paddingVertical: 14 }}>
              <Text style={{ fontFamily: font.display, fontSize: size.heading + 10, color: c.good, textAlign: 'center' }}>
                {SUIT_TEXT.S} {t('play.grandSlam')} {SUIT_TEXT.H}
              </Text>
              <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.inkSoft, textAlign: 'center', marginTop: 4 }}>{t('play.grandSlamSub')}</Text>
            </View>
          ) : null}
          <View style={{ backgroundColor: c.surface, borderRadius: 20, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
            {/* what this deal was worth to you, then the contract and result as a scorecard writes them */}
            {over ? (
              // the round is over: who won, then this deal, then the sheet
              <View style={{ padding: 18 }}>
                <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t(rubber ? 'rubber.over' : 'chicago.roundOver')}</Text>
                <Text style={{ fontFamily: font.display, fontSize: size.heading + 4, color: diff > 0 ? c.good : diff < 0 ? c.bad : c.ink, marginTop: 4 }}>{lead}</Text>
              </View>
            ) : null}
            {/* this deal's own score and its Explain button: shown on the round's last deal too, under who won */}
            <View style={{ padding: 18, borderTopWidth: over ? 1 : 0, borderTopColor: c.line }}>
              {/* what it was worth and how; the deal itself is written on the pad below, so it is only spelled out here when there is no pad */}
              {rows.length ? null : <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft }}>
                {label} · <Text style={{ color: c.ink }}>{setup.level}</Text>
                <Text style={{ color: red ? c.heart : c.ink }}>{setup.strain === 'NT' ? strainText(setup.strain) : SUIT_TEXT[setup.strain]}</Text>
                <Text style={{ color: c.ink }}>{setup.doubled === 2 ? 'XX' : setup.doubled === 1 ? 'X' : ''}</Text> {byText(setup.declarer ?? 'S')} <Text style={{ color: c.ink }}>{resultText(result)}</Text>
              </Text>}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text accessibilityLabel={good ? t('play.youWon') : t('play.youLost')} style={{ fontFamily: font.display, fontSize: size.heading + 4, color: good ? c.good : c.bad, fontVariant: ['tabular-nums'], marginTop: rows.length ? 0 : 6, flex: 1 }}>
                {pts === null ? (good ? t('play.youWon') : t('play.youLost')) : pts > 0 ? t('play.youScored', { n: pts }) : pts < 0 ? t('play.theyScored', { n: -pts }) : t('play.noScore')}
              </Text>
              {why.length ? (
                <Pressable onPress={() => setExplained((x) => !x)} accessibilityRole="button" aria-expanded={explained} hitSlop={8} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: explained ? c.surfaceAlt : 'transparent', borderWidth: 1, borderColor: c.line, opacity: pressed ? 0.7 : 1 })}>
                  <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{t(explained ? 'explain.hide' : 'explain.button')}</Text>
                </Pressable>
              ) : null}
              </View>
              {explained ? (
                <View style={{ marginTop: 12 }}>
                  {why.map(([label, value], i) => (
                    <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 6, borderTopWidth: 1, borderTopColor: c.line }}>
                      <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>{label}</Text>
                      <Text style={{ flexShrink: 1, textAlign: 'right', fontFamily: i === why.length - 1 ? font.semibold : font.medium, fontSize: size.small, color: c.ink, fontVariant: ['tabular-nums'] }}>{value}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
            {/* the score pad after every hand, with this deal written in and the totals at the foot */}
            {rows.length ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingHorizontal: 18 }}>
                <ScoreCard rows={rows} chicago={chicago} rubber={rubber} maxRows={chicago || rubber ? 6 : 4} you={you} total={{ we: ours(session.we, session.they), they: ours(session.they, session.we) }} />
                {rubber ? (
                  <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginTop: -4, marginBottom: 14 }}>
                    {t('rubber.games', { we: ours(session.games?.NS ?? 0, session.games?.EW ?? 0), they: ours(session.games?.EW ?? 0, session.games?.NS ?? 0) })}
                    {over ? '' : ` \u00b7 ${t('rubber.parts', { we: ours(session.parts?.NS ?? 0, session.parts?.EW ?? 0), they: ours(session.parts?.EW ?? 0, session.parts?.NS ?? 0) })}`}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
          {ch ? (
            <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.ink, textAlign: 'center', marginTop: 14 }}>
              {t('play.challengeLine', { name: ch.name ?? t('play.friend'), theirs: ch.tricks, mine: final.declarerTricks })} {final.declarerTricks > ch.tricks ? t('play.won') : final.declarerTricks === ch.tricks ? t('play.tied') : t('play.lost')}
            </Text>
          ) : null}
          <View style={{ gap: 10, marginTop: 18 }}>
            {onNew ? (
              <Pill title={over ? t(rubber ? 'rubber.another' : 'chicago.anotherRound') : chicago ? t('chicago.dealOf', { n: dealNo + 1, of: CHICAGO_DEALS }) : t('play.nextHand')} onPress={onNew} />
            ) : waiting ? (
              <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, textAlign: 'center', paddingVertical: 10 }}>{waiting}</Text>
            ) : null}
            {onReplay ? <Pill kind="ghost" title={t('play.replay')} onPress={onReplay} /> : null}
            {onDebrief ? <Pill kind="ghost" title={t('play.review')} onPress={onDebrief} /> : null}
            {practice ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{t('play.replayNote')}</Text> : null}
          </View>
        </View>
      </ScrollView>
      {grand ? <SuitShower /> : null}
    </FadeIn>
  );
}
