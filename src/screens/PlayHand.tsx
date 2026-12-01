/**
 * Play the computer (and pass-and-play with friends on one device).
 * You are declarer in the South seat and also play dummy (North). Robots defend unless friends take East or West.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, Rich } from '../ui/kit';
import { font, radius, size, useTheme } from '../ui/theme';
import { Table, SEAT_NAME } from '../ui/Table';
import { FanHand } from '../ui/bridge';
import { IconClose } from '../ui/icons';
import { dealUntil, hcp, SUITS, SUIT_SYMBOL, type Card as C, type Seat, type Deal, type Strain, sameCard } from '../engine/cards';
import { chooseContract } from '../engine/bidding';
import { newPlay, playCard, botCard, legalCards, isOver, type PlayState } from '../engine/play';
import { duplicateScore } from '../engine/scoring';
import { liveCount, tipFor, type Decision } from '../engine/coach';
import { challengeUrl, type Challenge } from '../engine/challenge';
import { addXp, useProgress } from '../progress';
import { cue } from '../ui/feedback';
import { Debrief } from './Debrief';

export interface PlaySetup {
  deal: Deal;
  level: number;
  strain: Strain;
  /** set when this deal came from a friend's challenge link */
  challenge?: Challenge;
}

export function randomSetup(): PlaySetup {
  const deal = dealUntil(Math.random, (d) => hcp(d.N) + hcp(d.S) >= 22 && hcp(d.S) >= hcp(d.N))!;
  const c = chooseContract(deal.N, deal.S);
  return { deal, level: c.level, strain: c.strain };
}

/** Which person controls a seat. Declarer runs South and dummy. */
const personOf = (s: Seat) => (s === 'N' || s === 'S' ? 'S' : s);

export function PlayHand({ onExit, initial, people = [] }: { onExit: () => void; initial?: PlaySetup; people?: Seat[] }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { p, update } = useProgress();
  const [setup, setSetup] = useState<PlaySetup>(() => initial ?? randomSetup());
  const [st, setSt] = useState<PlayState>(() => newPlay(setup.deal, setup.strain, 'S'));
  const [phase, setPhase] = useState<'play' | 'done' | 'debrief'>('play');
  const [planSeen, setPlanSeen] = useState(false);
  const [pause, setPause] = useState(false);
  const [cover, setCover] = useState<Seat | null>(null);
  const lastPerson = useRef<string>('S');
  const decisions = useRef<Decision[]>([]);
  const shownTricks = useRef(0);
  const recorded = useRef(false);
  const humans: Seat[] = ['S', 'N', ...people];
  const need = setup.level + 6;
  const over = isOver(st);
  const dummyDown = st.tricks.length > 0 || st.trick.length > 0;
  const count = liveCount(st, setup.level);

  // robots play; pass-and-play hands the device over between people
  useEffect(() => {
    if (phase !== 'play' || over) return;
    if (st.trick.length === 0 && st.tricks.length > shownTricks.current) {
      // pause once on each finished trick so everyone can see who won it
      shownTricks.current = st.tricks.length;
      setPause(true);
      setTimeout(() => setPause(false), 1100);
      return;
    }
    if (pause || cover) return;
    if (humans.includes(st.turn)) {
      const person = personOf(st.turn);
      if (people.length && person !== lastPerson.current) setCover(st.turn);
      return;
    }
    const t = setTimeout(() => setSt((s) => playCard(s, botCard(s))), 600);
    return () => clearTimeout(t);
  }, [st, pause, phase, cover]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!over || recorded.current) return;
    recorded.current = true;
    const made = st.declarerTricks >= need;
    cue(made ? 'complete' : 'wrong', p);
    update((x) => addXp({ ...x, hands: { played: x.hands.played + 1, made: x.hands.made + (made ? 1 : 0) } }, made ? 20 : 8));
    setPhase('done');
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const planning = dummyDown && st.tricks.length === 0 && !planSeen;
  const myTurn = phase === 'play' && !pause && !cover && !planning && humans.includes(st.turn) && !over;
  const legal = myTurn ? legalCards(st.hands[st.turn], st.trick) : [];
  const play = (seat: Seat, card: C) => {
    if (!myTurn || seat !== st.turn || !legal.some((l) => sameCard(l, card))) return;
    cue('card', p);
    if (seat === 'S' || seat === 'N') decisions.current.push({ before: st, card });
    lastPerson.current = personOf(seat);
    setSt((s) => playCard(s, card));
  };

  const restart = (next: PlaySetup) => {
    setSetup(next);
    setSt(newPlay(next.deal, next.strain, 'S'));
    decisions.current = [];
    shownTricks.current = 0;
    recorded.current = false;
    lastPerson.current = 'S';
    setPause(false);
    setCover(null);
    setPlanSeen(false);
    setPhase('play');
  };

  const tip = myTurn && p.tips && (st.turn === 'S' || st.turn === 'N') ? tipFor(st) : null;
  const showTrick = st.trick.length ? st.trick : pause && st.tricks.length ? st.tricks[st.tricks.length - 1].cards : [];
  const lastWinner = pause && st.tricks.length ? st.tricks[st.tricks.length - 1].winner : null;
  const activeDefender = myTurn && (st.turn === 'E' || st.turn === 'W') ? st.turn : null;
  const strainLabel = setup.strain === 'NT' ? 'NT' : SUIT_SYMBOL[setup.strain];
  const red = setup.strain === 'H' || setup.strain === 'D';

  if (phase === 'debrief') return <Debrief setup={setup} final={st} decisions={decisions.current} onBack={() => setPhase('done')} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, maxWidth: 600, width: '100%', alignSelf: 'center' }}>
        <Pressable onPress={onExit} style={{ padding: 10 }} accessibilityLabel="Close">
          <IconClose color={c.inkSoft} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>
            {setup.level}
            <Text style={{ color: red ? c.heart : c.ink }}>{strainLabel}</Text> by You
          </Text>
          {setup.challenge ? <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.accent }}>Challenge from {setup.challenge.name ?? 'a friend'}</Text> : null}
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 + insets.bottom, maxWidth: 600, width: '100%', alignSelf: 'center' }}>
        {/* declarer's counts would leak partner's shape to a defender in pass and play */}
        {!cover && !activeDefender && !(people.length && (st.turn === 'E' || st.turn === 'W')) ? <CountBar won={count.won} lost={count.lost} need={need} trumpsOut={count.trumpsOut} outBySuit={count.outBySuit} /> : null}

        {tip ? (
          <View style={{ backgroundColor: c.accentSoft, borderRadius: 16, padding: 12, marginBottom: 10 }}>
            <Rich text={tip} style={{ fontSize: size.small }} />
          </View>
        ) : null}

        {cover ? (
          <Card pad={24} style={{ alignItems: 'center', marginVertical: 20 }}>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, textAlign: 'center' }}>Pass to {cover === 'S' || cover === 'N' ? 'declarer' : SEAT_NAME[cover]}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, textAlign: 'center', marginVertical: 12 }}>Everyone else, look away. Cards stay hidden until the right player taps.</Text>
            <Btn title={`I'm ${cover === 'S' || cover === 'N' ? 'declarer' : SEAT_NAME[cover]}, show my cards`} onPress={() => { lastPerson.current = personOf(cover); setCover(null); }} />
          </Card>
        ) : (
          <Table
            hands={{ S: activeDefender ? undefined : st.hands.S, N: dummyDown ? st.hands.N : undefined }}
            hidden={{ E: st.hands.E.length, W: st.hands.W.length, N: dummyDown ? 0 : st.hands.N.length, S: activeDefender ? st.hands.S.length : 0 }}
            trick={showTrick.map((t) => ({ seat: t.seat, card: t.card }))}
            winner={lastWinner}
            turn={phase === 'play' && !over && !pause ? st.turn : undefined}
            compactSides
            viewer={activeDefender ?? 'S'}
            onCard={play}
            isEnabled={(seat, cd) => myTurn && seat === st.turn && legal.some((l) => sameCard(l, cd))}
            isDimmed={(seat, cd) => myTurn && seat === st.turn && !legal.some((l) => sameCard(l, cd))}
            contract={!showTrick.length ? `${setup.level}${strainLabel}` : undefined}
          />
        )}

        {activeDefender ? (
          <View style={{ marginTop: 10 }}>
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{SEAT_NAME[activeDefender]}'s hand</Text>
            <FanHand cards={st.hands[activeDefender]} onPick={(cd) => play(activeDefender, cd)} isEnabled={(cd) => legal.some((l) => sameCard(l, cd))} isDimmed={(cd) => !legal.some((l) => sameCard(l, cd))} />
          </View>
        ) : null}

        {phase === 'play' && !over && !cover && !planning ? (
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 12 }}>
            {pause ? `${SEAT_NAME[lastWinner ?? 'S']} wins the trick` : myTurn ? `Your turn: play from ${st.turn === 'N' ? 'dummy (North)' : st.turn === 'S' ? 'your hand' : SEAT_NAME[st.turn]}` : `${SEAT_NAME[st.turn]} is thinking...`}
          </Text>
        ) : null}

        {phase === 'play' && dummyDown && st.tricks.length === 0 && !planSeen ? <PlanCard setup={setup} onStart={() => setPlanSeen(true)} /> : null}
        {phase === 'done' ? (
          <DoneCard
            setup={setup}
            final={st}
            name={p.name}
            onDebrief={() => setPhase('debrief')}
            onReplay={() => restart(setup)}
            onNew={() => restart(randomSetup())}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

function CountBar({ won, lost, need, trumpsOut, outBySuit }: { won: number; lost: number; need: number; trumpsOut: number | null; outBySuit: Record<string, number> }) {
  const c = useTheme();
  const toGo = Math.max(0, need - won);
  const chip = (label: string, value: string, tone?: string) => (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={{ fontFamily: font.number, fontSize: size.title, color: tone ?? c.ink }}>{value}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>{label}</Text>
    </View>
  );
  return (
    <Card pad={12} style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row' }}>
        {chip('Won', String(won), c.good)}
        {chip('Lost', String(lost), lost > 13 - need ? c.bad : c.ink)}
        {chip(toGo ? 'Still need' : 'Made!', toGo ? String(toGo) : '✓', toGo ? c.primary : c.good)}
        {trumpsOut !== null ? chip('Trumps out', String(trumpsOut), trumpsOut ? c.accent : c.good) : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 8 }}>
        <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>Opponents still hold:</Text>
        {SUITS.map((s) => (
          <Text key={s} style={{ fontFamily: font.medium, fontSize: size.tiny, color: s === 'H' || s === 'D' ? c.heart : c.ink }}>
            {SUIT_SYMBOL[s]} {outBySuit[s]}
          </Text>
        ))}
      </View>
    </Card>
  );
}

function sureWinners(n: C[], s: C[]) {
  return SUITS.map((suit) => {
    const ours = [...n, ...s].filter((x) => x.suit === suit).map((x) => x.rank);
    let top = 0;
    for (let r = 14; r >= 2 && ours.includes(r); r--) top++;
    return Math.min(top, Math.max(n.filter((x) => x.suit === suit).length, s.filter((x) => x.suit === suit).length));
  });
}

function PlanCard({ setup, onStart }: { setup: PlaySetup; onStart: () => void }) {
  const c = useTheme();
  const need = setup.level + 6;
  const w = useMemo(() => sureWinners(setup.deal.N, setup.deal.S), [setup]);
  const total = w.reduce((a, b) => a + b, 0);
  return (
    <Card style={{ marginTop: 14 }} pad={18}>
      <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>Plan before trick one</Text>
      <Rich
        text={`West has led and dummy is down. Before you play a card, count.\n\nYou need **${need} tricks**. Sure winners (top cards you can cash right now): **${total}** (${SUITS.map((s, i) => `${SUIT_SYMBOL[s]} ${w[i]}`).join(', ')}). ${total >= need ? 'Enough on top: take them safely and don\u2019t give the lead away needlessly.' : `You need ${need - total} more. Look for a long suit to set up, a finesse, or ${setup.strain === 'NT' ? 'a suit to establish' : 'losers you can ruff in dummy'}.`}`}
        style={{ fontSize: size.small, marginTop: 6 }}
      />
      <View style={{ marginTop: 14 }}>
        <Btn title="I have a plan" onPress={onStart} />
      </View>
    </Card>
  );
}

function DoneCard({ setup, final, name, onDebrief, onReplay, onNew }: { setup: PlaySetup; final: PlayState; name: string; onDebrief: () => void; onReplay: () => void; onNew: () => void }) {
  const c = useTheme();
  const need = setup.level + 6;
  const made = final.declarerTricks >= need;
  const score = duplicateScore({ level: setup.level, strain: setup.strain, doubled: 0 }, final.declarerTricks, false);
  const ch = setup.challenge;
  const share = async (reply: boolean) => {
    const url = challengeUrl(
      reply && ch
        ? { ...ch, reply: { tricks: final.declarerTricks, name } }
        : { deal: setup.deal, level: setup.level, strain: setup.strain, tricks: final.declarerTricks, name },
    );
    const msg = reply
      ? `I took ${final.declarerTricks} tricks on your Bridge That deal. Here's how we compare: ${url}`
      : `I took ${final.declarerTricks} tricks in ${setup.level}${setup.strain === 'NT' ? 'NT' : SUIT_SYMBOL[setup.strain]} on this deal. Can you beat me? ${url}`;
    try {
      await Share.share({ message: msg });
    } catch {
      /* cancelled */
    }
  };
  return (
    <Card style={{ marginTop: 14 }} pad={20}>
      <Text style={{ fontFamily: font.display, fontSize: size.title, color: made ? c.good : c.ink }}>
        {made ? (final.declarerTricks > need ? `Made, plus ${final.declarerTricks - need}` : 'Contract made') : `Down ${need - final.declarerTricks}`}
      </Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginTop: 4 }}>
        {final.declarerTricks} tricks {'·'} score {score > 0 ? '+' : ''}
        {score} (not vulnerable)
      </Text>
      {ch ? (
        <View style={{ backgroundColor: c.surfaceAlt, borderRadius: radius.small, padding: 12, marginTop: 12 }}>
          <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.ink }}>
            {ch.name ?? 'Your friend'} took {ch.tricks}. You took {final.declarerTricks}.{' '}
            {final.declarerTricks > ch.tricks ? 'You win this deal!' : final.declarerTricks === ch.tricks ? 'A tie.' : `${ch.name ?? 'They'} win${ch.name ? 's' : ''} this one.`}
          </Text>
        </View>
      ) : null}
      <View style={{ gap: 10, marginTop: 16 }}>
        <Btn title="Debrief with the coach" onPress={onDebrief} />
        {ch ? <Btn title="Send your result back" kind="secondary" onPress={() => share(true)} /> : <Btn title="Challenge a friend" kind="secondary" onPress={() => share(false)} />}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn title="Play it again" kind="ghost" small onPress={onReplay} style={{ flex: 1 }} />
          <Btn title="New deal" kind="ghost" small onPress={onNew} style={{ flex: 1 }} />
        </View>
      </View>
    </Card>
  );
}

