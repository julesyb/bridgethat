/** Play a Hand: you declare (South, with North as dummy) against robot defenders. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, Card, Rich } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { CardFace, CardHand } from '../ui/bridge';
import { IconClose } from '../ui/icons';
import { dealUntil, hcp, SUITS, SUIT_SYMBOL, suitCards, type Card as C, type Seat, type Deal, sameCard } from '../engine/cards';
import { chooseContract } from '../engine/bidding';
import { newPlay, playCard, botCard, legalCards, isOver, type PlayState } from '../engine/play';
import { duplicateScore, contractLabel } from '../engine/scoring';
import { addXp, useProgress } from '../progress';
import { cue } from '../ui/feedback';

function newDeal(): { deal: Deal; level: number; strain: 'C' | 'D' | 'H' | 'S' | 'NT' } {
  const deal = dealUntil(Math.random, (d) => hcp(d.N) + hcp(d.S) >= 22 && hcp(d.S) >= hcp(d.N))!;
  const c = chooseContract(deal.N, deal.S);
  return { deal, level: c.level, strain: c.strain };
}

function sureWinners(n: C[], s: C[]) {
  return SUITS.map((suit) => {
    const ours = [...suitCards(n, suit), ...suitCards(s, suit)].map((x) => x.rank);
    let top = 0;
    for (let r = 14; r >= 2 && ours.includes(r); r--) top++;
    return Math.min(top, Math.max(suitCards(n, suit).length, suitCards(s, suit).length));
  });
}

export function PlayHand({ onExit }: { onExit: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { p, update } = useProgress();
  const [setup, setSetup] = useState(newDeal);
  const [st, setSt] = useState<PlayState>(() => newPlay(setup.deal, setup.strain, 'S'));
  const [pause, setPause] = useState(false);
  const [planOpen, setPlanOpen] = useState(true);
  const [recorded, setRecorded] = useState(false);
  const human: Seat[] = ['S', 'N'];
  const need = setup.level + 6;
  const plan = useMemo(() => sureWinners(setup.deal.N, setup.deal.S), [setup]);

  // robots play
  useEffect(() => {
    if (isOver(st) || planOpen) return;
    const justFinished = st.trick.length === 0 && st.tricks.length > 0;
    if (justFinished && !pause) {
      setPause(true);
      const t = setTimeout(() => setPause(false), 1100);
      return () => clearTimeout(t);
    }
    if (pause) return;
    if (human.includes(st.turn)) return;
    const t = setTimeout(() => setSt((s) => playCard(s, botCard(s))), 550);
    return () => clearTimeout(t);
  }, [st, pause, planOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isOver(st) && !recorded) {
      setRecorded(true);
      const made = st.declarerTricks >= need;
      cue(made ? 'right' : 'wrong', p);
      update((x) => addXp({ ...x, hands: { played: x.hands.played + 1, made: x.hands.made + (made ? 1 : 0) } }, made ? 20 : 8));
    }
  }, [st, recorded, need, p.haptics, update]);

  const showTrick = st.trick.length ? st.trick : pause && st.tricks.length ? st.tricks[st.tricks.length - 1].cards : [];
  const lastWinner = pause && st.tricks.length ? st.tricks[st.tricks.length - 1].winner : null;
  const myTurn = !pause && human.includes(st.turn) && !isOver(st) && !planOpen;
  const legal = myTurn ? legalCards(st.hands[st.turn], st.trick) : [];
  const play = (card: C) => {
    if (!myTurn || !legal.some((l) => sameCard(l, card))) return;
    cue('card', p);
    setSt((s) => playCard(s, card));
  };
  const redeal = () => {
    const s = newDeal();
    setSetup(s);
    setSt(newPlay(s.deal, s.strain, 'S'));
    setPlanOpen(true);
    setRecorded(false);
    setPause(false);
  };
  const replay = () => {
    setSt(newPlay(setup.deal, setup.strain, 'S'));
    setPlanOpen(true);
    setRecorded(false);
    setPause(false);
  };

  const contract = { level: setup.level, strain: setup.strain, doubled: 0 as const };
  const label = contractLabel(contract);
  const seatLabel = (s: Seat, name: string) => (
    <Text style={{ fontFamily: font.bold, fontSize: size.tiny, color: st.turn === s && !isOver(st) && !pause ? c.primary : '#F4EFE6', opacity: st.turn === s ? 1 : 0.8, textAlign: 'center', marginVertical: 4 }}>
      {name}
      {lastWinner === s ? '  • wins trick' : ''}
    </Text>
  );
  const pos: Record<Seat, object> = {
    N: { left: '50%', marginLeft: -22, top: 0 },
    S: { left: '50%', marginLeft: -22, bottom: 0 },
    W: { left: '14%', top: 54 },
    E: { right: '14%', top: 54 },
  };
  const backs = (n: number) => (
    <View style={{ flexDirection: 'row' }}>
      {Array.from({ length: n }).map((_, i) => (
        <View key={i} style={{ width: 14, height: 26, borderRadius: 3, backgroundColor: '#2A3F8F', borderWidth: 1, borderColor: '#F4EFE6', marginLeft: i ? -6 : 0 }} />
      ))}
    </View>
  );

  const made = st.declarerTricks >= need;
  const score = duplicateScore(contract, st.declarerTricks, false);
  const symColor = setup.strain === 'H' || setup.strain === 'D' ? c.heart : c.ink;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <Pressable onPress={onExit} style={{ padding: 8, width: 44 }} accessibilityLabel="Close">
          <IconClose color={c.inkSoft} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>
            {setup.level}
            <Text style={{ color: symColor }}>{setup.strain === 'NT' ? 'NT' : SUIT_SYMBOL[setup.strain]}</Text> by South
          </Text>
          <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.primary }}>
            Won {st.declarerTricks} {'·'} Need {need} {'·'} Lost {st.defenderTricks}
          </Text>
        </View>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 + insets.bottom, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ backgroundColor: c.table, borderRadius: 18, padding: 10 }}>
          {seatLabel('N', 'North (dummy)')}
          <CardHand cards={st.hands.N} small isEnabled={(cd) => st.turn === 'N' && legal.some((l) => sameCard(l, cd))} isDimmed={(cd) => myTurn && st.turn === 'N' && !legal.some((l) => sameCard(l, cd))} onPick={play} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingHorizontal: 4 }}>
            <View style={{ alignItems: 'center' }}>
              {seatLabel('W', 'West')}
              {backs(st.hands.W.length)}
            </View>
            <View style={{ alignItems: 'center' }}>
              {seatLabel('E', 'East')}
              {backs(st.hands.E.length)}
            </View>
          </View>
          <View style={{ height: 170, marginVertical: 4, maxWidth: 280, width: '100%', alignSelf: 'center' }}>
            {showTrick.map((pc) => (
              <View key={pc.seat} style={[{ position: 'absolute' }, pos[pc.seat]]}>
                <CardFace card={pc.card} ring={lastWinner === pc.seat ? c.primary : undefined} />
              </View>
            ))}
          </View>
          {seatLabel('S', 'South (you)')}
          <CardHand cards={st.hands.S} isEnabled={(cd) => st.turn === 'S' && legal.some((l) => sameCard(l, cd))} isDimmed={(cd) => myTurn && st.turn === 'S' && !legal.some((l) => sameCard(l, cd))} onPick={play} />
          <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: '#F4EFE6', textAlign: 'center', marginTop: 10, opacity: 0.85 }}>
            {isOver(st) ? 'Hand over' : planOpen ? '' : myTurn ? `Your turn: play from ${st.turn === 'N' ? "dummy (North)" : 'your hand'}` : 'Robots thinking...'}
          </Text>
        </View>

        {planOpen ? (
          <Card style={{ marginTop: 14 }}>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>Plan before trick one</Text>
            <Rich
              text={`You need **${need} tricks** in ${label}. Sure winners right now: ${SUITS.map((s, i) => `${SUIT_SYMBOL[s]} ${plan[i]}`).join(', ')} = **${plan.reduce((a, b) => a + b, 0)}**.\n${setup.strain === 'NT' ? 'Count winners, then find the suit that can make up the difference.' : 'Count losers too. Can you ruff some in dummy, or discard them on extra winners? Draw trumps when it is safe.'}\nWest makes the opening lead. You play both your hand and dummy.`}
              style={{ fontSize: size.small, marginTop: 6 }}
            />
            <View style={{ marginTop: 14 }}>
              <Btn title="Start play" onPress={() => setPlanOpen(false)} />
            </View>
          </Card>
        ) : null}

        {isOver(st) ? (
          <Card style={{ marginTop: 14 }}>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: made ? c.good : c.ink }}>{made ? (st.declarerTricks > need ? `Made with ${st.declarerTricks - need} over` : 'Contract made') : `Down ${need - st.declarerTricks}`}</Text>
            <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4 }}>
              {st.declarerTricks} tricks. Score {score > 0 ? '+' : ''}
              {score} (not vulnerable).
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Btn title="Replay" kind="ghost" small onPress={replay} style={{ flex: 1 }} />
              <Btn title="New deal" small onPress={redeal} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}
