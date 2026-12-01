/**
 * A live table with friends: waiting room, then the game.
 * The host's device runs the game (rules, robots for empty seats) and sends the table to everyone.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '../ui/Screen';
import { Btn, Card } from '../ui/kit';
import { font, size, useTheme } from '../ui/theme';
import { GameTable } from '../ui/GameTable';
import { IconClose } from '../ui/icons';
import { shareOrCopy } from '../ui/share';
import { Room, seatPlayers, type Player, type RoomMessage, type SeatMap } from '../net/room';
import { sideOf, SEAT_NAME, SUIT_SYMBOL, isRed, sameCard, type Card as C, type Seat } from '../engine/cards';
import { newPlay, playCard, legalCards, isOver, type PlayState } from '../engine/play';
import { robotCard } from '../engine/robots';
import { randomSetup, type PlaySetup } from '../engine/setup';
import { duplicateScore } from '../engine/scoring';
import { toScreen, fromScreen } from './PlayHand';
import { cue } from '../ui/feedback';
import { recordResult, useProgress } from '../progress';

const SEAT_ORDER: Seat[] = ['S', 'W', 'N', 'E'];
const newId = () => Math.random().toString(36).slice(2, 10);

export function RoomScreen({ code, host, name, expect = 3, onExit }: { code: string; host: boolean; name: string; expect?: number; onExit: () => void }) {
  const c = useTheme();
  const { p, update } = useProgress();
  const recorded = useRef<PlayState | null>(null);
  const me = useMemo<Player>(() => ({ id: newId(), name: name || (host ? 'Host' : 'Guest'), host, joinedAt: Date.now() }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const room = useRef<Room | null>(null);
  const [status, setStatus] = useState<'connecting' | 'live' | 'error'>('connecting');
  const [people, setPeople] = useState<Player[]>([]);
  const [seats, setSeats] = useState<SeatMap | null>(null);
  const [setup, setSetup] = useState<Omit<PlaySetup, 'challenge'> | null>(null);
  const [st, setSt] = useState<PlayState | null>(null);
  const [note, setNote] = useState('');
  const stRef = useRef<PlayState | null>(null);
  const seatsRef = useRef<SeatMap | null>(null);
  stRef.current = st;
  seatsRef.current = seats;

  // the host applies a card, then tells everyone
  const applyAndSend = (card: C) => {
    const next = playCard(stRef.current!, card);
    setSt(next);
    room.current?.send({ t: 'state', state: next });
  };

  useEffect(() => {
    room.current = new Room(code, me, {
      onStatus: setStatus,
      onPeople: setPeople,
      onMessage: (m: RoomMessage) => {
        if (m.t === 'start') {
          setSetup(m.setup);
          setSeats(m.seats);
          setSt(m.state);
        } else if (m.t === 'state') setSt(m.state);
        else if (m.t === 'end') onExit();
        else if (m.t === 'play' && host) {
          // only accept a card from the person sitting in that seat, on their turn, if it's legal
          const s = stRef.current;
          const owner = seatsRef.current?.[m.seat];
          if (s && owner?.id === m.from && s.turn === m.seat && legalCards(s.hands[m.seat], s.trick).some((x) => sameCard(x, m.card))) applyAndSend(m.card);
        }
      },
    });
    return () => {
      if (host) room.current?.send({ t: 'end' });
      room.current?.leave();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lobbySeats = seats ?? seatPlayers(people);
  const mySeat: Seat = (SEAT_ORDER.find((s) => lobbySeats[s]?.id === me.id) as Seat) ?? 'S';
  const humanAt = (seat: Seat) => (seat === 'N' ? true : !!seats?.[seat]); // declarer (host) plays dummy

  const start = () => {
    const sp = randomSetup();
    const plan = { deal: sp.deal, level: sp.level, strain: sp.strain, vul: sp.vul };
    const seated = seatPlayers(people);
    const state = newPlay(sp.deal, sp.strain, 'S');
    setSetup(plan);
    setSeats(seated);
    setSt(state);
    room.current?.send({ t: 'start', setup: plan, seats: seated, state });
  };

  // once per finished hand: your side won if it made the contract (declaring) or beat it (defending)
  useEffect(() => {
    if (!st || !setup || !isOver(st) || recorded.current === st) return;
    recorded.current = st;
    const declaring = host || sideOf(seatsRef.current ? ((Object.keys(seatsRef.current) as Seat[]).find((k) => seatsRef.current![k]?.id === me.id) ?? 'S') : 'S') === 'NS';
    const made = st.declarerTricks >= setup.level + 6;
    update((x) => recordResult(x, made === declaring ? 'won' : 'lost'));
  }, [st]); // eslint-disable-line react-hooks/exhaustive-deps

  // short pause on each finished trick, everywhere
  const [pause, setPause] = useState(false);
  const shown = useRef(0);
  useEffect(() => {
    if (st && st.trick.length === 0 && st.tricks.length > shown.current) {
      shown.current = st.tricks.length;
      setPause(true);
      const t = setTimeout(() => setPause(false), 1200);
      return () => clearTimeout(t);
    }
  }, [st]);

  // the host plays the robots in empty seats
  useEffect(() => {
    if (!host || !st || isOver(st) || pause || humanAt(st.turn)) return;
    const t = setTimeout(() => applyAndSend(robotCard(stRef.current!, 'intermediate')), 700);
    return () => clearTimeout(t);
  }, [st, pause]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (st && isOver(st)) cue(st.declarerTricks >= (setup?.level ?? 0) + 6 ? 'complete' : 'wrong', p);
  }, [st && isOver(st)]); // eslint-disable-line react-hooks/exhaustive-deps

  const controls = (seat: Seat) => (host ? seat === 'S' || seat === 'N' : seat === mySeat);
  const myTurn = !!st && !pause && !isOver(st) && controls(st.turn);
  const legal = myTurn ? legalCards(st!.hands[st!.turn], st!.trick) : [];
  const tap = (seat: Seat, card: C) => {
    if (!myTurn || seat !== st!.turn || !legal.some((l) => sameCard(l, card))) return;
    cue('card', p);
    if (host) applyAndSend(card);
    else room.current?.send({ t: 'play', seat, card, from: me.id });
  };

  // ---------- waiting room ----------
  if (!st || !setup) {
    const friendsIn = Math.max(0, people.length - 1);
    // guests sit West, East, then North in the order they join; seats past the invite count are robots
    const invited = (seat: Seat) => (['W', 'E', 'N'] as Seat[]).indexOf(seat) < (host ? expect : 3);
    const share = async () => {
      const r = await shareOrCopy(`Come join us in Bridge That.\nhttps://bridgethat.app/r/${code}\n(Game PIN ${code})`);
      if (r === 'copied') setNote('Copied. Paste it into a message to your friends.');
    };
    return (
      <Screen title="Waiting room" onBack={onExit}>
        <Card pad={24} style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}>Game PIN</Text>
          <Text accessibilityLabel={`Table code ${code.split('').join(' ')}`} style={{ fontFamily: font.bold, fontSize: 48, letterSpacing: 10, color: c.ink, marginVertical: 6 }}>
            {code}
          </Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: status === 'error' ? c.bad : c.inkSoft, textAlign: 'center' }}>
            {status === 'connecting' ? 'Connecting...' : status === 'error' ? "Can't reach the table. Check your internet and try again." : host ? (friendsIn >= expect ? "Everyone's here." : `${friendsIn} of ${expect} ${expect === 1 ? 'friend' : 'friends'} here. They join from Play with friends with this PIN.`) : 'Connected. Waiting for the host to start.'}
          </Text>
          {host ? (
            <View style={{ alignSelf: 'stretch', marginTop: 16 }}>
              <Btn title="Share" kind="ghost" onPress={share} />
              {note ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.good, textAlign: 'center', marginTop: 8 }}>{note}</Text> : null}
            </View>
          ) : null}
        </Card>

        <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginTop: 22, marginBottom: 10, marginHorizontal: 4 }}>At the table</Text>
        <Card pad={6}>
          {SEAT_ORDER.map((seat, i) => {
            const who = lobbySeats[seat];
            return (
              <View key={seat} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, minHeight: 60 }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: who ? c.primarySoft : c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.bold, color: who ? c.primary : c.inkSoft }}>{seat}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: who ? c.ink : c.inkSoft }}>
                    {who ? `${who.name}${who.id === me.id ? ' (you)' : ''}` : invited(seat) ? 'Waiting for a friend' : 'Robot'}
                  </Text>
                  <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>
                    {SEAT_NAME[seat]} {'·'} {seat === 'S' ? 'declarer' : seat === 'N' ? 'partner (dummy)' : 'defender'}
                    {who ? '' : invited(seat) ? ' · a robot plays if they don\u2019t come' : ''}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
        {host ? (
          <View style={{ marginTop: 20 }}>
            <Btn title={friendsIn >= expect ? 'Play' : 'Play now, robots fill in'} disabled={status !== 'live'} onPress={start} />
          </View>
        ) : null}
      </Screen>
    );
  }

  // ---------- the game ----------
  const viewer = host ? 'S' : mySeat;
  const dummyDown = st.tricks.length > 0 || st.trick.length > 0;
  const holding = st.trick.length === 0 && st.tricks.length > 0 && (pause || st.tricks.length > shown.current);
  const showTrick = st.trick.length ? st.trick : holding ? st.tricks[st.tricks.length - 1].cards : [];
  const lastWinner = holding ? st.tricks[st.tricks.length - 1].winner : null;
  const nameOf = (seat: Seat) => (seats?.[seat] ? (seats[seat]!.id === me.id ? 'You' : seats[seat]!.name) : seat === 'N' ? 'Dummy' : `${SEAT_NAME[seat]} (robot)`);
  const ORDER: Seat[] = ['N', 'E', 'S', 'W'];
  const screen = <T,>(rec: Record<Seat, T>): Record<Seat, T> => Object.fromEntries(ORDER.map((s) => [toScreen(s, viewer), rec[s]])) as Record<Seat, T>;
  const faceUp: Partial<Record<Seat, boolean>> = { S: true, ...(dummyDown ? { [toScreen('N', viewer)]: true } : {}) };
  const done = isOver(st);
  const need = setup.level + 6;
  return (
    <RoomTable
      title={`${setup.level}${setup.strain === 'NT' ? 'NT' : SUIT_SYMBOL[setup.strain]}`}
      red={setup.strain !== 'NT' && isRed(setup.strain)}
      sub={`by ${nameOf('S')} · table ${code}`}
      onExit={onExit}
    >
      <GameTable
        trump={setup.strain}
        hands={screen(st.hands)}
        faceUp={faceUp}
        seats={screen({
          N: { name: nameOf('N'), tricks: p.showScore ? st.declarerTricks : undefined },
          S: { name: nameOf('S'), tricks: p.showScore ? st.declarerTricks : undefined },
          E: { name: nameOf('E'), tricks: p.showScore ? st.defenderTricks : undefined },
          W: { name: nameOf('W'), tricks: p.showScore ? st.defenderTricks : undefined },
        })}
        trick={showTrick.map((t) => ({ seat: toScreen(t.seat, viewer), card: t.card }))}
        turn={!done && !pause ? toScreen(st.turn, viewer) : null}
        winner={lastWinner ? toScreen(lastWinner, viewer) : null}
        active={myTurn ? toScreen(st.turn, viewer) : null}
        isLegal={(seat, cd) => myTurn && fromScreen(seat, viewer) === st.turn && legal.some((l) => sameCard(l, cd))}
        onCard={(seat, cd) => tap(fromScreen(seat, viewer), cd)}
        center={
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.tableInk, textAlign: 'center' }}>
            {done ? '' : pause ? `${nameOf(lastWinner ?? 'S')} won the trick` : myTurn ? (st.turn === 'N' ? "Your turn: play from dummy" : 'Your turn') : `${nameOf(st.turn)} to play`}
          </Text>
        }
      />
      {done ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 22 }}>
          <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>
            {setup.level}{setup.strain === 'NT' ? 'NT' : SUIT_SYMBOL[setup.strain]} {st.declarerTricks >= need ? (st.declarerTricks > need ? `made +${st.declarerTricks - need}` : 'made') : `down ${need - st.declarerTricks}`} {'·'} {st.declarerTricks} tricks
          </Text>
          <Text style={{ display: p.showScore ? 'flex' : 'none', fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, marginVertical: 8 }}>
            Score {duplicateScore({ level: setup.level, strain: setup.strain, doubled: 0 }, st.declarerTricks, setup.vul)} for declarer's side.
          </Text>
          {host ? <Btn title="Deal another hand" onPress={start} /> : <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>Waiting for the host to deal again.</Text>}
        </View>
      ) : null}
    </RoomTable>
  );
}

function RoomTable({ title, red, sub, onExit, children }: { title: string; red: boolean; sub: string; onExit: () => void; children: React.ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.table }}>
      <View style={{ paddingTop: insets.top + 4, paddingHorizontal: 10, paddingBottom: 6, flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={onExit} accessibilityLabel="Leave the table" style={{ padding: 12, minWidth: 48, minHeight: 48, justifyContent: 'center' }}>
          <IconClose color={c.tableInk} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.tableInk }}>
            {title[0]}
            <Text style={{ color: red ? '#FF9AA8' : c.tableInk }}>{title.slice(1)}</Text>
          </Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.tableInk, opacity: 0.8 }}>{sub}</Text>
        </View>
        <View style={{ minWidth: 48 }} />
      </View>
      <View style={{ flex: 1, paddingBottom: insets.bottom }}>{children}</View>
    </View>
  );
}

