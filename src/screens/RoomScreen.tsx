/**
 * A live table with friends: waiting room, then the auction, then the play.
 * The host's device runs the game (deal, rules, robots for empty seats) and sends each player their own view of it,
 * sealed for them alone: their own hand, and dummy once the opening lead is made. All four hands are shown after the last card.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { SUIT_TEXT } from '../ui/glyph';
import { useBack } from '../ui/back';
import { AppState, Text, View } from 'react-native';
import { FadeIn } from '../ui/motion';
import { useLayout } from '../ui/layout';
import { GameControls } from '../ui/GameControls';
import { Screen } from '../ui/Screen';
import { Btn, Card, Seg } from '../ui/kit';
import { font, radius, size, useTheme, ThemeContext, type Palette } from '../ui/theme';
import { GameTable } from '../ui/GameTable';
import { TableHeader } from '../ui/TableHeader';
import { TableFrame } from '../ui/Felt';
import { Avatar, ROBOT_AVATAR } from '../ui/Avatar';
import { canText, copyText, shareOrCopy, textMessage } from '../ui/share';
import { SITE } from '../site';
import { Room, assignSeats, type Envelope, type GuestMessage, type HostMessage, type Player, type RoomStatus } from '../net/room';
import { newKeys, open } from '../net/seal';
import { randomBytes } from '../net/random';
import { findHost, guestPeople, hostPeople, type HostKey, type Pins } from '../net/trust';
import { clearRoom, saveRoom, type SavedRoom } from '../net/saved';
import { applyCall, applyClaim, applyPlay, comeBack, controllerOf, dealTable, emptyTable, startTable, type RoomGame, finishAuction, isNewer, markSlow, replaceWithRobot, robotMove, seatToAct, stepOut, viewFor, waitingOn, withHands, ABSENT_AFTER_MS, ROBOT, SLOW_AFTER_MS, type RoomSetup, type Table } from '../net/table';
import { Debrief, type Review } from './Debrief';
import type { PointsFor } from './ScoreStory';
import { isRed, losersBySuit, partnerOf, sideOf, sureWinners, tricksNeeded, type Card as C, type Seat, type Strain } from '../engine/cards';
import { canClaimAll, liveCount, planText, tipFor, type Decision } from '../engine/coach';
import { asSouth } from '../engine/review';
import { vulOf } from '../engine/setup';
import { t, seatName, strainText } from '../i18n';
import { auctionOver, contractOf, type Call } from '../engine/auction';
import { legalCards, isOver, type PlayState } from '../engine/play';
import { duplicateScore } from '../engine/scoring';
import { Bidding } from './Bidding';
import { seatInfo, tableProps, useTrickPause } from './useTable';
import { cue } from '../ui/feedback';
import { addXp, recordResult, today, useProgress } from '../progress';
import { CountStrip, GoalBar, ResultScreen, TipBubble, UNDO_SLOT, ourScore, withTricks } from './PlayHand';
import { CHICAGO_DEALS } from '../engine/chicago';
import { bestPoints, dealsPlayed, type Session } from '../engine/scorePad';

const SEAT_ORDER: Seat[] = ['S', 'W', 'N', 'E'];
const newId = () => Array.from(randomBytes(6), (b) => b.toString(16).padStart(2, '0')).join('');

/** How often the host sends the whole table again, so a lost message can't leave anyone stuck. */
const RESEND_MS = 4000;
/** Away from the app at least this long, and the connection is joined afresh on return. */
const WAKE_AFTER_MS = 3000;
/** How long a guest waits on a missing host before being offered the way out. */
const HOST_GONE_MS = 60_000;

/** `resume`: this device's seat from before a reload or a dropped connection. `onCodeTaken`: a new table's code is already in use. */
/**
 * `link`: a link opened while at this table (another table, or a challenge). The table asks first, then calls
 * `onLink(true)` once it has been left properly, or `onLink(false)` to stay.
 */
export function RoomScreen({ code, host, name, expect = 3, onExit: exit, resume, appTheme, onCodeTaken, link, onLink }: { code: string; host: boolean; name: string; expect?: number; onExit: () => void; resume?: SavedRoom; appTheme?: Palette; onCodeTaken?: () => void; link?: string | null; onLink?: (leave: boolean) => void }) {
  const game = useTheme();
  const { p, update } = useProgress();
  const back = resume?.code === code && resume.host === host ? resume : undefined;
  // this device's key pair for the table: kept across a reload, so the others still know it is us
  const keys = useMemo(() => back?.keys ?? newKeys(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const me = useMemo<Player>(() => ({ id: back?.id ?? newId(), name: name || t(host ? 'room.host' : 'room.guest'), host, joinedAt: back?.joinedAt ?? Date.now(), avatar: p.avatar || undefined, seat: back?.seat, pk: keys.pk }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const room = useRef<Room | null>(null);
  const [status, setStatus] = useState<RoomStatus>('connecting');
  // who is here, as the host or this guest trusts them (trust.ts): everyone else on the channel is ignored
  const [people, setPeople] = useState<Player[]>([]);
  const peopleRef = useRef<Player[]>([]);
  // host: each player's key as first seen. Guest: the one host trusted.
  const pins = useRef<Pins>(back?.pins ?? {});
  const hostKey = useRef<HostKey | null>(back?.hostKey ?? null);
  // host: people whose app is too old to play here. Guest: why there is no host to play with.
  const [outdated, setOutdated] = useState<Player[]>([]);
  const [hostTrouble, setHostTrouble] = useState<'clash' | 'outdated' | null>(null);
  const codeChecked = useRef(!!back);
  // a host coming back carries on with the table it had (as a new session, so every guest takes it)
  const [table, setTable] = useState<Table>(() => (host && back?.table ? { ...back.table, epoch: newId() } : emptyTable(newId())));
  const tableRef = useRef(table);
  // waiting room and game alike keep the player's own Light or Dark
  const c = appTheme ?? game;
  // leaving on purpose forgets the seat; a reload or a dropped connection keeps it
  const onExit = () => {
    // a guest who leaves on purpose says so, and the computer takes their seat at once
    if (!host) toHost({ t: 'leave' });
    clearRoom();
    exit();
  };
  const [note, setNote] = useState('');
  // once the game is on, leaving is asked first: a guest hands their seat to the computer, the host ends the table
  const [leaving, setLeaving] = useState(false);
  const askLeave = () => (tableRef.current.phase === 'lobby' ? onExit() : setLeaving(true));

  // a guest talks only to the host it trusts, sealed for the host alone
  const toHost = (m: GuestMessage) => {
    const h = hostKey.current;
    if (h) room.current?.sendTo(h.id, h.pk, m);
  };
  // the host sends each player their own view of the table, sealed for them: nobody else's cards ever leave the host
  const toEach = (make: (id: string) => HostMessage, only?: string) => {
    for (const x of peopleRef.current) if (x.id !== me.id && x.pk && (!only || x.id === only)) room.current?.sendTo(x.id, x.pk, make(x.id));
  };
  const sendTable = (tb: Table, only?: string) => toEach((id) => ({ t: 'table', table: viewFor(tb, id) }), only);
  // the host applies a change, then sends everyone their view of it
  const commit = (next: Table | null) => {
    if (!next) return;
    tableRef.current = next;
    setTable(next);
    sendTable(next);
  };

  const onPeople = (all: Player[]) => {
    if (host) {
      const r = hostPeople(all, me, pins.current);
      pins.current = r.pins;
      peopleRef.current = r.people;
      setPeople(r.people);
      setOutdated(r.outdated);
      // a new table whose code someone else is already hosting moves to a fresh code before anyone is invited
      if (!codeChecked.current && all.some((x) => x?.id === me.id)) {
        codeChecked.current = true;
        if (all.some((x) => x?.host && x.id !== me.id)) onCodeTaken?.();
      }
      return;
    }
    const found = findHost(all, hostKey.current);
    if (found.host && !hostKey.current) {
      // the host is settled for good: from now on nobody else can speak for them
      hostKey.current = found.host;
      toHost({ t: 'sync-request' });
    }
    setHostTrouble(hostKey.current ? null : found.clash ? 'clash' : found.outdated ? 'outdated' : null);
    const ps = guestPeople(all, hostKey.current);
    peopleRef.current = ps;
    setPeople(ps);
  };

  const onMessage = (env: Envelope) => {
    if (host) {
      // only a player the host knows, and only sealed with that player's own key: the sender is who the seal says
      const pk = pins.current[env.from];
      const m = pk && env.from !== me.id ? open<GuestMessage>(env, pk, keys) : null;
      if (!m) return;
      const from = env.from;
      // the host checks every call and card: right seat, right person, their turn, legal
      if (m.t === 'sync-request') sendTable(tableRef.current, from);
      else if (m.t === 'call') commit(applyCall(tableRef.current, m.seat, m.call, from));
      else if (m.t === 'play') commit(applyPlay(tableRef.current, m.seat, m.card, from));
      else if (m.t === 'replace') commit(replaceWithRobot(tableRef.current, m.id, from));
      else if (m.t === 'back') commit(comeBack(tableRef.current, from));
      else if (m.t === 'leave') commit(stepOut(tableRef.current, from));
      else if (m.t === 'claim') commit(applyClaim(tableRef.current, from));
      return;
    }
    // a guest takes the table, or the end of it, from the host it trusts and nobody else
    const h = hostKey.current;
    const m = h && env.from === h.id ? open<HostMessage>(env, h.pk, keys) : null;
    if (!m) return;
    if (m.t === 'table') {
      if (m.table && isNewer(tableRef.current, m.table)) {
        tableRef.current = m.table;
        setTable(m.table);
      }
    } else if (m.t === 'end') onExit();
  };

  useEffect(() => {
    room.current = new Room(code, me, keys, {
      onStatus: (s) => {
        setStatus(s);
        // every time a guest (re)connects, it asks the host for the table
        if (s === 'live' && !host) toHost({ t: 'sync-request' });
      },
      onPeople,
      onMessage,
    });
    return () => {
      if (host) toEach(() => ({ t: 'end' }));
      room.current?.leave();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const st = table.phase === 'play' ? table.play : null;
  const setup = table.setup;
  const lobbySeats = table.seats ?? assignSeats(null, people);
  const mySeat: Seat | null = SEAT_ORDER.find((s) => lobbySeats[s]?.id === me.id) ?? null;
  const viewer: Seat = mySeat ?? 'S';

  // remember the seat (and, for the host, the table) so a reload comes back to it
  useEffect(() => {
    saveRoom({ code, host, name: me.name, expect, id: me.id, joinedAt: me.joinedAt, seat: mySeat ?? undefined, table: host ? table : undefined, keys, ...(host ? { pins: pins.current } : hostKey.current ? { hostKey: hostKey.current } : {}) });
    if (mySeat && mySeat !== me.seat) {
      me.seat = mySeat;
      room.current?.updateMe({ ...me });
    }
  }, [table, mySeat, people]); // eslint-disable-line react-hooks/exhaustive-deps

  // the host sends the whole table again every few seconds and whenever someone comes or goes
  useEffect(() => {
    if (!host) return;
    const id = setInterval(() => tableRef.current.phase !== 'lobby' && sendTable(tableRef.current), RESEND_MS);
    return () => clearInterval(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (host && tableRef.current.phase !== 'lobby') sendTable(tableRef.current);
  }, [people]); // eslint-disable-line react-hooks/exhaustive-deps

  // a guest whose host has dropped out waits for them, and can see that's what is happening
  const hostHere = people.some((x) => x.host);
  const [hostAway, setHostAway] = useState(false);
  /** the finished hand being reviewed: kept as it was, so syncs from the table do not restart the study */
  const [review, setReview] = useState<{ hand: number; setup: RoomSetup; final: PlayState; decisions: Decision[] } | null>(null);
  useEffect(() => {
    if (host || hostHere || status !== 'live') return setHostAway(false);
    const id = setTimeout(() => setHostAway(true), 6000);
    return () => clearTimeout(id);
  }, [hostHere, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const notice = status !== 'live' ? t('room.reconnecting') : hostAway && table.phase !== 'lobby' ? t('room.hostAway') : undefined;
  // only the host's device runs the game, so if it stays away the table can't go on: after a while a guest is
  // offered the way out, or can keep waiting (asked again later)
  const [hostGone, setHostGone] = useState(false);
  const [waitRound, setWaitRound] = useState(0);
  useEffect(() => {
    if (!hostAway || table.phase === 'lobby') return setHostGone(false);
    const id = setTimeout(() => setHostGone(true), HOST_GONE_MS);
    return () => clearTimeout(id);
  }, [hostAway, waitRound, table.phase === 'lobby']); // eslint-disable-line react-hooks/exhaustive-deps

  // short pause on each finished trick, everywhere
  const { pause, trick: showTrick, winner: lastWinner } = useTrickPause(st);

  // the host runs the robots in empty seats, and moves on from a finished auction after a moment to read it
  useEffect(() => {
    if (!host) return;
    const tb = tableRef.current;
    if (tb.phase === 'auction' && tb.auction && auctionOver(tb.auction)) {
      const id = setTimeout(() => commit(finishAuction(tableRef.current)), 2500);
      return () => clearTimeout(id);
    }
    if (pause) return;
    const seat = seatToAct(tb);
    if (!seat || controllerOf(tb, seat) !== ROBOT) return;
    const id = setTimeout(() => commit(robotMove(tableRef.current)), tb.phase === 'auction' ? 750 : 700);
    return () => clearTimeout(id);
  }, [table, pause]); // eslint-disable-line react-hooks/exhaustive-deps

  // the host times each person's turn: after five minutes without a call or a card, the others may put the computer in
  const turnClock = useRef({ key: '', since: 0 });

  // Back from the background (another app, a locked phone, a hidden tab): the connection is joined again at once
  // instead of waiting for the relay to notice it died. For the host, time spent away does not count against
  // whoever's turn it was. `woke` restarts the timers that were set before the app went to sleep.
  const [woke, setWoke] = useState(0);
  const awaySince = useRef<number | null>(null);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        awaySince.current ??= Date.now();
        return;
      }
      const since = awaySince.current;
      awaySince.current = null;
      if (since === null) return;
      const gone = Date.now() - since;
      turnClock.current.since += gone;
      if (gone >= WAKE_AFTER_MS) room.current?.wake();
      setWoke((n) => n + 1);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!host) return;
    const who = waitingOn(table);
    if (!who || table.slow === who) return;
    const key = `${table.epoch}-${table.hand}-${table.phase}-${table.auction?.calls.length ?? 0}-${table.play ? table.play.tricks.length * 4 + table.play.trick.length : 0}-${who}`;
    if (turnClock.current.key !== key) turnClock.current = { key, since: Date.now() };
    const id = setTimeout(() => commit(markSlow(tableRef.current, who)), Math.max(0, SLOW_AFTER_MS - (Date.now() - turnClock.current.since)));
    return () => clearTimeout(id);
  }, [table, woke]); // eslint-disable-line react-hooks/exhaustive-deps

  // a friend whose connection has gone gets a minute; if the table is still waiting on them then, the computer
  // steps in, and hands the seat straight back when they reconnect
  const goneSince = useRef<Record<string, number>>({});
  const steppedIn = useRef(new Set<string>());
  useEffect(() => {
    if (!host) return;
    // while the host itself is offline it cannot tell who is here
    if (status !== 'live') return void (goneSince.current = {});
    const here = new Set(people.map((x) => x.id));
    const now = Date.now();
    for (const s of SEAT_ORDER) {
      const id = table.seats?.[s]?.id;
      if (!id || id === me.id) continue;
      if (here.has(id)) delete goneSince.current[id];
      else goneSince.current[id] ??= now;
    }
    const back = [...steppedIn.current].find((id) => here.has(id));
    if (back) {
      steppedIn.current.delete(back);
      return commit(comeBack(tableRef.current, back));
    }
    const who = waitingOn(table);
    const since = who ? goneSince.current[who] : undefined;
    if (!who || since === undefined) return;
    const id = setTimeout(() => {
      const next = stepOut(tableRef.current, who);
      if (next) steppedIn.current.add(who);
      commit(next);
    }, Math.max(0, ABSENT_AFTER_MS - (now - since)));
    return () => clearTimeout(id);
  }, [table, people, status]); // eslint-disable-line react-hooks/exhaustive-deps

  const replace = (id: string) => (host ? commit(replaceWithRobot(tableRef.current, id, me.id)) : toHost({ t: 'replace', id }));
  const takeBack = () => (host ? commit(comeBack(tableRef.current, me.id)) : toHost({ t: 'back' }));
  const away = (seat: Seat) => !!table.seats?.[seat] && !!table.away?.includes(table.seats[seat]!.id);
  const slowName = table.slow ? SEAT_ORDER.map((s) => table.seats?.[s]).find((x) => x?.id === table.slow)?.name : undefined;
  // something to answer, on top of the table: the computer is playing for you, or a friend has kept everyone waiting
  const prompt = (overTable: boolean) => {
    const mine = !!mySeat && !!table.away?.includes(me.id);
    const ask = mine
      ? { text: t('room.computerForYou'), button: t('room.imBack'), go: takeBack }
      : mySeat && slowName && table.slow !== me.id
        ? { text: t('room.slow', { name: slowName }), button: t('room.replace'), go: () => replace(table.slow!) }
        : null;
    if (!ask) return null;
    return (
      <View style={{ alignSelf: 'center', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: overTable ? c.surface : c.surfaceAlt, borderRadius: radius.card, paddingVertical: 8, paddingHorizontal: 14, maxWidth: 440 }}>
        <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink, textAlign: 'center', flexShrink: 1 }}>{ask.text}</Text>
        <Btn small title={ask.button} onPress={ask.go} />
      </View>
    );
  };

  // once per finished hand that you saw being played: your side won if it made the contract (declaring) or beat it (defending)
  const seen = useRef('');
  const recorded = useRef('');
  useEffect(() => {
    if (!st || !setup) return;
    const key = `${table.epoch}-${table.hand}`;
    if (!isOver(st)) {
      seen.current = key;
      return;
    }
    if (recorded.current === key || seen.current !== key) return;
    recorded.current = key;
    const made = st.declarerTricks >= setup.level + 6;
    const ours = sideOf(viewer) === sideOf(setup.declarer ?? 'S');
    cue(made === ours ? 'complete' : 'wrong', p);
    if (!mySeat) return;
    const won = made === ours;
    // as against the computer: the result, XP, and the hand kept to study later (turned so you sit South, as every logged hand is)
    const kept = asSouth(setup, mySeat);
    update((x) =>
      addXp(
        {
          ...x,
          record: recordResult(x, won ? 'won' : 'lost').record,
          hands: { played: x.hands.played + 1, made: x.hands.made + (made && ours ? 1 : 0) },
          handLog: [...(x.handLog ?? []), { date: today(), setup: kept, cards: st.tricks.flatMap((tr) => tr.cards.map((pc) => pc.card)), score: ourScore(kept, st.declarerTricks) }].slice(-30),
        },
        won ? 20 : 8,
      ),
    );
  }, [table]); // eslint-disable-line react-hooks/exhaustive-deps

  // for Review this hand: the cards you chose (studied by the coach), and the score sheet as it stood before this
  // hand, so best play is scored the way the sheet scores it
  const handKey = `${table.epoch}-${table.hand}`;
  const study = useRef<{ key: string; decisions: Decision[]; reviews: Review[] }>({ key: '', decisions: [], reviews: [] });
  if (study.current.key !== handKey) study.current = { key: handKey, decisions: [], reviews: [] };
  const sheetBefore = useRef<{ key: string; score?: Session }>({ key: '' });
  if (st && !isOver(st)) sheetBefore.current = { key: handKey, score: table.score };
  // the coach's plan and tips, closed for a hand or a turn
  const [planSeen, setPlanSeen] = useState('');
  const [tipClosedAt, setTipClosedAt] = useState('');
  const { short: upTop } = useLayout();

  // the game the host picked against the computer is the one offered here too
  const scoring: RoomGame = p.game === 'rubber' ? 'rubber' : 'chicago';
  const start = () => {
    const tb = tableRef.current;
    const seatsNow = assignSeats(tb.seats, people);
    // the first deal opens a score sheet for the chosen game; after that the sheet carries on (and starts again when a round or rubber is over)
    commit(tb.phase === 'lobby' && !tb.score ? startTable(tb, seatsNow, scoring, p.system ?? 'standard') : dealTable(tb, seatsNow));
  };

  // the stages of the game
  const stage = (): React.ReactNode => {
  // a fifth person at a full table sees no cards: only that it is full
  if (!host && table.phase !== 'lobby' && table.seats && !mySeat) {
    return (
      <Screen title={t('room.waitingRoom')} onBack={onExit}>
        <Card pad={24} style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.ink, textAlign: 'center' }}>{t('room.full')}</Text>
          <View style={{ alignSelf: 'stretch', marginTop: 16 }}>
            <Btn title={t('room.leave')} kind="ghost" onPress={onExit} />
          </View>
        </Card>
      </Screen>
    );
  }
  // ---------- the auction ----------
  if (table.phase === 'auction' && table.fresh && table.auction) {
    const over = auctionOver(table.auction);
    const call = (x: Call) => (host ? commit(applyCall(tableRef.current, viewer, x, me.id)) : toHost({ t: 'call', seat: viewer, call: x }));
    return (
      <Bidding
        key={`${table.epoch}-${table.hand}`}
        fresh={table.fresh}
        auction={table.auction}
        seat={viewer}
        onCall={mySeat ? call : undefined}
        onExit={askLeave}
        exitLabel={t('room.leave')}
        waiting={over ? t(contractOf(table.auction) ? 'room.playBegins' : 'room.nextBoard') : undefined}
        notice={notice}
        prompt={prompt(false)}
        system={table.system}
        friends={SEAT_ORDER.filter((s) => s !== mySeat && !!table.seats?.[s] && !away(s))}
        who={Object.fromEntries(SEAT_ORDER.filter((s) => s !== mySeat).map((s) => [s, table.seats?.[s] ? (away(s) ? t('room.robotFor', { name: table.seats[s]!.name }) : table.seats[s]!.name) : t('room.robot')]))}
      />
    );
  }

  // ---------- waiting room ----------
  if (!st || !setup) {
    const friendsIn = Math.max(0, people.length - 1);
    // guests sit West, East, then North in the order they join; seats past the invite count are robots
    const invited = (seat: Seat) => (['W', 'E', 'N'] as Seat[]).indexOf(seat) < (host ? expect : 3);
    const link = `${SITE}/r/${code}`;
    const invite = t('room.shareText', { url: link, code });
    const share = async () => {
      const r = await shareOrCopy(invite);
      if (r === 'copied') setNote(t('room.copied'));
    };
    const text = async () => {
      if (!(await textMessage(invite))) await share();
    };
    const copy = async (what: string, said: string) => {
      await copyText(what);
      setNote(said);
    };
    return (
      <Screen title={t('room.waitingRoom')} onBack={onExit}>
        <Card pad={24} style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}>{t('friends.pin')}</Text>
          <Text accessibilityLabel={t('room.tableCode', { code: code.split('').join(' ') })} style={{ fontFamily: font.bold, fontSize: 48, letterSpacing: 10, color: c.ink, marginVertical: 6 }}>
            {code}
          </Text>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: status === 'error' || (!host && (hostAway || !!hostTrouble)) ? c.bad : c.inkSoft, textAlign: 'center' }}>
            {status === 'connecting' ? t('room.connecting') : status === 'error' ? t('room.cantReach') : !host && hostTrouble ? t(hostTrouble === 'clash' ? 'room.hostClash' : 'room.hostOutdated') : !host && hostAway ? t('room.noTable') : host ? (friendsIn >= expect ? t('room.everyone') : t(expect === 1 ? 'room.friendsHereOne' : 'room.friendsHere', { n: friendsIn, expect })) : t('room.connected')}
          </Text>
          {host ? (
            <View style={{ alignSelf: 'stretch', marginTop: 16 }}>
              {canText() ? <Btn title={t('room.text')} onPress={text} style={{ marginBottom: 8 }} /> : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Btn small title={t('room.share')} kind="ghost" onPress={share} style={{ flex: 1, paddingHorizontal: 8 }} />
                <Btn small title={t('room.copyLink')} kind="ghost" onPress={() => copy(link, t('room.linkCopied'))} style={{ flex: 1, paddingHorizontal: 8 }} />
                <Btn small title={t('room.copyCode')} kind="ghost" onPress={() => copy(code, t('room.codeCopied'))} style={{ flex: 1, paddingHorizontal: 8 }} />
              </View>
              {note ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.good, textAlign: 'center', marginTop: 8 }}>{note}</Text> : null}
              {/* a friend on an older version of the app can't be dealt in: their phone has no key to seal their cards for */}
              {outdated.map((x) => (
                <Text key={x.id} style={{ fontFamily: font.medium, fontSize: size.small, color: c.bad, textAlign: 'center', marginTop: 8 }}>
                  {t('room.friendOutdated', { name: x.name || t('room.guest') })}
                </Text>
              ))}
            </View>
          ) : null}
        </Card>

        <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginTop: 22, marginBottom: 10, marginHorizontal: 4 }}>{t('player.atTable')}</Text>
        <Card pad={6}>
          {SEAT_ORDER.map((seat, i) => {
            const who = lobbySeats[seat];
            return (
              <View key={seat} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, minHeight: 60 }}>
                {who || !invited(seat) ? (
                  <Avatar seed={who?.avatar || (who ? who.id : ROBOT_AVATAR[seat])} size={40} />
                ) : (
                  <View style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: c.lineControl, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.semibold, color: c.inkSoft }}>{seatName(seat)[0]}</Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: who ? c.ink : c.inkSoft }}>
                    {who ? `${who.name}${who.id === me.id ? t('room.youSuffix') : ''}` : t(invited(seat) ? 'room.waitingFriend' : 'room.robot')}
                  </Text>
                  <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>
                    {t('room.seatPartner', { seat: seatName(seat), partner: seatName(partnerOf(seat)) })}
                    {who ? '' : invited(seat) ? t('room.robotIfAbsent') : ''}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
        {host ? (
          <>
            {/* how the table keeps score: Chicago's four deals, or a rubber to two games */}
            <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft, marginTop: 22, marginBottom: 10, marginHorizontal: 4 }}>{t('game.label')}</Text>
            <Seg<RoomGame>
              options={[
                { label: t('game.chicago'), value: 'chicago' },
                { label: t('game.rubber'), value: 'rubber' },
              ]}
              value={scoring}
              onChange={(g) => update((x) => ({ ...x, game: g }))}
            />
            <View style={{ marginTop: 20 }}>
              <Btn title={t(friendsIn >= expect ? 'room.play' : 'room.playNow')} disabled={status !== 'live'} onPress={start} />
            </View>
          </>
        ) : null}
      </Screen>
    );
  }

  // ---------- the play ----------
  const seats = table.seats;
  const declarer: Seat = setup.declarer ?? 'S';
  const dummy = partnerOf(declarer);
  const done = isOver(st);
  const controls = (seat: Seat) => controllerOf(table, seat) === me.id;
  const myTurn = !pause && !done && controls(st.turn);
  const legal = myTurn ? legalCards(st.hands[st.turn], st.trick) : [];
  const tap = (seat: Seat, card: C) => {
    if (!myTurn || seat !== st.turn) return;
    cue('card', p);
    // every card you choose is studied in Review this hand, as against the computer
    study.current.decisions.push({ before: st, card });
    if (host) commit(applyPlay(tableRef.current, seat, card, me.id));
    else toHost({ t: 'play', seat, card });
    // a hint is for one turn: the bulb goes off once you've played
    if (p.tips) update((x) => ({ ...x, tips: false }));
  };
  const dummyDown = st.tricks.length > 0 || st.trick.length > 0;
  // every seat says where it is and who is in it: West · Amy, North · Computer, You
  const nameOf = (seat: Seat) => (seat === mySeat ? t('seat.you') : `${seatName(seat)} · ${seats?.[seat] ? (away(seat) ? t('room.robotFor', { name: seats[seat]!.name }) : seats[seat]!.name) : t('room.robot')}`);
  const avatarOf = (seat: Seat) => seats?.[seat]?.avatar || (seats?.[seat] ? seats[seat]!.id : ROBOT_AVATAR[seat]);
  // your own hand, every hand you play from (as declarer you play dummy; if the computer declares and you are
  // dummy, you play both), and dummy for everyone once the opening lead is made
  const yours = SEAT_ORDER.filter((s) => s === mySeat || (controls(s) && (s !== dummy || dummyDown)));
  const faceUp: Seat[] = [...new Set([...yours, ...(dummyDown ? [dummy] : [])])];

  // your side's goal and tricks, whichever seat you sit in
  const defending = sideOf(viewer) !== sideOf(declarer);
  const need = tricksNeeded(setup.level);
  const us = defending ? st.defenderTricks : st.declarerTricks;
  const them = defending ? st.declarerTricks : st.defenderTricks;
  const goal = defending ? 14 - need : need;
  // the coach (the bulb) helps whoever plays declarer's cards: the plan before trick one, a tip each turn, the trump count
  const hints = p.tips;
  const forDeclarer = controls(declarer);
  const played = st.tricks.length * 4 + st.trick.length;
  const declarerTurn = myTurn && sideOf(st.turn) === sideOf(declarer);
  const plan = hints && forDeclarer && dummyDown && st.tricks.length === 0 && planSeen !== handKey ? planText(setup.strain, declarer, need, sureWinners(setup.deal[declarer], setup.deal[dummy]), losersBySuit(setup.deal[declarer], setup.deal[dummy], setup.strain === 'NT' ? undefined : setup.strain)) : null;
  const turnTip = hints && declarerTurn ? tipFor(st) : null;
  const tip = plan ?? turnTip;
  const tipShown = plan ? true : !!turnTip && tipClosedAt !== `${handKey}-${played}`;
  const tipEl = tipShown ? <TipBubble key={plan ? 'plan' : played} text={tip!} onClose={() => (plan ? setPlanSeen(handKey) : setTipClosedAt(`${handKey}-${played}`))} /> : null;
  // declarer claims the rest once every card left is a sure winner; the host checks it before anything happens
  const claim = () => (host ? commit(applyClaim(tableRef.current, me.id)) : toHost({ t: 'claim' }));
  const claimEl = declarerTurn && canClaimAll(st) ? <Btn title={t('play.claim')} kind="ghost" small onPress={claim} style={{ backgroundColor: '#FFFFFF' }} /> : null;

  // the running total from your side, when you keep count
  const score = table.score;
  const mineNS = sideOf(viewer) === 'NS';
  const header = (column: boolean) => (
    <TableHeader
      column={column}
      level={setup.level}
      strain={setup.strain}
      doubled={setup.doubled ?? 0}
      by={nameOf(declarer)}
      onExit={askLeave}
      exitLabel={t('room.leave')}
      chips={[
        { text: t('room.table', { code }) },
        ...(score ? [{ text: gameChip(score, viewer, done) }] : []),
        ...(p.showScore && score?.hands ? [{ text: t('score.totalLine', { we: mineNS ? score.we : score.they, they: mineNS ? score.they : score.we }) }] : []),
      ]}
      right={<GameControls />}
      inline={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
          {upTop && tipEl ? <View style={{ flexShrink: 1 }}>{tipEl}</View> : <GoalBar inline us={us} them={them} goal={goal} beat={defending} strain={setup.strain} />}
          {upTop ? claimEl : null}
        </View>
      }
      below={
        <View style={{ gap: 8, alignSelf: 'stretch' }}>
          <GoalBar us={us} them={them} goal={goal} beat={defending} strain={setup.strain} />
          {(hints || !!p.countPoints) && forDeclarer ? <CountStrip count={liveCount(st, setup.level)} column={column} /> : null}
          {upTop && (tipEl || claimEl) ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              {tipEl}
              {claimEl}
            </View>
          ) : null}
        </View>
      }
    />
  );

  // you chose your cards seeing only what a player sees; the review studies each choice with all four hands,
  // known to everyone once the hand is over
  const reviewDecisions = (full: RoomSetup): Decision[] => study.current.decisions.map((d) => ({ ...d, before: withHands(d.before, full.deal) }));

  // Review this hand scores best play on the sheet as it stood before the hand, from your side
  const before = sheetBefore.current.key === handKey ? sheetBefore.current.score : undefined;
  const fresh = table.fresh;
  const pointsFor: PointsFor | undefined =
    before && fresh
      ? (tricks, alt) => {
          const sign = mineNS ? 1 : -1;
          const full = { ...setup, deal: fresh.deal };
          if (!alt) return sign * bestPoints(before, fresh.board, full, tricks);
          const by = alt.declarer ?? declarer;
          const vul = ['Both', sideOf(by)].includes(vulOf(fresh));
          return sign * bestPoints(before, fresh.board, { ...full, level: alt.level ?? setup.level, strain: alt.strain ?? setup.strain, declarer: by, vul, doubled: alt.doubled ?? 0 }, tricks);
        }
      : undefined;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <TableFrame side={header(true)} details={header(false)}>
          <GameTable
            vignette
            trump={setup.strain}
            {...tableProps({
              st,
              viewer,
              faceUp,
              // each seat carries its side's tricks, beside the pair that won them, as against the computer
              seats: withTricks(seatInfo(nameOf, avatarOf), st, declarer, viewer),
              trick: showTrick,
              winner: lastWinner,
              turn: !done && !pause ? st.turn : null,
              active: myTurn ? st.turn : null,
              legal,
              onPlay: tap,
            })}
            bottomInset={8}
            keepAbove
            initials
            aboveHand={
              !upTop && (tipEl || claimEl) ? (
                <View style={{ width: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8 }} pointerEvents="box-none">
                  {tipEl ? <View style={{ flex: 1, minWidth: 0, maxWidth: 440 + UNDO_SLOT }}>{tipEl}</View> : null}
                  {claimEl}
                </View>
              ) : null
            }
            center={
              <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.tableInk, textAlign: 'center' }}>
                {done ? '' : pause ? t('room.wonTrick', { name: nameOf(lastWinner ?? 'S') }) : myTurn ? (st.turn !== viewer ? t('room.yourTurnDummy') : t('bid.yourTurn')) : t('room.toPlay', { name: nameOf(st.turn) })}
              </Text>
            }
          />
          {notice ? (
            <View pointerEvents="none" style={{ position: 'absolute', top: 8, left: 0, right: 0, alignItems: 'center' }}>
              <View style={{ backgroundColor: c.surface, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 14, maxWidth: 360 }}>
                <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink, textAlign: 'center' }}>{notice}</Text>
              </View>
            </View>
          ) : null}
          {!done && prompt(true) ? (
            <View pointerEvents="box-none" style={{ position: 'absolute', top: notice ? 48 : 8, left: 12, right: 12, alignItems: 'center', zIndex: 50 }}>
              {prompt(true)}
            </View>
          ) : null}
          {done && !table.score ? (
            <RoomResult
              setup={setup}
              declarer={declarer}
              by={nameOf(declarer)}
              tricks={st.declarerTricks}
              ours={sideOf(viewer) === sideOf(declarer)}
              showScore={p.showScore}
              host={host}
              onDeal={start}
              onReview={() => setReview({ hand: table.hand, setup, final: st, decisions: reviewDecisions(setup) })}
            />
          ) : null}
        </TableFrame>
      </View>
      {done && table.score && !pause ? (
        // the same end-of-hand screen as against the computer: what the hand was worth, why, and the score sheet, from your side
        <ResultScreen
          setup={setup}
          final={st}
          session={table.score}
          you={viewer}
          nameOf={(s) => seats?.[s]?.name ?? seatName(s)}
          onNew={host ? start : undefined}
          waiting={t('room.waitDeal')}
          onDebrief={() => setReview({ hand: table.hand, setup, final: st, decisions: reviewDecisions(setup) })}
          onExit={askLeave}
          exitTitle={t('room.leave')}
        />
      ) : null}
      {review && review.hand === table.hand ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 200 }}>
          <Debrief setup={review.setup} final={review.final} decisions={review.decisions} reviews={study.current.reviews} pointsFor={pointsFor} you={viewer} onBack={() => setReview(null)} />
        </View>
      ) : null}
    </View>
  );
  };

  return (
    <ThemeContext.Provider value={c}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        {stage()}
        {leaving ? <LeaveTable host={host} onLeave={onExit} onStay={() => setLeaving(false)} /> : null}
        {link && onLink ? (
          <LeaveForLink
            host={host}
            lobby={table.phase === 'lobby'}
            onLeave={() => {
              onExit();
              onLink(true);
            }}
            onStay={() => onLink(false)}
          />
        ) : null}
        {hostGone && !leaving && !link ? (
          <HostGone
            onLeave={onExit}
            onWait={() => {
              setHostGone(false);
              setWaitRound((n) => n + 1);
            }}
          />
        ) : null}
      </View>
    </ThemeContext.Provider>
  );
}

/** The end of a hand at a live table: a card in the middle of the screen, like the end of a hand against the computer. */
function RoomResult({ setup, declarer, by, tricks, ours, showScore, host, onDeal, onReview }: { setup: { level: number; strain: Strain; doubled?: 0 | 1 | 2; vul: boolean }; declarer: Seat; by: string; tricks: number; ours: boolean; showScore: boolean; host: boolean; onDeal: () => void; onReview: () => void }) {
  const c = useTheme();
  const need = setup.level + 6;
  const made = tricks >= need;
  const good = made === ours;
  const pts = duplicateScore({ level: setup.level, strain: setup.strain, doubled: setup.doubled ?? 0 }, tricks, setup.vul);
  const declSide = sideOf(declarer);
  // points go to the side that scored them: declarer's side when made, the defenders when it went down
  const ns = declSide === 'NS' ? Math.max(0, pts) : Math.max(0, -pts);
  const ew = declSide === 'EW' ? Math.max(0, pts) : Math.max(0, -pts);
  const red = setup.strain !== 'NT' && isRed(setup.strain);
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(10,14,30,0.35)', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 100 }}>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 440, backgroundColor: c.surface, borderRadius: radius.xl, overflow: 'hidden' }}>
        <View style={{ alignItems: 'center', paddingTop: 22, paddingBottom: 18, paddingHorizontal: 16 }}>
          <Text style={{ fontFamily: font.display, fontSize: 36, color: good ? c.good : c.bad }}>{good ? t('play.youWon') : t('play.youLost')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 8 }}>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>
              {setup.level}
              <Text style={{ color: red ? c.heart : c.ink }}>{setup.strain === 'NT' ? strainText(setup.strain) : SUIT_TEXT[setup.strain]}</Text>
              {setup.doubled === 2 ? 'XX' : setup.doubled === 1 ? 'X' : ''}
              <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}> {t('bid.by', { seat: by })}</Text>
            </Text>
            <View style={{ paddingVertical: 4, paddingHorizontal: 12, borderRadius: 999, backgroundColor: good ? c.goodSoft : c.badSoft }}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: good ? c.good : c.bad }}>
                {made ? (tricks > need ? t('play.madePlus', { n: tricks - need }) : t('play.made')) : t('play.down', { n: need - tricks })}
              </Text>
            </View>
          </View>
        </View>
        {showScore ? (
          <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.line }}>
            {([[t('side.NS'), ns], [t('side.EW'), ew]] as [string, number][]).map(([label, v], i) => (
              <View key={label} style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
                <Text style={{ fontFamily: font.number, fontSize: size.title, color: c.ink }}>{v}</Text>
                <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, marginTop: 2 }}>{label}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ padding: 16, paddingTop: 4 }}>
          {host ? <Btn title={t('room.dealAnother')} onPress={onDeal} /> : <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, textAlign: 'center', paddingVertical: 10 }}>{t('room.waitDeal')}</Text>}
          <Btn kind="ghost" title={t('play.review')} onPress={onReview} style={{ marginTop: 10 }} />
        </View>
      </View>
    </View>
  );
}

/** Where the game stands, for the table's header: Chicago's deal of four, or the games each side has won in the rubber. */
function gameChip(s: Session, viewer: Seat, handOver: boolean): string {
  if (s.mode === 'rubber') {
    const g = s.games ?? { NS: 0, EW: 0 };
    const mine = sideOf(viewer) === 'NS';
    return t('rubber.games', { we: mine ? g.NS : g.EW, they: mine ? g.EW : g.NS });
  }
  // the deal being played goes on the sheet with its last card, so a finished hand is already counted
  return t('chicago.dealOf', { n: Math.min(CHICAGO_DEALS, Math.max(1, dealsPlayed(s) + (handOver ? 0 : 1))), of: CHICAGO_DEALS });
}

/** A link was opened while at this table: leave the table for it, or stay. */
function LeaveForLink({ host, lobby, onLeave, onStay }: { host: boolean; lobby: boolean; onLeave: () => void; onStay: () => void }) {
  const c = useTheme();
  useBack(onStay);
  return (
    <FadeIn rise={0} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(15,20,40,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 310 }}>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, backgroundColor: c.surface, borderRadius: radius.xl, padding: 22, gap: 10 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{t('room.linkTitle')}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, lineHeight: size.body * 1.4, marginBottom: 8 }}>{t(lobby ? 'room.linkLobby' : host ? 'room.leaveHost' : 'room.leaveGuest')}</Text>
        <Btn title={t('room.stayHere')} onPress={onStay} />
        <Btn title={t('room.leaveAndOpen')} kind="ghost" onPress={onLeave} />
      </View>
    </FadeIn>
  );
}

/** The host has been away long enough that the game may not come back: leave, or keep waiting. */
function HostGone({ onLeave, onWait }: { onLeave: () => void; onWait: () => void }) {
  const c = useTheme();
  useBack(onWait);
  return (
    <FadeIn rise={0} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(15,20,40,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 300 }}>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, backgroundColor: c.surface, borderRadius: radius.xl, padding: 22, gap: 10 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{t('room.hostGoneTitle')}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, lineHeight: size.body * 1.4, marginBottom: 8 }}>{t('room.hostGoneBody')}</Text>
        <Btn title={t('room.keepWaiting')} onPress={onWait} />
        <Btn title={t('room.leave')} kind="ghost" onPress={onLeave} />
      </View>
    </FadeIn>
  );
}

/** Asked before leaving a table that is under way. */
function LeaveTable({ host, onLeave, onStay }: { host: boolean; onLeave: () => void; onStay: () => void }) {
  const c = useTheme();
  // back on the question keeps playing
  useBack(onStay);
  return (
    <FadeIn rise={0} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(15,20,40,0.45)', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 300 }}>
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 400, backgroundColor: c.surface, borderRadius: radius.xl, padding: 22, gap: 10 }}>
        <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink }}>{t('room.leaveTitle')}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, lineHeight: size.body * 1.4, marginBottom: 8 }}>{t(host ? 'room.leaveHost' : 'room.leaveGuest')}</Text>
        <Btn title={t('room.leave')} onPress={onLeave} />
        <Btn title={t('play.keepPlaying')} kind="ghost" onPress={onStay} />
      </View>
    </FadeIn>
  );
}
