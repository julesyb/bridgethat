/**
 * Plays a Session.
 * - Items marked onTable are taught in-seat: a coach talks you through it at the card table. Wrong taps get a hint
 *   and the right answer glows; you can't fail, you just learn.
 * - Everything else is a quiz, off the table, with a feedback sheet.
 */
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { board, font, radius, size, space, ThemeContext, useTheme } from '../ui/theme';
import { useThemeColor } from '../ui/themeColor';
import { useLayout } from '../ui/layout';
import { GameTable, type SeatInfo } from '../ui/GameTable';
import { ROBOT_AVATAR } from '../ui/Avatar';
import { Header } from '../ui/Header';
import { useBack } from '../ui/back';
import { Coach, type CoachTone } from '../ui/Coach';
import { Pill } from '../ui/Tiles';
import { Btn, Choice, Rich, Progress as Bar, Title } from '../ui/kit';
import { AuctionView, BidBox, CallText, CardHand, HandView } from '../ui/bridge';
import { Table } from '../ui/Table';
import { HandRow, LearnCard } from '../ui/LearnCard';
import type { Session, SessionItem, SessionStep } from '../session';
import type { AuctionDisplay, DealDiagram, Seat } from '../content/types';
import { parseHand, parseCard, cardId, sameCard, normCall, nextSeat, SEATS, type Card } from '../engine/cards';
import { t, callText, cardText, seatName } from '../i18n';
import { cue } from '../ui/feedback';
import { useProgress } from '../progress';

export interface SessionResult {
  correct: number;
  total: number;
  answers: { key?: string; correct: boolean }[];
}

type Feedback = { correct: boolean; picked: string; answer: string; explain: string };

function answerText(step: SessionStep): string {
  switch (step.kind) {
    case 'mcq':
      return step.choices[step.answer];
    case 'truefalse':
      return t(step.answer ? 'player.true' : 'player.false');
    case 'number':
      return String(step.answer);
    case 'bid':
      return callText(step.answer);
    case 'pickcard':
      return cardText(parseCard(step.answer));
    default:
      return '';
  }
}

export function Player({ session, onExit, onDone, resume, onStep }: {
  session: Session;
  onExit: (partial: SessionResult) => void;
  onDone: (r: SessionResult) => void;
  /** a lesson left partway: start at this step, with the answers given so far */
  resume?: { at: number; answers: { key?: string; correct: boolean }[] };
  /** called each time a new step comes up, so the place can be saved */
  onStep?: (at: number, answers: { key?: string; correct: boolean }[]) => void;
}) {
  const page = useTheme();
  const insets = useSafeAreaInsets();
  const { p } = useProgress();
  const [i, setI] = useState(() => (resume && resume.at > 0 && resume.at < session.items.length ? resume.at : 0));
  const [fb, setFb] = useState<Feedback | null>(null);
  const [ready, setReady] = useState(false); // table step: may continue
  const answers = useRef<{ key?: string; correct: boolean }[]>(resume && resume.at > 0 && resume.at < session.items.length ? [...resume.answers] : []);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const item: SessionItem = session.items[i];
  const step = item.step;
  const quizTotal = useMemo(() => session.items.filter((x) => !x.onTable && x.step.kind !== 'teach').length, [session]);
  // skill lessons count the Do reps: "Do 3 of 8"
  const doTotal = useMemo(() => session.items.filter((x) => x.phase === 'do').length, [session]);
  const learnTotal = useMemo(() => session.items.filter((x) => x.phase === 'learn').length, [session]);
  const learnIndex = useMemo(() => session.items.slice(0, i + 1).filter((x) => x.phase === 'learn').length, [session, i]);
  const doIndex = useMemo(() => session.items.slice(0, i + 1).filter((x) => x.phase === 'do').length, [session, i]);

  const record = (correct: boolean) => {
    answers.current.push({ key: item.key, correct });
  };

  const submitQuiz = (correct: boolean, picked: string) => {
    if (fb) return;
    cue(correct ? 'right' : 'wrong', p);
    record(correct);
    setFb({ correct, picked, answer: answerText(step), explain: 'explain' in step ? step.explain : '' });
  };

  const result = (): SessionResult => {
    const a = answers.current;
    return { correct: a.filter((x) => x.correct).length, total: a.length, answers: a };
  };

  const next = () => {
    setFb(null);
    setReady(false);
    if (i + 1 >= session.items.length) return onDone(result());
    setI(i + 1);
    onStep?.(i + 1, [...answers.current]);
    scroller.current?.scrollTo({ y: 0, animated: false });
  };


  const onTable = !!item.onTable;
  // at the table and on questions alike, the screen keeps the player's own Light or Dark; only the felt is green
  const c = page;
  useThemeColor(c.bg);
  const tableNeedsAction = onTable && (step.kind === 'bid' || step.kind === 'pickcard' || (step.kind === 'table' && !!step.expect));
  const showContinue = (step.kind === 'teach' || (onTable && (!tableNeedsAction || ready))) && !fb;
  const progress = (i + (showContinue || fb ? 1 : 0)) / session.items.length;
  const answeredQuiz = answers.current.length;
  const headerSub = item.phase === 'learn' ? (learnTotal > 1 ? t('player.learnCount', { n: learnIndex, total: learnTotal }) : t('player.learn'))
    : item.phase === 'do' ? t('player.doCount', { n: doIndex, total: doTotal })
    : onTable ? t('player.atTable') : quizTotal ? t('player.answered', { n: answeredQuiz, total: quizTotal }) : '';

  const continueBtn = <Btn title={t('common.continue')} onPress={next} />;

  if (onTable)
    return (
      <ThemeContext.Provider value={c}>
        <StatusBar style={c.dark ? 'light' : 'dark'} />
        {/* one table for every step in a row, so cards already on it stay put and only new ones slide in */}
        <TableStage
          stepKey={i}
          step={step}
          onRecord={record}
          onCue={(ok) => cue(ok ? 'right' : 'wrong', p)}
          onReady={() => setReady(true)}
          onClose={() => onExit(result())}
          onNext={showContinue ? next : null}
          progress={progress}
          count={session.items.length}
          sessionTitle={session.title}
          label={headerSub}
        />
      </ThemeContext.Provider>
    );

  return (
    <ThemeContext.Provider value={c}>
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header onClose={() => onExit(result())}>
        <View style={{ gap: 6, paddingRight: 8 }}>
          <Bar value={progress} />
          <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>
            {session.title}
            {headerSub ? `  ·  ${headerSub}` : ''}
          </Text>
        </View>
      </Header>
      {item.phase === 'learn' && step.kind === 'teach' ? (
        <ScrollView ref={scroller} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 32, paddingBottom: 120 + insets.bottom, maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>
          <LearnCard key={i} title={step.title} body={step.body} hand={step.hand} auction={step.auction} />
        </ScrollView>
      ) : (
      <ScrollView ref={scroller} contentContainerStyle={item.phase ? { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 200, maxWidth: space.maxContent, width: '100%', alignSelf: 'center' } : { padding: 16, paddingBottom: 200, maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>
          <>
            {/* skill lessons already say "Do 3 of 8" in the header */}
            {!item.phase && (item.tag || step.kind !== 'teach') ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.accent, marginBottom: 8 }}>{item.tag ?? t('player.question')}</Text> : null}
            <QuizStep key={i} step={step} feedback={fb} onAnswer={submitQuiz} felt={item.phase === 'do'} />
          </>
      </ScrollView>
      )}
      {showContinue ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 16 + insets.bottom, backgroundColor: c.bg }}>
          <View style={{ maxWidth: space.maxContent - 32, width: '100%', alignSelf: 'center' }}>
            {continueBtn}
          </View>
        </View>
      ) : null}
      <FeedbackSheet fb={fb} onNext={next} bottom={insets.bottom} />
    </View>
    </ThemeContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* In-seat teaching                                                    */
/* ------------------------------------------------------------------ */

/** Latest call by each seat, for speech bubbles at the table. */
function lastBids(a?: AuctionDisplay): Partial<Record<Seat, string>> {
  const out: Partial<Record<Seat, string>> = {};
  let seat = a?.dealer;
  for (const call of a?.calls ?? []) {
    out[seat!] = call;
    seat = nextSeat(seat!);
  }
  return out;
}

function diagramHands(d?: DealDiagram, hand?: string): Partial<Record<Seat, string>> {
  const h: Partial<Record<Seat, string>> = {};
  if (d) SEATS.forEach((s) => d[s] !== undefined && (h[s] = d[s]));
  if (hand && !h.S) h.S = hand;
  return h;
}

type Phase = 'idle' | 'wrong' | 'right';
const TONE: Record<Phase, CoachTone> = { idle: 'neutral', wrong: 'nudge', right: 'good' };

/** A face-down hand only needs its size; these stand in for the cards nobody can see. */
const BACK: Card = parseCard('S2');
const backs = (n: number): Card[] => Array.from({ length: Math.max(0, n) }, () => BACK);
const cardsOf = (h?: string): Card[] | null => {
  if (h === undefined) return null;
  try {
    return parseHand(h);
  } catch {
    return null;
  }
};

/** Everything a step puts on the table, whatever kind of step it is. */
interface Scene {
  title?: string;
  coach: string;
  tone: CoachTone;
  hands: Partial<Record<Seat, string>>;
  hidden?: Partial<Record<Seat, number>>;
  trick: { seat: Seat; card: string }[];
  bids: Partial<Record<Seat, string>>;
  center: string[];
  highlight?: Seat[];
  auction?: AuctionDisplay;
  caption?: string;
  /** cards the learner may tap, and whether the tapped card is played to the trick */
  cardOk?: (cd: Card) => boolean;
  plays?: boolean;
  seatOk?: Seat[];
  callOk?: string[];
  glowCall?: string;
  graded: boolean;
}

function sceneFor(step: SessionStep, state: Phase, picked: string | null): Scene | null {
  const tone = TONE[state];
  if (step.kind === 'teach') {
    const d = step.diagram;
    return {
      title: step.title,
      coach: step.body + (step.tip ? `\n\n**${t('player.remember')}** ${step.tip}` : ''),
      tone: 'neutral',
      hands: diagramHands(d, step.hand),
      trick: [],
      bids: lastBids(step.auction),
      center: [d?.contract, d?.lead].filter((x): x is string => !!x),
      auction: step.auction,
      caption: d?.caption,
      graded: false,
    };
  }
  if (step.kind === 'table') {
    const exp = step.expect;
    const coach = state === 'right' ? step.after ?? t('player.thatsIt') : state === 'wrong' ? step.hint ?? t('player.glowing') : step.coach;
    return {
      coach,
      tone,
      hands: step.hands ?? {},
      hidden: step.hidden ?? {},
      trick: step.trick ?? [],
      bids: step.bids ?? {},
      center: step.contract ? [step.contract] : [],
      highlight: exp?.type === 'seat' && state !== 'idle' ? (state === 'wrong' ? exp.seats : [picked as Seat]) : step.highlight,
      cardOk: exp?.type === 'card' ? (cd) => exp.cards.some((x) => sameCard(parseCard(x), cd)) : undefined,
      plays: exp?.type === 'card' && !!exp.play,
      seatOk: exp?.type === 'seat' ? exp.seats : undefined,
      callOk: exp?.type === 'bid' ? exp.calls : undefined,
      glowCall: exp?.type === 'bid' && state === 'wrong' ? normCall(exp.calls[0]) : undefined,
      graded: false,
    };
  }
  if (step.kind === 'bid') {
    const coach = state === 'right' ? `**${callText(picked!)}.** ${step.explain}` : state === 'wrong' ? `${t('player.lookAgain')} ${step.explain}\n\n${t('player.tapCall')}` : step.prompt;
    return {
      coach,
      tone,
      hands: { S: step.hand },
      hidden: { N: 13, E: 13, W: 13 },
      trick: [],
      bids: lastBids(step.auction),
      center: [],
      auction: step.auction,
      callOk: [step.answer, ...(step.accept ?? [])],
      glowCall: state === 'wrong' ? normCall(step.answer) : undefined,
      graded: true,
    };
  }
  if (step.kind === 'pickcard') {
    const ok = [step.answer, ...(step.accept ?? [])].map(parseCard);
    const coach = state === 'right' ? `**${cardText(parseCard(picked!))}.** ${step.explain}` : state === 'wrong' ? `${t('player.lookAgain')} ${step.explain}\n\n${t('player.tapCardGlow')}` : step.prompt;
    const hands = diagramHands(step.diagram);
    hands.S = step.hand;
    return {
      coach,
      tone,
      hands,
      trick: step.trick ?? [],
      bids: lastBids(step.auction),
      center: [step.diagram?.contract, step.diagram?.lead].filter((x): x is string => !!x),
      cardOk: (cd) => ok.some((o) => sameCard(o, cd)),
      plays: true,
      graded: true,
    };
  }
  return null; // only teach, table, bid and pickcard steps are ever placed on the table (see session.ts)
}

/**
 * The lesson table: the game's own table (green felt, seat chips, fanned hands, cards that slide into the trick) as a
 * picture, with the lesson beside it on wide screens and under it on phones. Tap the seat, card or call the lesson
 * asks for; a wrong tap shows a hint and the right answer glows. A card you play is the card that goes to the trick.
 */
function TableStage(props: {
  stepKey: number;
  step: SessionStep;
  onRecord: (ok: boolean) => void;
  onCue: (ok: boolean) => void;
  onReady: () => void;
  onClose: () => void;
  onNext: (() => void) | null;
  progress: number;
  count: number;
  sessionTitle: string;
  label: string;
}) {
  const { stepKey, step, onRecord, onCue, onReady } = props;
  const c = useTheme();
  // back closes the lesson the way the Close button does, keeping your place
  useBack(props.onClose);
  const { p } = useProgress();
  const { width, height, landscape, short } = useLayout();
  // tablets, desktops and phones held sideways: the table on the left, the lesson in a panel on the right
  const side = width >= 760 || (landscape && short);
  const insets = useSafeAreaInsets();
  // the table stays mounted from step to step; the step's own state starts afresh whenever the step changes
  const fresh = { k: stepKey, state: 'idle' as Phase, tries: 0, picked: null as string | null };
  const [st, setSt] = useState(fresh);
  const cur = st.k === stepKey ? st : fresh;
  const { state, picked } = cur;
  const sc = sceneFor(step, state, picked);
  if (!sc) return null;

  const attempt = (ok: boolean, pick: string) => {
    if (state === 'right') return;
    if (sc.graded && cur.tries === 0) onRecord(ok);
    onCue(ok);
    setSt({ k: stepKey, state: ok ? 'right' : 'wrong', tries: cur.tries + 1, picked: pick });
    if (ok) onReady();
  };

  // ---- what lies on the table
  const south = cardsOf(sc.hands.S);
  const hands = {} as Record<Seat, Card[]>;
  const faceUp: Partial<Record<Seat, boolean>> = {};
  for (const s of SEATS) {
    const cs = cardsOf(sc.hands[s]);
    if (cs) {
      hands[s] = cs;
      faceUp[s] = true;
      continue;
    }
    // a scripted step says exactly how many cards each hidden hand holds; otherwise the others hold as many as you
    // (one fewer for a seat that has already played to this trick), or a full hand while the auction is on
    const played = sc.trick.some((x) => x.seat === s) ? 1 : 0;
    const n = sc.hidden ? sc.hidden[s] ?? 0 : south ? south.length - played : Object.keys(sc.bids).length ? 13 : 0;
    hands[s] = backs(n);
    faceUp[s] = false;
  }
  // the call you made goes on the table in front of you
  const bids = sc.callOk && state === 'right' && picked ? { ...sc.bids, S: picked } : sc.bids;
  let trick = sc.trick.map((x) => ({ seat: x.seat, card: parseCard(x.card) }));
  // the card you chose goes to the trick: the next step carries on from that same card
  if (sc.plays && state === 'right' && picked) {
    const pc = parseCard(picked);
    hands.S = hands.S.filter((x) => !sameCard(x, pc));
    trick = [...trick, { seat: 'S', card: pc }];
  }
  const canTap = !!sc.cardOk && state !== 'right';
  const ringFor = (seat: Seat, cd: Card): string | undefined => {
    if (seat !== 'S' || !sc.cardOk) return undefined;
    const id = cardId(cd);
    if (state === 'wrong' && sc.cardOk(cd)) return c.cardBack;
    if (state === 'wrong' && picked === id) return c.bad;
    if (state === 'right' && !sc.plays && picked === id) return c.good;
    return undefined;
  };
  const name: Record<Seat, string> = { S: t('seat.you'), N: t('table.partner'), E: seatName('E'), W: seatName('W') };
  const seats = Object.fromEntries(SEATS.map((s) => [s, { name: name[s], avatar: s === 'S' ? p.avatar || ROBOT_AVATAR.S : ROBOT_AVATAR[s] }])) as Record<Seat, SeatInfo>;
  const center = sc.center.length ? (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.55)', borderRadius: radius.chip, paddingHorizontal: 14, paddingVertical: 6, alignItems: 'center' }}>
      {sc.center.map((line, k) => (
        <Text key={k} style={{ fontFamily: k ? font.regular : font.semibold, fontSize: size.small, color: c.tableInk }}>
          {line}
        </Text>
      ))}
    </View>
  ) : undefined;

  const table = (
    <ThemeContext.Provider value={board}>
      <View style={{ flex: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: board.table }}>
        <GameTable
          hands={hands}
          faceUp={faceUp}
          seats={seats}
          trick={trick}
          keepTrick
          vignette
          bottomInset={8}
          // a seat tapped as the trick's winner: its card gets the winner's ring
          winner={sc.seatOk && state === 'right' && trick.length === 4 ? (picked as Seat) : null}
          highlight={sc.highlight}
          bids={bids}
          center={center}
          active={canTap ? 'S' : null}
          // your chip turns navy while the table waits for your card or call, as in the game
          turn={(sc.cardOk || sc.callOk) && state !== 'right' ? 'S' : null}
          onCard={canTap ? (seat, cd) => seat === 'S' && attempt(sc.cardOk!(cd), cardId(cd)) : undefined}
          onSeat={sc.seatOk && state !== 'right' ? (s) => attempt(sc.seatOk!.includes(s), s) : undefined}
          ringFor={sc.cardOk ? ringFor : undefined}
        />
      </View>
    </ThemeContext.Provider>
  );

  // a short run of steps shows one bar per step; a long one a single bar
  const filled = stepKey + 1;
  const bars =
    props.count <= 14 ? (
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: props.count }, (_, k) => (
          <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k < filled ? c.primary : c.surfaceAlt }} />
        ))}
      </View>
    ) : (
      <Bar value={props.progress} />
    );
  const top = (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={props.onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 }}>
          <Text style={{ fontFamily: font.regular, fontSize: size.body + 2, color: c.inkSoft, marginTop: -2 }}>×</Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>{t('common.close')}</Text>
        </Pressable>
        <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>
          {filled} / {props.count}
        </Text>
      </View>
      {bars}
    </View>
  );

  // the step's own title when it has one; otherwise the lesson's name, under where you are in it
  const eyebrow = sc.title ? props.sessionTitle : props.label;
  const heading = sc.title ?? props.sessionTitle;
  const verdict = sc.tone === 'good' ? t('player.correct') : sc.tone === 'nudge' ? t('player.notQuite') : '';
  const lesson = (
    <View style={{ gap: side ? 10 : 8 }}>
      {eyebrow && side ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.brandText }}>{eyebrow}</Text> : null}
      <Text style={{ fontFamily: font.display, fontSize: side ? Math.round(size.display * 1.05) : size.title, lineHeight: side ? Math.round(size.display * 1.2) : Math.round(size.title * 1.2), letterSpacing: -0.5, color: c.ink }}>{heading}</Text>
      {verdict ? <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: sc.tone === 'good' ? c.good : c.bad }}>{verdict}</Text> : null}
      <Rich text={sc.coach} style={{ fontSize: size.body + (side ? 1 : 0), lineHeight: (size.body + (side ? 1 : 0)) * 1.5, color: c.ink }} />
      {sc.auction && sc.auction.calls.length > 3 ? <AuctionView a={sc.auction} /> : null}
      {sc.caption ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>{sc.caption}</Text> : null}
      {sc.callOk && state !== 'right' ? (
        <View style={{ marginTop: 6 }}>
          <BidBox key={`${stepKey}-${state}`} auction={sc.auction} glow={sc.glowCall} onBid={(call) => attempt(sc.callOk!.map(normCall).includes(normCall(call)), call)} />
        </View>
      ) : null}
    </View>
  );
  const go = props.onNext ? <Pill big title={t('common.continue')} onPress={props.onNext} /> : null;

  if (side)
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, flexDirection: 'row', paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16, paddingLeft: insets.left + 16 }}>
        {/* a real table's proportions: on a very wide screen it stays centred instead of pushing West and East to the edges */}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ flex: 1, width: '100%', maxWidth: Math.round(height * 1.3) }}>{table}</View>
        </View>
        <View style={{ width: Math.min(420, Math.max(320, width * 0.34)), paddingLeft: 28, paddingRight: insets.right + 28 }}>
          {top}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 28, paddingBottom: 16 }}>
            {lesson}
          </ScrollView>
          {go}
        </View>
      </View>
    );
  // phones: the table on top, the lesson in a sheet under it
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 }}>{top}</View>
      <View style={{ flex: 1, minHeight: Math.round(height * 0.5), paddingHorizontal: 10 }}>{table}</View>
      <View style={{ flexShrink: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 14, gap: 14 }}>
        <ScrollView style={{ flexGrow: 0, flexShrink: 1 }}>{lesson}</ScrollView>
        {go}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Off-table quiz                                                      */
/* ------------------------------------------------------------------ */

function FeedbackSheet({ fb, onNext, bottom }: { fb: Feedback | null; onNext: () => void; bottom: number }) {
  const c = useTheme();
  if (!fb) return null;
  // The coach answers in its own voice: what you chose, what's better, and why.
  const body = (
    <View style={{ backgroundColor: c.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderWidth: 1, borderColor: c.line, padding: 22, paddingBottom: 22 + bottom, maxHeight: '80%', width: '100%', maxWidth: space.maxContent, alignSelf: 'center' }}>
      <ScrollView>
        <Coach
          flat
          tone={fb.correct ? 'good' : 'nudge'}
          title={t(fb.correct ? 'player.correct' : 'player.notQuite')}
          text={(fb.correct ? '' : `${t('player.youChose', { picked: fb.picked, answer: fb.answer })}\n\n`) + fb.explain}
        />
      </ScrollView>
      <View style={{ marginTop: 6 }}>
        <Btn title={t('common.continue')} onPress={onNext} />
      </View>
    </View>
  );
  if (Platform.OS === 'web')
    return (
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'flex-end' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.scrim }} />
        {body}
      </View>
    );
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onNext}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim }}>{body}</View>
    </Modal>
  );
}

function QuizContext({ step, felt }: { step: SessionStep; felt?: boolean }) {
  const s = step as { hand?: string; diagram?: DealDiagram; auction?: AuctionDisplay; kind: string };
  return (
    <View>
      {/* in a skill lesson an auction with no calls yet only says you deal, which the question already says */}
      {s.auction && !(felt && s.auction.calls.every((x) => x === '?')) ? <AuctionView a={s.auction} /> : null}
      {s.diagram ? (
        <View style={{ marginVertical: 8 }}>
          <Table hands={diagramHands(s.diagram)} contract={s.diagram.contract} centerNote={s.diagram.lead} compactSides />
        </View>
      ) : null}
      {s.hand && s.kind !== 'pickcard' && felt ? (
        // skill lessons: the hand laid out exactly as on the Learn card
        <View style={{ marginTop: 24, marginBottom: 16 }}>
          <HandRow hand={s.hand} />
        </View>
      ) : s.hand && s.kind !== 'pickcard' ? (
        <View style={{ alignItems: 'center', marginVertical: 10 }}>
          <HandView hand={s.hand} />
        </View>
      ) : null}
    </View>
  );
}

function QuizStep({ step, feedback, onAnswer, felt }: { step: SessionStep; feedback: Feedback | null; onAnswer: (correct: boolean, picked: string) => void; felt?: boolean }) {
  const c = useTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const [num, setNum] = useState('');
  const prompt = (text: string) => <Rich text={text} style={{ fontFamily: font.medium, fontSize: size.heading + 1, lineHeight: 27 }} />;

  switch (step.kind) {
    case 'teach':
      return (
        <View style={{ backgroundColor: c.surface, borderRadius: radius.card, padding: 22, borderWidth: 1, borderColor: c.line }}>
          {step.title ? <Title plain={step.title} size={size.title} style={{ marginBottom: 10 }} /> : null}
          <Rich text={step.body} />
          <QuizContext step={step} felt={felt} />
        </View>
      );
    case 'mcq': {
      // short choices sit side by side: two big buttons for Open / Pass, a 2x2 grid for four
      const two = (step.choices.length === 2 || step.choices.length === 4) && step.choices.every((x) => x.length <= 14);
      return (
        <View>
          {prompt(step.prompt)}
          <QuizContext step={step} felt={felt} />
          {/* wrapping only for the grid: in a column it stops the answers stretching to full width on iOS */}
          <View style={{ flexDirection: two ? 'row' : 'column', flexWrap: two ? 'wrap' : 'nowrap', alignItems: 'stretch', gap: 10, marginTop: 12 }}>
            {step.choices.map((ch, idx) => (
              <Choice
                key={idx}
                label={ch}
                state={feedback ? (idx === step.answer ? 'right' : picked === String(idx) ? 'wrong' : 'dim') : 'idle'}
                style={two ? { width: '48%', flexGrow: 1 } : undefined}
                onPress={feedback ? undefined : () => { setPicked(String(idx)); onAnswer(idx === step.answer, ch); }}
              />
            ))}
          </View>
        </View>
      );
    }
    case 'truefalse':
      return (
        <View>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginBottom: 4 }}>{t('player.trueOrFalse')}</Text>
          {prompt(step.statement)}
          <QuizContext step={step} felt={felt} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            {[true, false].map((v) => (
              <Choice key={String(v)} label={t(v ? 'player.true' : 'player.false')} state={feedback ? (v === step.answer ? 'right' : picked === String(v) ? 'wrong' : 'dim') : 'idle'} style={{ flex: 1 }} onPress={feedback ? undefined : () => { setPicked(String(v)); onAnswer(v === step.answer, t(v ? 'player.true' : 'player.false')); }} />
            ))}
          </View>
        </View>
      );
    case 'number':
      return (
        <View>
          {prompt(step.prompt)}
          <QuizContext step={step} felt={felt} />
          <TextInput
            value={num}
            onChangeText={(v) => setNum(v.replace(/[^0-9-]/g, ''))}
            keyboardType="number-pad"
            inputMode="numeric"
            placeholder={t('player.yourAnswer')}
            placeholderTextColor={c.inkSoft}
            editable={!feedback}
            onSubmitEditing={() => num && onAnswer(Number(num) === step.answer, num)}
            style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: feedback ? (Number(num) === step.answer ? c.good : c.bad) : c.line, borderRadius: radius.card, fontSize: 28, fontFamily: font.semibold, textAlign: 'center', paddingVertical: 14, marginTop: 12, color: c.ink }}
          />
          <View style={{ marginTop: 14 }}>
            <Btn title={t('player.check')} disabled={!num || !!feedback} onPress={() => onAnswer(Number(num) === step.answer, num)} />
          </View>
        </View>
      );
    case 'bid': {
      const ok = [step.answer, ...(step.accept ?? [])].map(normCall);
      return (
        <View>
          {prompt(step.prompt)}
          {step.auction ? <AuctionView a={step.auction} /> : null}
          <View style={{ alignItems: 'center', marginVertical: 10 }}>
            <HandView hand={step.hand} />
          </View>
          {picked && feedback ? (
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ fontFamily: font.regular, color: c.inkSoft }}>{t('player.youBid')}</Text>
              <CallText call={picked} size={size.heading} />
            </View>
          ) : null}
          <BidBox auction={step.auction} result={feedback && picked ? { picked, answer: normCall(step.answer) } : undefined} onBid={(call) => { setPicked(call); onAnswer(ok.includes(normCall(call)), callText(call)); }} />
        </View>
      );
    }
    case 'pickcard': {
      const cards = parseHand(step.hand);
      const ok = [step.answer, ...(step.accept ?? [])].map(parseCard);
      return (
        <View>
          {prompt(step.prompt)}
          <QuizContext step={step} felt={felt} />
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 10, marginBottom: 8 }}>{t('player.tapCard')}</Text>
          <CardHand
            cards={cards}
            isEnabled={() => !feedback}
            ringFor={(cd) => (feedback ? (ok.some((o) => sameCard(o, cd)) ? c.good : picked === cardId(cd) ? c.bad : undefined) : undefined)}
            onPick={(cd) => { setPicked(cardId(cd)); onAnswer(ok.some((o) => sameCard(o, cd)), cardText(cd)); }}
          />
        </View>
      );
    }
  }
}
