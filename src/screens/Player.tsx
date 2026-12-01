/** Plays a Session: teach cards, questions, instant feedback and the "Not quite" sheet. Flag That style. */
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, Modal, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, useTheme } from '../ui/theme';
import { Btn, Choice, Rich, Progress as Bar, T, Title, shadow } from '../ui/kit';
import { AuctionView, BidBox, CallChip, CardHand, Diagram, HandView } from '../ui/bridge';
import { IconClose } from '../ui/icons';
import type { Session, SessionItem, SessionStep } from '../session';
import { parseHand, parseCard, cardId, sameCard, normCall, callLabel, cardLabel } from '../engine/cards';
import { buzz } from '../ui/haptics';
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
      return step.answer ? 'True' : 'False';
    case 'number':
      return String(step.answer);
    case 'bid':
      return callLabel(step.answer);
    case 'pickcard':
      return cardLabel(parseCard(step.answer));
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
  const [streak, setStreak] = useState(0);
  const answers = useRef<{ key?: string; correct: boolean }[]>([]);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const item: SessionItem = session.items[i];
  const step = item.step;
  const questionsTotal = useMemo(() => session.items.filter((x) => x.step.kind !== 'teach').length, [session]);
  const answeredCount = answers.current.length;
  const correctCount = answers.current.filter((a) => a.correct).length;

  const submit = (correct: boolean, picked: string) => {
    if (fb) return;
    buzz(correct ? 'right' : 'wrong', p.haptics);
    answers.current.push({ key: item.key, correct });
    setStreak((s) => (correct ? s + 1 : 0));
    setFb({ correct, picked, answer: answerText(step), explain: 'explain' in step ? step.explain : '' });
  };

  const next = () => {
    setFb(null);
    if (i + 1 >= session.items.length) {
      const a = answers.current;
      onDone({ correct: a.filter((x) => x.correct).length, total: a.length, answers: a });
      return;
    }
    setI(i + 1);
    scroller.current?.scrollTo({ y: 0, animated: false });
  };

  const progress = (i + (fb || step.kind === 'teach' ? 1 : 0)) / session.items.length;
  const sub = streak >= 2 ? { text: `${streak}x streak`, color: c.goldText } : answeredCount ? { text: `${correctCount} correct`, color: c.good } : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <Bar value={progress} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <Pressable onPress={() => { const a = answers.current; onExit({ correct: a.filter((x) => x.correct).length, total: a.length, answers: a }); }} accessibilityLabel="Close" style={{ padding: 8, width: 44 }}>
          <IconClose color={c.muted} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 18, color: c.ink }}>
            {questionsTotal ? `${Math.min(answeredCount + (fb ? 0 : step.kind === 'teach' ? 0 : 1), questionsTotal)} / ${questionsTotal}` : session.title}
          </Text>
          {sub ? <Text style={{ fontFamily: font.medium, fontSize: 14, color: sub.color }}>{sub.text}</Text> : <Text style={{ fontFamily: font.medium, fontSize: 14, color: c.muted }}>{session.title}</Text>}
        </View>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView ref={scroller} contentContainerStyle={{ padding: 16, paddingBottom: 180, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <Text style={{ fontFamily: font.semibold, fontSize: 13, letterSpacing: 1.6, color: item.tag || step.kind !== 'teach' ? c.goldText : c.muted, textTransform: 'uppercase', marginBottom: 8 }}>
          {item.tag ?? (step.kind === 'teach' ? 'New idea' : 'Your turn')}
        </Text>
        <StepView key={i} step={step} feedback={fb} onAnswer={submit} />
      </ScrollView>
      {step.kind === 'teach' && !fb ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 16 + insets.bottom, backgroundColor: c.bg }}>
          <View style={{ maxWidth: 528, width: '100%', alignSelf: 'center' }}>
            <Btn title="Continue" onPress={next} />
          </View>
        </View>
      ) : null}
      <FeedbackSheet fb={fb} onNext={next} bottom={insets.bottom} />
    </View>
  );
}

function FeedbackSheet({ fb, onNext, bottom }: { fb: Feedback | null; onNext: () => void; bottom: number }) {
  const c = useTheme();
  if (!fb) return null;
  const body = (
    <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 20 + bottom, maxHeight: '80%', width: '100%', maxWidth: 560, alignSelf: 'center' }}>
      <ScrollView>
        <Text style={{ fontFamily: font.serif, fontSize: 26, color: fb.correct ? c.good : c.ink, marginBottom: 10 }}>{fb.correct ? 'Nice.' : 'Not quite'}</Text>
        {!fb.correct ? (
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
            <View style={{ flex: 1, backgroundColor: c.bg, borderRadius: 10, padding: 10, borderWidth: 2, borderColor: c.bad }}>
              <Text style={{ fontFamily: font.regular, color: c.muted, fontSize: 15 }}>You picked</Text>
              <Rich text={fb.picked} style={{ fontFamily: font.bold, fontSize: 19 }} />
            </View>
            <View style={{ flex: 1, backgroundColor: c.bg, borderRadius: 10, padding: 10, borderWidth: 2, borderColor: c.good }}>
              <Text style={{ fontFamily: font.regular, color: c.muted, fontSize: 15 }}>The answer was</Text>
              <Rich text={fb.answer} style={{ fontFamily: font.bold, fontSize: 19 }} />
            </View>
          </View>
        ) : null}
        {fb.explain ? <Rich text={fb.explain} style={{ fontSize: 17, lineHeight: 25 }} /> : null}
      </ScrollView>
      <View style={{ marginTop: 16 }}>
        <Btn title={fb.correct ? 'Continue' : 'Got it'} kind={fb.correct ? 'green' : 'gold'} onPress={onNext} />
      </View>
    </View>
  );
  if (Platform.OS === 'web')
    return (
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'flex-end' }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: fb.correct ? 'transparent' : c.scrim }} />
        {body}
      </View>
    );
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onNext}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: fb.correct ? 'transparent' : c.scrim }}>{body}</View>
    </Modal>
  );
}

function Context({ step }: { step: SessionStep }) {
  const s = step as { hand?: string; diagram?: import('../content/types').DealDiagram; auction?: import('../content/types').AuctionDisplay; kind: string };
  return (
    <View>
      {s.auction ? <AuctionView a={s.auction} /> : null}
      {s.diagram ? <Diagram d={s.diagram} /> : null}
      {s.hand && s.kind !== 'pickcard' ? (
        <View style={{ alignItems: 'center', marginVertical: 10 }}>
          <HandView hand={s.hand} />
        </View>
      ) : null}
    </View>
  );
}

function StepView({ step, feedback, onAnswer }: { step: SessionStep; feedback: Feedback | null; onAnswer: (correct: boolean, picked: string) => void }) {
  const c = useTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const [num, setNum] = useState('');

  switch (step.kind) {
    case 'teach':
      return (
        <View style={[{ backgroundColor: c.surface, borderRadius: 18, padding: 20 }, shadow(c.dark)]}>
          {step.title ? <Title plain={step.title} size={24} style={{ marginBottom: 10 }} /> : null}
          <Rich text={step.body} />
          <Context step={step} />
          {step.tip ? (
            <View style={{ backgroundColor: c.surface2, borderLeftWidth: 4, borderLeftColor: c.gold, borderRadius: 8, padding: 12, marginTop: 12 }}>
              <Rich text={step.tip} style={{ fontSize: 16 }} />
            </View>
          ) : null}
        </View>
      );
    case 'mcq': {
      const two = step.choices.length === 4 && step.choices.every((x) => x.length <= 14);
      return (
        <View>
          <Rich text={step.prompt} style={{ fontFamily: font.semibold, fontSize: 19 }} />
          <Context step={step} />
          <View style={{ flexDirection: two ? 'row' : 'column', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
            {step.choices.map((ch, idx) => {
              const state = feedback ? (idx === step.answer ? 'right' : picked === String(idx) ? 'wrong' : 'dim') : 'idle';
              return (
                <Choice
                  key={idx}
                  label={ch}
                  state={state}
                  style={two ? { width: '48%', flexGrow: 1 } : undefined}
                  onPress={feedback ? undefined : () => { setPicked(String(idx)); onAnswer(idx === step.answer, ch); }}
                />
              );
            })}
          </View>
        </View>
      );
    }
    case 'truefalse':
      return (
        <View>
          <Text style={{ fontFamily: font.semibold, fontSize: 13, letterSpacing: 1.6, color: c.muted, textTransform: 'uppercase' }}>True or false?</Text>
          <Rich text={step.statement} style={{ fontFamily: font.semibold, fontSize: 19, marginTop: 4 }} />
          <Context step={step} />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
            {[true, false].map((v) => {
              const state = feedback ? (v === step.answer ? 'right' : picked === String(v) ? 'wrong' : 'dim') : 'idle';
              return <Choice key={String(v)} label={v ? 'True' : 'False'} state={state} style={{ flex: 1 }} onPress={feedback ? undefined : () => { setPicked(String(v)); onAnswer(v === step.answer, v ? 'True' : 'False'); }} />;
            })}
          </View>
        </View>
      );
    case 'number':
      return (
        <View>
          <Rich text={step.prompt} style={{ fontFamily: font.semibold, fontSize: 19 }} />
          <Context step={step} />
          <TextInput
            value={num}
            onChangeText={(t) => setNum(t.replace(/[^0-9-]/g, ''))}
            keyboardType="number-pad"
            inputMode="numeric"
            placeholder="Type a number..."
            placeholderTextColor={c.muted}
            editable={!feedback}
            onSubmitEditing={() => num && onAnswer(Number(num) === step.answer, num)}
            style={{ backgroundColor: c.surface, borderWidth: 2, borderColor: feedback ? (Number(num) === step.answer ? c.good : c.bad) : c.ink, borderRadius: 12, fontSize: 26, fontFamily: font.bold, textAlign: 'center', paddingVertical: 12, marginTop: 10, color: c.ink }}
          />
          <View style={{ marginTop: 14 }}>
            <Btn title="Submit" disabled={!num || !!feedback} onPress={() => onAnswer(Number(num) === step.answer, num)} />
          </View>
        </View>
      );
    case 'bid': {
      const ok = [step.answer, ...(step.accept ?? [])].map(normCall);
      return (
        <View>
          <Rich text={step.prompt} style={{ fontFamily: font.semibold, fontSize: 19 }} />
          {step.auction ? <AuctionView a={step.auction} /> : null}
          <View style={{ alignItems: 'center', marginVertical: 8 }}>
            <HandView hand={step.hand} />
          </View>
          {picked && feedback ? (
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, alignItems: 'center' }}>
              <Text style={{ fontFamily: font.medium, color: c.muted }}>You bid</Text>
              <CallChip call={picked} />
            </View>
          ) : null}
          <BidBox
            auction={step.auction}
            result={feedback && picked ? { picked, answer: normCall(step.answer) } : undefined}
            onBid={(call) => { setPicked(call); onAnswer(ok.includes(normCall(call)), callLabel(call)); }}
          />
        </View>
      );
    }
    case 'pickcard': {
      const cards = parseHand(step.hand);
      const ok = [step.answer, ...(step.accept ?? [])].map(parseCard);
      return (
        <View>
          <Rich text={step.prompt} style={{ fontFamily: font.semibold, fontSize: 19 }} />
          <Context step={step} />
          <Text style={{ fontFamily: font.semibold, fontSize: 13, letterSpacing: 1.4, color: c.muted, textTransform: 'uppercase', textAlign: 'center', marginTop: 10, marginBottom: 8 }}>Tap a card</Text>
          <View style={[{ backgroundColor: c.felt, borderRadius: 16, padding: 14 }, shadow(c.dark)]}>
            <CardHand
              cards={cards}
              isEnabled={() => !feedback}
              ringFor={(cd) => (feedback ? (ok.some((o) => sameCard(o, cd)) ? c.good : picked === cardId(cd) ? c.bad : undefined) : undefined)}
              onPick={(cd) => { setPicked(cardId(cd)); onAnswer(ok.some((o) => sameCard(o, cd)), cardLabel(cd)); }}
            />
          </View>
        </View>
      );
    }
  }
  return <T>Unknown step</T>;
}
