/**
 * The card table. You always sit South. Partner sits North, opponents East and West.
 * Used for in-seat lessons, deal diagrams and Play a Hand.
 */
import { useMemo, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { font, radius, size, useTheme } from './theme';
import { CallText, CardFace, FanHand, HandView } from './bridge';
import { parseHand, parseCard, partnerOf, SEAT_NAME, type Card, type Seat, sameCard } from '../engine/cards';
import type { DealDiagram } from '../content/types';


/** Role names from one player's point of view (pass and play hands the device around). */
function roleFor(seat: Seat, viewer: Seat): string {
  if (seat === viewer) return 'You';
  return seat === partnerOf(viewer) ? 'Partner' : 'Opponent';
}

type HandInput = string | Card[] | undefined;

function toCards(h: HandInput): Card[] | null {
  if (h === undefined) return null;
  if (typeof h !== 'string') return h;
  try {
    return parseHand(h);
  } catch {
    return null;
  }
}

export interface TableProps {
  hands?: Partial<Record<Seat, HandInput>>;
  hidden?: Partial<Record<Seat, number>>;
  trick?: { seat: Seat; card: Card | string }[];
  bids?: Partial<Record<Seat, string>>;
  contract?: string;
  centerNote?: string;
  highlight?: Seat[];
  /** Seat that is "on turn" (small dot). */
  turn?: Seat;
  winner?: Seat | null;
  onSeat?: (s: Seat) => void;
  onCard?: (seat: Seat, c: Card) => void;
  isEnabled?: (seat: Seat, c: Card) => boolean;
  isDimmed?: (seat: Seat, c: Card) => boolean;
  ringFor?: (seat: Seat, c: Card) => string | undefined;
  /** Show East/West face-up hands as compact text (narrow screens). */
  compactSides?: boolean;
  footer?: ReactNode;
  /** whose point of view the role labels use (default South) */
  viewer?: Seat;
}

function SeatTag({ seat, viewer, highlight, turn, bid, onPress, winner }: { seat: Seat; viewer: Seat; highlight?: boolean; turn?: boolean; bid?: string; onPress?: () => void; winner?: boolean }) {
  const c = useTheme();
  const you = seat === viewer;
  const side = seat === 'E' || seat === 'W';
  const partner = seat === partnerOf(viewer);
  const dot = you ? c.primary : partner ? c.primary : c.inkSoft;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={`${SEAT_NAME[seat]} (${roleFor(seat, viewer)})`}
      style={{ alignItems: 'center', gap: 4 }}
    >
      <View style={{ flexDirection: side ? 'column' : 'row', alignItems: 'center', gap: side ? 2 : 6, backgroundColor: highlight ? c.accentSoft : c.surface, borderRadius: side ? 16 : radius.chip, paddingVertical: side ? 8 : 5, paddingLeft: side ? 8 : 6, paddingRight: side ? 8 : 12, minWidth: side ? 64 : undefined, minHeight: 44, justifyContent: 'center', borderWidth: highlight ? 2 : 1, borderColor: highlight ? c.accent : c.line }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: you || partner ? c.primarySoft : c.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.bold, fontSize: 11, color: dot }}>{seat}</Text>
        </View>
        <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, color: c.ink }}>{roleFor(seat, viewer)}</Text>
        {turn ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.accent }} /> : null}
        {winner ? <Text style={{ fontFamily: font.medium, fontSize: 11, color: c.accent }}>won</Text> : null}
      </View>
      {bid ? (
        <View style={{ backgroundColor: c.surface, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 2, borderWidth: 1, borderColor: c.line }}>
          <CallText call={bid} size={15} />
        </View>
      ) : null}
    </Pressable>
  );
}

function Backs({ n, vertical }: { n: number; vertical?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: vertical ? 'column' : 'row' }}>
      {Array.from({ length: Math.min(n, 13) }).map((_, i) => (
        <View key={i} style={{ width: vertical ? 26 : 16, height: vertical ? 16 : 26, borderRadius: 3, backgroundColor: c.cardBack, borderWidth: 1, borderColor: c.cardFace, marginLeft: !vertical && i ? -8 : 0, marginTop: vertical && i ? -10 : 0 }} />
      ))}
    </View>
  );
}

export function Table(props: TableProps) {
  const c = useTheme();
  const { hands = {}, hidden = {}, trick = [], bids = {}, highlight = [] } = props;
  const parsed = useMemo(() => ({ N: toCards(hands.N), E: toCards(hands.E), S: toCards(hands.S), W: toCards(hands.W) }), [hands.N, hands.E, hands.S, hands.W]);
  const cards = (s: Seat) => parsed[s];
  const tag = (s: Seat) => (
    <SeatTag seat={s} viewer={props.viewer ?? 'S'} highlight={highlight.includes(s)} turn={props.turn === s} bid={bids[s]} winner={props.winner === s} onPress={props.onSeat ? () => props.onSeat!(s) : undefined} />
  );
  const sideHand = (s: Seat) => {
    const cs = cards(s);
    if (cs) return <HandView hand={cs} compact />;
    if (hidden[s]) return <Backs n={hidden[s]!} vertical />;
    return null;
  };
  const pos: Record<Seat, object> = {
    N: { left: '50%', marginLeft: -23, top: 6 },
    S: { left: '50%', marginLeft: -23, bottom: 6 },
    W: { left: 10, top: '50%', marginTop: -33 },
    E: { right: 10, top: '50%', marginTop: -33 },
  };
  const north = cards('N');
  const south = cards('S');
  return (
    <View style={{ gap: 8 }}>
      {/* North */}
      <View style={{ alignItems: 'center', gap: 6 }}>
        {tag('N')}
        {north ? (
          <FanHand cards={north} small maxWidth={360} onPick={props.onCard ? (cd) => props.onCard!('N', cd) : undefined} isEnabled={props.isEnabled ? (cd) => props.isEnabled!('N', cd) : undefined} isDimmed={props.isDimmed ? (cd) => props.isDimmed!('N', cd) : undefined} ringFor={props.ringFor ? (cd) => props.ringFor!('N', cd) : undefined} />
        ) : hidden.N ? (
          <Backs n={hidden.N} />
        ) : null}
      </View>
      {/* West | table | East */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ alignItems: 'center', gap: 6, width: props.compactSides && cards('W') ? 96 : 70 }}>
          {tag('W')}
          {sideHand('W')}
        </View>
        <View style={{ flex: 1, height: 170, backgroundColor: c.table, borderRadius: 28, borderWidth: 3, borderColor: c.tableRim, overflow: 'hidden' }}>
          {props.contract || props.centerNote ? (
            <View style={{ position: 'absolute', left: 0, right: 0, top: '50%', marginTop: -16, alignItems: 'center' }}>
              {props.contract ? <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink, opacity: trick.length ? 0.25 : 0.8 }}>{props.contract}</Text> : null}
              {props.centerNote ? <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft, opacity: trick.length ? 0.25 : 1 }}>{props.centerNote}</Text> : null}
            </View>
          ) : null}
          {trick.map((t) => {
            const card = typeof t.card === 'string' ? parseCard(t.card) : t.card;
            return (
              <View key={t.seat} style={[{ position: 'absolute' }, pos[t.seat]]}>
                <CardFace card={card} ring={props.winner === t.seat ? c.accent : undefined} />
              </View>
            );
          })}
        </View>
        <View style={{ alignItems: 'center', gap: 6, width: props.compactSides && cards('E') ? 96 : 70 }}>
          {tag('E')}
          {sideHand('E')}
        </View>
      </View>
      {/* South */}
      <View style={{ alignItems: 'center', gap: 4 }}>
        {south ? (
          <FanHand cards={south} onPick={props.onCard ? (cd) => props.onCard!('S', cd) : undefined} isEnabled={props.isEnabled ? (cd) => props.isEnabled!('S', cd) : undefined} isDimmed={props.isDimmed ? (cd) => props.isDimmed!('S', cd) : undefined} ringFor={props.ringFor ? (cd) => props.ringFor!('S', cd) : undefined} />
        ) : hidden.S ? (
          <Backs n={hidden.S} />
        ) : null}
        {tag('S')}
      </View>
      {props.footer}
    </View>
  );
}


export function cardIn(list: string[], c: Card): boolean {
  return list.some((x) => sameCard(parseCard(x), c));
}

/** A deal diagram from lesson content, drawn on the table. */
export function Diagram({ d }: { d: DealDiagram }) {
  const c = useTheme();
  return (
    <View style={{ marginVertical: 10 }}>
      <Table hands={{ N: d.N, E: d.E, S: d.S, W: d.W }} contract={d.contract} centerNote={d.lead} compactSides />
      {d.caption ? <Text style={{ fontFamily: font.regular, color: c.inkSoft, fontSize: size.small, textAlign: 'center', marginTop: 6 }}>{d.caption}</Text> : null}
    </View>
  );
}
