import React, { Fragment } from 'react';
import { SUIT_TEXT } from './glyph';
/**
 * The deals of a sitting as a paper score pad, the kind kept by hand at the table: ruled lines, printed
 * Us and Them columns, and each deal written in by hand (3NT by you =, 4♠ by W −1: the others by their compass letter, as a pad has it) with its points
 * in the column of the side that scored them. The totals go under a heavy rule at the foot.
 * Chicago also lists the deals still to play, with who is vulnerable, as a pad prints them.
 */
import { ScrollView, Text, View } from 'react-native';
import { font, lean, paper, size, useTheme } from './theme';
import { useLayout } from './layout';
import { isRed, sideOf, type Seat, type Strain } from '../engine/cards';
import type { ScoreRow } from '../engine/scorePad';
import { CHICAGO_DEALS, chicagoDeal, type Vul } from '../engine/chicago';
import { rubberPad, type PadEntry } from '../engine/rubber';
import { seatName, strainText, suitWord, t } from '../i18n';

/** Vulnerability as players write it: None, N-S, E-W, Both. */
export const vulText = (v: Vul) => (v === 'None' ? t('chicago.vulNone') : v === 'Both' ? t('chicago.vulBoth') : v === 'NS' ? 'N-S' : 'E-W');

/** A result as a scorecard writes it: = when made exactly, +1 over, −2 down. */
export const resultText = (r: number) => (r === 0 ? '=' : r > 0 ? `+${r}` : `−${-r}`);

/** Points for your side, signed: +400, −100, or 0. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

const { rule: RULE, print: PRINT, pen: PEN, penRed: PEN_RED } = paper;
const PAPER = paper;

export function ScoreCard({ rows, maxRows = 6, chicago, rubber, total, you = 'S' }: { rows: ScoreRow[]; maxRows?: number; chicago?: boolean; rubber?: boolean; /** already from `you`'s side: We first */ total?: { we: number; they: number }; /** whose sheet it is: their side is We, and their own contracts read "by you" (South against the computer; any seat with friends) */ you?: Seat }) {
  const c = useTheme();
  const { width } = useLayout();
  if (rubber) return <RubberSheet rows={rows} total={total} you={you} />;
  // rows keep North-South in `we`; the sheet puts the viewer's own side in the We column
  const us = sideOf(you);
  const mine = (r: ScoreRow) => (us === 'NS' ? [r.we, r.they] : [r.they, r.we]);
  const rowH = 44;
  const pending = chicago ? Array.from({ length: Math.max(0, CHICAGO_DEALS - rows.length) }, (_, j) => rows.length + j) : [];
  // a narrow phone gives the score columns a little less, so the contract ("1♦ by N +1") is written out in full
  const narrow = width < 360;
  const numW = narrow ? 22 : 28;
  const colW = narrow ? 52 : 64;
  const hand = size.body + 8; // the handwriting face runs small
  const printed = { fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.2, color: PRINT } as const;
  // the handwriting runs past its own box on the right, and iOS clips it there, so the text gets room to finish its stroke
  const written = { fontFamily: font.hand, fontSize: hand, lineHeight: hand + 4, color: PEN, paddingHorizontal: 4 } as const;
  const col = { width: colW, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: RULE } as const;
  const points = (n: number, i: number) => (n ? <Text style={[written, lean(i + 1), { fontVariant: ['tabular-nums'] }, n > 999 ? { fontSize: hand - 3 } : null]}>{n}</Text> : null);
  return (
    <View style={{ marginVertical: 14, backgroundColor: c.dark ? PAPER.dark : PAPER.light, borderRadius: 6, borderWidth: 1, borderColor: paper.edge, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 32, borderBottomWidth: 2, borderBottomColor: PRINT }}>
        <View style={{ flex: 1 }} />
        <View style={col}><Text style={printed}>{t('score.we').toUpperCase()}</Text></View>
        <View style={col}><Text style={printed}>{t('score.they').toUpperCase()}</Text></View>
      </View>
      <ScrollView style={{ maxHeight: rowH * maxRows }} ref={(r) => r?.scrollToEnd({ animated: false })} accessibilityLabel={t('score.title')}>
        {rows.map((r, i) => {
          const k = r.contract;
          const red = !!k && k.strain !== 'NT' && isRed(k.strain);
          // honors and the rubber bonus are written on lines of their own, as on a paper pad
          const extras: { label: string; we: number; they: number }[] = [];
          if (r.honors) extras.push({ label: t('score.honors'), we: r.honors.side === us ? r.honors.points : 0, they: r.honors.side !== us ? r.honors.points : 0 });
          if (r.bonus) { const ours = !!k && sideOf(k.declarer) === us; extras.push({ label: t('score.rubberBonus'), we: ours ? r.bonus : 0, they: ours ? 0 : r.bonus }); }
          const [rw, rt] = mine(r);
          const we = rw - extras.reduce((n, x) => n + x.we, 0);
          const they = rt - extras.reduce((n, x) => n + x.they, 0);
          const pts = rw - rt;
          return (
            <Fragment key={i}>
            <View accessible accessibilityLabel={`${chicago ? i + 1 : r.board}. ${k ? `${contractSpoken(k)} ${k.declarer === you ? t('bid.byYou') : t('bid.by', { seat: seatName(k.declarer) })} ${resultText(r.result)}` : t('bid.passedOut')}. ${signed(pts)}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH, borderTopWidth: i ? 1 : 0, borderTopColor: RULE }}>
              <Text style={[printed, { width: numW, textAlign: 'center', letterSpacing: 0 }]}>{chicago ? i + 1 : r.board}</Text>
              <Text numberOfLines={1} style={[written, lean(i), { flex: 1 }]}>
                {k ? (
                  <>
                    {k.level}
                    {k.strain === 'NT' ? strainText('NT') : <Text style={{ fontFamily: font.regular, fontSize: hand - 6, color: red ? PEN_RED : PEN }}>{SUIT_TEXT[k.strain]}</Text>}
                    {k.doubled === 2 ? 'XX' : k.doubled === 1 ? 'X' : ''} {k.declarer === you ? t('bid.byYou') : t('bid.by', { seat: seatName(k.declarer).charAt(0) })} {resultText(r.result)}
                  </>
                ) : (
                  t('bid.passedOut')
                )}
              </Text>
              <View style={col}>{points(we, i)}</View>
              <View style={col}>{points(they, i + 2)}</View>
            </View>
            {extras.map((x, j) => (
              <View key={j} accessible accessibilityLabel={`${x.label}: ${x.we || x.they}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH, borderTopWidth: 1, borderTopColor: RULE }}>
                <View style={{ width: numW }} />
                <Text numberOfLines={1} style={[written, lean(i + j + 1), { flex: 1 }]}>{x.label}</Text>
                <View style={col}>{points(x.we, i + j + 1)}</View>
                <View style={col}>{points(x.they, i + j + 3)}</View>
              </View>
            ))}
            </Fragment>
          );
        })}
        {/* deals still to play: the number and who is vulnerable, as the pad prints them */}
        {pending.map((k) => (
          <View key={`p${k}`} style={{ flexDirection: 'row', alignItems: 'center', height: rowH, borderTopWidth: k ? 1 : 0, borderTopColor: RULE }}>
            <Text style={[printed, { width: numW, textAlign: 'center', letterSpacing: 0, opacity: 0.6 }]}>{k + 1}</Text>
            <Text style={[printed, { flex: 1, letterSpacing: 0, fontFamily: font.regular, opacity: 0.7 }]}>{t('score.vulLine', { v: vulText(chicagoDeal(k).vul) })}</Text>
            <View style={col} />
            <View style={col} />
          </View>
        ))}
      </ScrollView>
      {/* the totals, under a heavy rule at the foot of the pad */}
      {total ? (
        <View accessible accessibilityLabel={`${t('score.total')}: ${t('score.totalLine', { we: total.we, they: total.they })}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH + 6, borderTopWidth: 2, borderTopColor: PRINT }}>
          <Text style={[printed, { flex: 1, paddingLeft: numW }]}>{t('score.total').toUpperCase()}</Text>
          <View style={col}><Text style={[written, lean(1), { fontSize: hand + 4, lineHeight: hand + 8, fontVariant: ['tabular-nums'] }]}>{total.we}</Text></View>
          <View style={col}><Text style={[written, lean(2), { fontSize: hand + 4, lineHeight: hand + 8, fontVariant: ['tabular-nums'] }]}>{total.they}</Text></View>
        </View>
      ) : null}
    </View>
  );
}

/**
 * A rubber as it is kept on paper: a heavy line across the middle. Below it, the trick score of each contract
 * bid and made, with a rule drawn under each game. Above it, everything else, written upwards from the line:
 * overtricks, the double's bonus, slam bonuses, undertricks, honors and the rubber bonus.
 */
function RubberSheet({ rows, total, you }: { rows: ScoreRow[]; total?: { we: number; they: number }; you: Seat }) {
  const c = useTheme();
  const us = sideOf(you);
  const pad = rubberPad(rows);
  const rowH = 34;
  const colW = 64;
  const hand = size.body + 6;
  const printed = { fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.2, color: PRINT } as const;
  const written = { fontFamily: font.hand, fontSize: hand, lineHeight: hand + 4, color: PEN, paddingHorizontal: 4 } as const;
  const note = { fontFamily: font.regular, fontSize: size.tiny, color: PRINT, opacity: 0.85 } as const;
  const col = (left?: boolean) => ({ width: colW, alignSelf: 'stretch' as const, alignItems: 'center' as const, justifyContent: 'center' as const, borderLeftWidth: left ? 2 : 0, borderLeftColor: PRINT });
  const kindText = (e: PadEntry) => t(`pad.${e.kind}` as Parameters<typeof t>[0]);
  const contractText = (e: PadEntry) => {
    const k = rows[e.row]?.contract;
    if (!k) return '';
    return (
      <>
        {k.level}
        {k.strain === 'NT' ? strainText('NT') : <Text style={{ color: isRed(k.strain) ? PEN_RED : PEN }}>{SUIT_TEXT[k.strain]}</Text>}
        {k.doubled === 2 ? 'XX' : k.doubled === 1 ? 'X' : ''} {k.declarer === you ? t('bid.byYou') : t('bid.by', { seat: seatName(k.declarer).charAt(0) })}
      </>
    );
  };
  const contractLabel = (e: PadEntry) => {
    const k = rows[e.row]?.contract;
    return k ? `${contractSpoken(k)} ${k.declarer === you ? t('bid.byYou') : t('bid.by', { seat: seatName(k.declarer) })}` : '';
  };
  const line = (e: PadEntry, label: React.ReactNode, spoken: string, i: number, key: string) => (
    <View key={key} accessible accessibilityLabel={`${spoken}: ${e.points} ${e.side === us ? t('score.we') : t('score.they')}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH }}>
      <Text numberOfLines={1} style={[note, { flex: 1, paddingLeft: 6 }]}>{label}</Text>
      <View style={col()}>{e.side === us ? <Text style={[written, lean(i), { fontVariant: ['tabular-nums'] }]}>{e.points}</Text> : null}</View>
      <View style={col(true)}>{e.side !== us ? <Text style={[written, lean(i + 2), { fontVariant: ['tabular-nums'] }]}>{e.points}</Text> : null}</View>
    </View>
  );
  // an empty half still shows the two columns, so the pad keeps its shape
  const blank = (key: string) => (
    <View key={key} style={{ flexDirection: 'row', height: rowH / 2 }}>
      <View style={{ flex: 1 }} />
      <View style={col()} />
      <View style={col(true)} />
    </View>
  );
  return (
    <View accessibilityLabel={t('score.title')} style={{ marginVertical: 14, backgroundColor: c.dark ? PAPER.dark : PAPER.light, borderRadius: 6, borderWidth: 1, borderColor: paper.edge, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 32, borderBottomWidth: 1, borderBottomColor: RULE }}>
        <View style={{ flex: 1 }} />
        <View style={col()}><Text style={printed}>{t('score.we').toUpperCase()}</Text></View>
        <View style={col(true)}><Text style={printed}>{t('score.they').toUpperCase()}</Text></View>
      </View>
      {/* above the line: written upwards, so the latest is at the top */}
      {pad.above.length ? pad.above.slice().reverse().map((e, i) => line(e, kindText(e), kindText(e), i, `a${i}`)) : blank('a')}
      {/* the line */}
      <View accessibilityLabel={t('pad.line')} style={{ height: 3, backgroundColor: PRINT }} />
      {/* below the line: each game ruled off once it is won */}
      {pad.games.map((g, gi) => (
        <View key={`g${gi}`} style={{ borderBottomWidth: gi < pad.games.length - 1 || done(g) ? 1.5 : 0, borderBottomColor: PRINT }}>
          {g.length ? g.map((e, i) => line(e, contractText(e), contractLabel(e), gi + i, `b${gi}-${i}`)) : blank(`b${gi}`)}
        </View>
      ))}
      {total ? (
        <View accessible accessibilityLabel={`${t('score.total')}: ${t('score.totalLine', { we: total.we, they: total.they })}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH + 10, borderTopWidth: 2, borderTopColor: PRINT }}>
          <Text style={[printed, { flex: 1, paddingLeft: 6 }]}>{t('score.total').toUpperCase()}</Text>
          <View style={col()}><Text style={[written, lean(1), { fontSize: hand + 4, lineHeight: hand + 8, fontVariant: ['tabular-nums'] }]}>{total.we}</Text></View>
          <View style={col(true)}><Text style={[written, lean(2), { fontSize: hand + 4, lineHeight: hand + 8, fontVariant: ['tabular-nums'] }]}>{total.they}</Text></View>
        </View>
      ) : null}
    </View>
  );
}

/** A block below the line that reached game: 100 trick points for one side. */
const done = (g: PadEntry[]) => (['NS', 'EW'] as const).some((s) => g.filter((e) => e.side === s).reduce((n, e) => n + e.points, 0) >= 100);

/** A contract as a screen reader should say it: "4 spades doubled", not "4♠X". */
function contractSpoken(k: { level: number; strain: Strain; doubled?: number }): string {
  const strain = k.strain === 'NT' ? t('table.noTrumps') : suitWord(k.strain);
  const dbl = k.doubled === 2 ? ` ${t('call.redoubleSpoken')}` : k.doubled === 1 ? ` ${t('call.doubleSpoken')}` : '';
  return `${k.level} ${strain}${dbl}`;
}
