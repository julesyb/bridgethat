/**
 * Play the computer (and pass-and-play with friends on one device).
 * You are declarer in the South seat and also play dummy (North). Robots defend unless friends take East or West.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, Rich } from '../ui/kit';
import { font, radius, size, space, useTheme } from '../ui/theme';
import { Table } from '../ui/Table';
import { CallText, FanHand } from '../ui/bridge';
import { Header } from '../ui/Header';
import { Coach } from '../ui/Coach';
import { dealUntil, hcp, SEAT_NAME, SUITS, SUIT_SYMBOL, sureWinners, tricksNeeded, type Card as C, type Seat, type Deal, type Strain, sameCard } from '../engine/cards';
import { chooseContract } from '../engine/bidding';
import { newPlay, playCard, botCard, legalCards, isOver, type PlayState } from '../engine/play';
import { duplicateScore, contractLabel } from '../engine/scoring';
import { liveCount, tipFor, canClaimAll, playOutPerfectly, losersBySuit, type Decision, type LiveCount } from '../engine/coach';
import { challengeUrl, type Challenge } from '../engine/challenge';
import { addXp, useProgress } from '../progress';
import { cue } from '../ui/feedback';
import { Debrief, type Review } from './Debrief';

export interface PlaySetup {
  deal: Deal;
  level: number;
  strain: Strain;
  /** whether declarer's side is vulnerable (changes the bonuses and penalties) */
  vul: boolean;
  /** set when this deal came from a friend's challenge link */
  challenge?: Challenge;
}

/** Vulnerability derived from the cards, so a shared challenge deal is played at the same vulnerability. */
export function vulFor(deal: Deal): boolean {
  return deal.S.reduce((t, c) => t + c.rank, 0) % 2 === 0;
}

/** Turn the table halfway round so the declaring hand is South (you always sit South). */
function rotate(d: Deal): Deal {
  return { N: d.S, E: d.W, S: d.N, W: d.E };
}

export function setupFor(raw: Deal): PlaySetup {
  const c = chooseContract(raw.N, raw.S);
  const deal = c.declarer === 'N' ? rotate(raw) : raw;
  return { deal, level: c.level, strain: c.strain, vul: vulFor(deal) };
}

export function randomSetup(): PlaySetup {
  return setupFor(dealUntil(Math.random, (d) => hcp(d.N) + hcp(d.S) >= 22)!);
}

/** Which person controls a seat. Declarer runs South and dummy. */
const personOf = (s: Seat) => (s === 'N' || s === 'S' ? 'S' : s);

/** Holds the deal; each new or replayed deal remounts a fresh Game, so no state needs resetting by hand. */
export function PlayHand({ onExit, initial, people = [] }: { onExit: () => void; initial?: PlaySetup; people?: Seat[] }) {
  const [game, setGame] = useState(() => ({ id: 0, setup: initial ?? randomSetup() }));
  const restart = (setup: PlaySetup) => setGame((g) => ({ id: g.id + 1, setup }));
  return <Game key={game.id} setup={game.setup} people={people} onExit={onExit} onRestart={restart} />;
}

function Game({ setup, people, onExit, onRestart }: { setup: PlaySetup; people: Seat[]; onExit: () => void; onRestart: (s: PlaySetup) => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { p, update } = useProgress();
  const [st, setSt] = useState<PlayState>(() => newPlay(setup.deal, setup.strain, 'S'));
  const [phase, setPhase] = useState<'play' | 'done' | 'debrief'>('play');
  const [planSeen, setPlanSeen] = useState(false);
  const [pause, setPause] = useState(false);
  const [cover, setCover] = useState<Seat | null>(null);
  const lastPerson = useRef<string>('S');
  const decisions = useRef<Decision[]>([]);
  const reviews = useRef<Review[]>([]); // the coach's study survives leaving and reopening the debrief
  const shownTricks = useRef(0);
  const humans: Seat[] = ['S', 'N', ...people];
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
    const t = setTimeout(() => setSt((s) => playCard(s, botCard(s))), 600);
    return () => clearTimeout(t);
  }, [st, pause, phase, cover]); // eslint-disable-line react-hooks/exhaustive-deps

  // end each trick pause after a beat (its own effect, so the play loop re-running can't cancel it)
  useEffect(() => {
    if (!pause) return;
    const t = setTimeout(() => setPause(false), 1100);
    return () => clearTimeout(t);
  }, [pause]);

  useEffect(() => {
    if (!over) return;
    const made = st.declarerTricks >= need;
    cue(made ? 'complete' : 'wrong', p);
    update((x) => addXp({ ...x, hands: { played: x.hands.played + 1, made: x.hands.made + (made ? 1 : 0) } }, made ? 20 : 8));
    setPhase('done');
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const planning = dummyDown && st.tricks.length === 0 && !planSeen;
  const myTurn = phase === 'play' && !pause && !cover && !planning && humans.includes(st.turn) && !over;
  const legal = useMemo(() => (myTurn ? legalCards(st.hands[st.turn], st.trick) : []), [myTurn, st]);
  const isLegal = (cd: C) => legal.some((l) => sameCard(l, cd));
  const play = (seat: Seat, card: C) => {
    if (!myTurn || seat !== st.turn || !isLegal(card)) return;
    cue('card', p);
    if (seat === 'S' || seat === 'N') decisions.current.push({ before: st, card });
    lastPerson.current = personOf(seat);
    setSt((s) => playCard(s, card));
  };

  const declarerTurn = st.turn === 'S' || st.turn === 'N';
  const tip = useMemo(() => (myTurn && p.tips && declarerTurn ? tipFor(st) : null), [myTurn, p.tips, declarerTurn, st]);
  const showTrick = st.trick.length ? st.trick : pause && st.tricks.length ? st.tricks[st.tricks.length - 1].cards : [];
  const lastWinner = pause && st.tricks.length ? st.tricks[st.tricks.length - 1].winner : null;
  const activeDefender = myTurn && !declarerTurn ? st.turn : null;
  // declarer's counts would leak partner's shape to a defender in pass and play
  const showCounts = !cover && !(people.length && !declarerTurn);
  const contract = `${setup.level}${setup.strain}`;
  const claimable = useMemo(() => myTurn && declarerTurn && canClaimAll(st), [myTurn, declarerTurn, st]);

  if (phase === 'debrief') return <Debrief setup={setup} final={st} decisions={decisions.current} reviews={reviews.current} onBack={() => setPhase('done')} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header
        onClose={onExit}
        title={<Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}><CallText call={contract} size={size.heading} /> by You</Text>}
        sub={`${setup.vul ? 'Vulnerable' : 'Not vulnerable'}${setup.challenge ? ` \u00b7 challenge from ${setup.challenge.name ?? 'a friend'}` : ''}`}
      />
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 + insets.bottom, maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>
        {showCounts ? <CountBar count={count} /> : null}
        {tip ? <Coach text={tip} tone="nudge" compact /> : null}

        {cover ? (
          <Card pad={24} style={{ alignItems: 'center', marginVertical: 20 }}>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, textAlign: 'center' }}>Pass to {personOf(cover) === 'S' ? 'declarer' : SEAT_NAME[cover]}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, textAlign: 'center', marginVertical: 12 }}>Everyone else, look away. Cards stay hidden until the right player taps.</Text>
            <Btn title={`I'm ${personOf(cover) === 'S' ? 'declarer' : SEAT_NAME[cover]}, show my cards`} onPress={() => { lastPerson.current = personOf(cover); setCover(null); }} />
          </Card>
        ) : (
          <Table
            hands={{ S: activeDefender ? undefined : st.hands.S, N: dummyDown ? st.hands.N : undefined }}
            hidden={{ E: st.hands.E.length, W: st.hands.W.length, N: dummyDown ? 0 : st.hands.N.length, S: activeDefender ? st.hands.S.length : 0 }}
            trick={showTrick}
            winner={lastWinner}
            turn={phase === 'play' && !over && !pause ? st.turn : undefined}
            compactSides
            viewer={activeDefender ?? 'S'}
            onCard={play}
            isEnabled={(seat, cd) => myTurn && seat === st.turn && isLegal(cd)}
            isDimmed={(seat, cd) => myTurn && seat === st.turn && !isLegal(cd)}
            contract={!showTrick.length ? contractLabel({ level: setup.level, strain: setup.strain, doubled: 0 }) : undefined}
          />
        )}

        {activeDefender ? (
          <View style={{ marginTop: 10 }}>
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, textAlign: 'center' }}>{SEAT_NAME[activeDefender]}'s hand</Text>
            <FanHand cards={st.hands[activeDefender]} onPick={(cd) => play(activeDefender, cd)} isEnabled={isLegal} isDimmed={(cd) => !isLegal(cd)} />
          </View>
        ) : null}

        {phase === 'play' && !over && !cover && !planning ? (
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, textAlign: 'center', marginTop: 12 }}>
            {pause ? `${SEAT_NAME[lastWinner ?? 'S']} wins the trick` : myTurn ? `Your turn: play from ${st.turn === 'N' ? 'dummy (North)' : st.turn === 'S' ? 'your hand' : SEAT_NAME[st.turn]}` : `${SEAT_NAME[st.turn]} is thinking...`}
          </Text>
        ) : null}

        {claimable ? (
          <View style={{ marginTop: 12 }}>
            <Btn title="Claim the rest" kind="secondary" onPress={() => setSt(playOutPerfectly(st))} />
          </View>
        ) : null}

        {phase === 'play' && planning ? <PlanCard setup={setup} onStart={() => setPlanSeen(true)} /> : null}
        {phase === 'done' ? (
          <DoneCard setup={setup} final={st} name={p.name} onDebrief={() => setPhase('debrief')} onReplay={() => onRestart(setup)} onNew={() => onRestart(randomSetup())} />
        ) : null}
      </ScrollView>
    </View>
  );
}

function CountBar({ count }: { count: LiveCount }) {
  const c = useTheme();
  const { won, lost, need, trumpsOut, outBySuit } = count;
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

function PlanCard({ setup, onStart }: { setup: PlaySetup; onStart: () => void }) {
  const c = useTheme();
  const need = tricksNeeded(setup.level);
  const w = useMemo(() => sureWinners(setup.deal.N, setup.deal.S), [setup]);
  const total = SUITS.reduce((t, s) => t + w[s], 0);
  const l = useMemo(() => losersBySuit(setup.deal.N, setup.deal.S), [setup]);
  const losers = SUITS.reduce((t, s) => t + l[s], 0);
  const canLose = 13 - need;
  return (
    <Card style={{ marginTop: 14 }} pad={18}>
      <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>Plan before trick one</Text>
      <Rich
        text={
          setup.strain === 'NT'
            ? `West has led and dummy is down. Before you play a card, count.\n\nYou need **${need} tricks**. Sure winners (top cards you can cash right now): **${total}** (${SUITS.map((s) => `${SUIT_SYMBOL[s]} ${w[s]}`).join(', ')}). ${total >= need ? 'Enough on top: take them safely and don\u2019t give the lead away needlessly.' : `You need ${need - total} more. Which suit can you set up, and do you have the entries to reach it?`}`
            : `West has led and dummy is down. In a suit contract, count **losers**.\n\nYou can afford **${canLose}**. Quick count, top three cards of each suit: **${losers}** (${SUITS.map((s) => `${SUIT_SYMBOL[s]} ${l[s]}`).join(', ')}). ${losers <= canLose ? 'Within budget: draw trumps when it\u2019s safe and take your tricks.' : `That's ${losers - canLose} too many. Look for losers to ruff in dummy, to throw on extra winners, or a finesse.`}`
        }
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
  const need = tricksNeeded(setup.level);
  const made = final.declarerTricks >= need;
  const score = duplicateScore({ level: setup.level, strain: setup.strain, doubled: 0 }, final.declarerTricks, setup.vul);
  const ch = setup.challenge;
  const share = async (reply: boolean) => {
    const url = challengeUrl(
      reply && ch
        ? { ...ch, reply: { tricks: final.declarerTricks, name } }
        : { deal: setup.deal, level: setup.level, strain: setup.strain, tricks: final.declarerTricks, name },
    );
    const msg = reply
      ? `I took ${final.declarerTricks} tricks on your Bridge That deal. Here's how we compare: ${url}`
      : `I took ${final.declarerTricks} tricks in ${contractLabel({ level: setup.level, strain: setup.strain, doubled: 0 })} on this deal. Can you beat me? ${url}`;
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
        {score} ({setup.vul ? 'vulnerable' : 'not vulnerable'})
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

