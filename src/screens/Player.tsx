/**
 * Plays a Session.
 * - Items marked onTable are taught in-seat: a coach talks you through it at the card table. Wrong taps get a hint
 *   and the right answer glows; you can't fail, you just learn.
 * - Everything else is a quiz, off the table, with a feedback sheet.
 */
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Modal, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, size, space, useTheme } from '../ui/theme';
import { Header } from '../ui/Header';
import { Coach, type CoachTone } from '../ui/Coach';
import { Btn, Choice, Rich, Progress as Bar, Title } from '../ui/kit';
import { AuctionView, BidBox, CallText, CardHand, HandView } from '../ui/bridge';
import { Table, cardIn } from '../ui/Table';
import type { Session, SessionItem, SessionStep } from '../session';
import type { AuctionDisplay, DealDiagram, TableStep, Seat } from '../content/types';
import { parseHand, parseCard, cardId, sameCard, normCall, nextSeat, SEATS, type Card } from '../engine/cards';
import { t, callText, cardText } from '../i18n';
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

export function Player({ session, onExit, onDone }: { session: Session; onExit: (partial: SessionResult) => void; onDone: (r: SessionResult) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { p } = useProgress();
  const [i, setI] = useState(0);
  const [fb, setFb] = useState<Feedback | null>(null);
  const [ready, setReady] = useState(false); // table step: may continue
  const answers = useRef<{ key?: string; correct: boolean }[]>([]);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const item: SessionItem = session.items[i];
  const step = item.step;
  const quizTotal = useMemo(() => session.items.filter((x) => !x.onTable && x.step.kind !== 'teach').length, [session]);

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
    scroller.current?.scrollTo({ y: 0, animated: false });
  };


  const onTable = !!item.onTable;
  const tableNeedsAction = onTable && (step.kind === 'bid' || step.kind === 'pickcard' || (step.kind === 'table' && !!step.expect));
  const showContinue = (step.kind === 'teach' || (onTable && (!tableNeedsAction || ready))) && !fb;
  const progress = (i + (showContinue || fb ? 1 : 0)) / session.items.length;
  const answeredQuiz = answers.current.length;
  const headerSub = onTable ? t('player.atTable') : quizTotal ? t('player.answered', { n: answeredQuiz, total: quizTotal }) : '';

  return (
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
      <ScrollView ref={scroller} contentContainerStyle={{ padding: 16, paddingBottom: 200, maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>
        {onTable ? (
          <TableStage key={i} step={step} onRecord={record} onCue={(ok) => cue(ok ? 'right' : 'wrong', p)} onReady={() => setReady(true)} />
        ) : (
          <>
            {item.tag || step.kind !== 'teach' ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.accent, marginBottom: 8 }}>{item.tag ?? t('player.question')}</Text> : null}
            <QuizStep key={i} step={step} feedback={fb} onAnswer={submitQuiz} />
          </>
        )}
      </ScrollView>
      {showContinue ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 16 + insets.bottom, backgroundColor: c.bg }}>
          <View style={{ maxWidth: space.maxContent - 32, width: '100%', alignSelf: 'center' }}>
            <Btn title={t('common.continue')} onPress={next} />
          </View>
        </View>
      ) : null}
      <FeedbackSheet fb={fb} onNext={next} bottom={insets.bottom} />
    </View>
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

const TONE: Record<'idle' | 'wrong' | 'right', CoachTone> = { idle: 'neutral', wrong: 'nudge', right: 'good' };

function TableStage({ step, onRecord, onCue, onReady }: { step: SessionStep; onRecord: (ok: boolean) => void; onCue: (ok: boolean) => void; onReady: () => void }) {
  const c = useTheme();
  const [state, setState] = useState<'idle' | 'wrong' | 'right'>('idle');
  const [tries, setTries] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  const attempt = (ok: boolean, pick: string, graded: boolean) => {
    if (state === 'right') return;
    setPicked(pick);
    if (graded && tries === 0) onRecord(ok);
    onCue(ok);
    setTries((n) => n + 1);
    if (ok) {
      setState('right');
      onReady();
    } else setState('wrong');
  };

  // ---- teach: the coach explains with the table as the picture
  if (step.kind === 'teach') {
    const a = step.auction;
    return (
      <View>
        <Coach title={step.title} text={step.body + (step.tip ? `\n\n**${t('player.remember')}** ${step.tip}` : '')} />
        <Table hands={diagramHands(step.diagram, step.hand)} bids={lastBids(a)} contract={step.diagram?.contract} centerNote={step.diagram?.lead} compactSides />
        {a && a.calls.length > 3 ? <AuctionView a={a} /> : null}
        {step.diagram?.caption ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 8 }}>{step.diagram.caption}</Text> : null}
      </View>
    );
  }

  // ---- scripted table moment
  if (step.kind === 'table') {
    const ts = step as TableStep;
    const exp = ts.expect;
    const glowSeats = state === 'wrong' && exp?.type === 'seat' ? exp.seats : ts.highlight;
    const coach = state === 'right' ? ts.after ?? t('player.thatsIt') : state === 'wrong' ? ts.hint ?? t('player.glowing') : ts.coach;
    return (
      <View>
        <Coach text={coach} tone={TONE[state]} />
        <Table
          hands={ts.hands}
          hidden={ts.hidden}
          trick={ts.trick}
          bids={ts.bids}
          contract={ts.contract}
          highlight={glowSeats}
          onSeat={exp?.type === 'seat' ? (s) => attempt(exp.seats.includes(s), s, false) : undefined}
          onCard={exp?.type === 'card' ? (_s, cd) => attempt(cardIn(exp.cards, cd), cardId(cd), false) : undefined}
          isEnabled={exp?.type === 'card' ? () => state !== 'right' : () => false}
          ringFor={(_s, cd) => (exp?.type === 'card' && (state === 'wrong' || state === 'right') && cardIn(exp.cards, cd) ? c.accent : picked === cardId(cd) && state === 'wrong' ? c.bad : undefined)}
          compactSides
        />
        {exp?.type === 'bid' ? (
          <View style={{ marginTop: 14 }}>
            <BidBox key={state} onBid={(call) => attempt(exp.calls.map(normCall).includes(normCall(call)), call, false)} glow={state === 'wrong' ? normCall(exp.calls[0]) : undefined} />
          </View>
        ) : null}
      </View>
    );
  }

  // ---- make a call, in your seat
  if (step.kind === 'bid') {
    const ok = [step.answer, ...(step.accept ?? [])].map(normCall);
    const coach = state === 'right' ? `**${callText(picked!)}.** ${step.explain}` : state === 'wrong' ? `${t('player.lookAgain')} ${step.explain}\n\n${t('player.tapCall')}` : step.prompt;
    return (
      <View>
        <Coach text={coach} tone={TONE[state]} />
        <Table hands={{ S: step.hand }} hidden={{ N: 13, E: 13, W: 13 }} bids={lastBids(step.auction)} />
        {step.auction && step.auction.calls.length > 3 ? <AuctionView a={step.auction} /> : null}
        {state !== 'right' ? (
          <View style={{ marginTop: 14 }}>
            <BidBox key={state} auction={step.auction} glow={state === 'wrong' ? normCall(step.answer) : undefined} onBid={(call) => attempt(ok.includes(normCall(call)), call, true)} />
          </View>
        ) : null}
      </View>
    );
  }

  // ---- play a card, in your seat
  if (step.kind === 'pickcard') {
    const ok = [step.answer, ...(step.accept ?? [])].map(parseCard);
    const isOk = (cd: Card) => ok.some((o) => sameCard(o, cd));
    const hands = diagramHands(step.diagram);
    hands.S = step.hand;
    const coach = state === 'right' ? `**${cardText(parseCard(picked!))}.** ${step.explain}` : state === 'wrong' ? `${t('player.lookAgain')} ${step.explain}\n\n${t('player.tapCardGlow')}` : step.prompt;
    return (
      <View>
        <Coach text={coach} tone={TONE[state]} />
        <Table
          hands={hands}
          contract={step.diagram?.contract}
          centerNote={step.diagram?.lead}
          bids={lastBids(step.auction)}
          onCard={(seat, cd) => seat === 'S' && attempt(isOk(cd), cardId(cd), true)}
          isEnabled={(seat) => seat === 'S' && state !== 'right'}
          ringFor={(seat, cd) => (seat === 'S' && state !== 'idle' && isOk(cd) ? (state === 'right' ? c.good : c.accent) : seat === 'S' && state === 'wrong' && picked === cardId(cd) ? c.bad : undefined)}
          compactSides
        />
      </View>
    );
  }
  return null; // only teach, table, bid and pickcard steps are ever placed on the table (see session.ts)
}

/* ------------------------------------------------------------------ */
/* Off-table quiz                                                      */
/* ------------------------------------------------------------------ */

function FeedbackSheet({ fb, onNext, bottom }: { fb: Feedback | null; onNext: () => void; bottom: number }) {
  const c = useTheme();
  if (!fb) return null;
  // The coach answers in its own voice: what you chose, what's better, and why.
  const body = (
    <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: 22 + bottom, maxHeight: '80%', width: '100%', maxWidth: space.maxContent, alignSelf: 'center' }}>
      <ScrollView>
        <Coach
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

function QuizContext({ step }: { step: SessionStep }) {
  const s = step as { hand?: string; diagram?: DealDiagram; auction?: AuctionDisplay; kind: string };
  return (
    <View>
      {s.auction ? <AuctionView a={s.auction} /> : null}
      {s.diagram ? (
        <View style={{ marginVertical: 8 }}>
          <Table hands={diagramHands(s.diagram)} contract={s.diagram.contract} centerNote={s.diagram.lead} compactSides />
        </View>
      ) : null}
      {s.hand && s.kind !== 'pickcard' ? (
        <View style={{ alignItems: 'center', marginVertical: 10 }}>
          <HandView hand={s.hand} />
        </View>
      ) : null}
    </View>
  );
}

function QuizStep({ step, feedback, onAnswer }: { step: SessionStep; feedback: Feedback | null; onAnswer: (correct: boolean, picked: string) => void }) {
  const c = useTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const [num, setNum] = useState('');
  const prompt = (text: string) => <Rich text={text} style={{ fontFamily: font.medium, fontSize: size.heading + 1, lineHeight: 27 }} />;

  switch (step.kind) {
    case 'teach':
      return (
        <View style={{ backgroundColor: c.surface, borderRadius: 22, padding: 22, borderWidth: 1, borderColor: c.line }}>
          {step.title ? <Title plain={step.title} size={size.title} style={{ marginBottom: 10 }} /> : null}
          <Rich text={step.body} />
          <QuizContext step={step} />
        </View>
      );
    case 'mcq': {
      const two = step.choices.length === 4 && step.choices.every((x) => x.length <= 14);
      return (
        <View>
          {prompt(step.prompt)}
          <QuizContext step={step} />
          <View style={{ flexDirection: two ? 'row' : 'column', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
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
          <QuizContext step={step} />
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
          <QuizContext step={step} />
          <TextInput
            value={num}
            onChangeText={(v) => setNum(v.replace(/[^0-9-]/g, ''))}
            keyboardType="number-pad"
            inputMode="numeric"
            placeholder={t('player.yourAnswer')}
            placeholderTextColor={c.inkSoft}
            editable={!feedback}
            onSubmitEditing={() => num && onAnswer(Number(num) === step.answer, num)}
            style={{ backgroundColor: c.surface, borderWidth: 1.5, borderColor: feedback ? (Number(num) === step.answer ? c.good : c.bad) : c.line, borderRadius: 16, fontSize: 28, fontFamily: font.semibold, textAlign: 'center', paddingVertical: 14, marginTop: 12, color: c.ink }}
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
          <QuizContext step={step} />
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
