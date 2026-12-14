/**
 * The deals of a sitting as a paper score pad, the kind kept by hand at the table: ruled lines, printed
 * We and They columns, and each deal written in by hand (3NT by you =, 4♠ by W −1: the others by their compass letter, as a pad has it) with its points
 * in the column of the side that scored them. The totals go under a heavy rule at the foot.
 * Chicago also lists the deals still to play, with who is vulnerable, as a pad prints them.
 */
import { ScrollView, Text, View } from 'react-native';
import { font, size, useTheme } from './theme';
import { isRed, SUIT_SYMBOL } from '../engine/cards';
import type { ScoreRow } from '../engine/scorePad';
import { CHICAGO_DEALS, chicagoDeal, type Vul } from '../engine/chicago';
import { seatName, strainText, t } from '../i18n';

/** Vulnerability as players write it: None, N-S, E-W, Both. */
export const vulText = (v: Vul) => (v === 'None' ? t('chicago.vulNone') : v === 'Both' ? t('chicago.vulBoth') : v === 'NS' ? 'N-S' : 'E-W');

/** A result as a scorecard writes it: = when made exactly, +1 over, −2 down. */
export const resultText = (r: number) => (r === 0 ? '=' : r > 0 ? `+${r}` : `−${-r}`);

/** Points for your side, signed: +400, −100, or 0. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

// the pad is paper whatever the app's colours: cream, a little dimmer when the app is dark
const PAPER = { light: '#FBF6E4', dark: '#E9E1CA' };
const RULE = '#BFD0E6'; // the faint blue lines
const PRINT = '#56678A'; // what the printer put on the pad
const PEN = '#1F2A44'; // what the player wrote
const PEN_RED = '#C0271F';

export function ScoreCard({ rows, maxRows = 6, chicago, total }: { rows: ScoreRow[]; maxRows?: number; chicago?: boolean; total?: { we: number; they: number } }) {
  const c = useTheme();
  const rowH = 44;
  const pending = chicago ? Array.from({ length: Math.max(0, CHICAGO_DEALS - rows.length) }, (_, j) => rows.length + j) : [];
  const numW = 28;
  // once best play has been worked out for a board, a third column shows it beside what was scored
  const showBest = rows.some((r) => r.best !== undefined);
  const colW = showBest ? 52 : 64;
  const hand = size.body + 8; // the handwriting face runs small
  const printed = { fontFamily: font.semibold, fontSize: size.tiny, letterSpacing: 1.2, color: PRINT } as const;
  const written = { fontFamily: font.hand, fontSize: hand, lineHeight: hand + 4, color: PEN } as const;
  const col = { width: colW, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderLeftWidth: 1, borderLeftColor: RULE } as const;
  // no hand writes dead level: each line leans a touch, the same way every time
  const lean = (i: number) => ({ transform: [{ rotate: `${[-0.8, 0.5, -0.3, 0.9][i % 4]}deg` }] });
  const points = (n: number, i: number) => (n ? <Text style={[written, lean(i + 1), { fontVariant: ['tabular-nums'] }, n > 999 ? { fontSize: hand - 3 } : null]}>{n}</Text> : null);
  return (
    <View style={{ marginVertical: 14, backgroundColor: c.dark ? PAPER.dark : PAPER.light, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(31,42,68,0.18)', overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 32, borderBottomWidth: 2, borderBottomColor: PRINT }}>
        <View style={{ flex: 1 }} />
        <View style={col}><Text style={printed}>{t('score.we').toUpperCase()}</Text></View>
        <View style={col}><Text style={printed}>{t('score.they').toUpperCase()}</Text></View>
        {showBest ? <View style={col}><Text style={printed}>{t('pts.best').toUpperCase()}</Text></View> : null}
      </View>
      <ScrollView style={{ maxHeight: rowH * maxRows }} ref={(r) => r?.scrollToEnd({ animated: false })} accessibilityLabel={t('score.title')}>
        {rows.map((r, i) => {
          const k = r.contract;
          const red = !!k && k.strain !== 'NT' && isRed(k.strain);
          const pts = r.we - r.they;
          return (
            <View key={i} accessible accessibilityLabel={`${chicago ? i + 1 : r.board}. ${k ? `${k.level}${strainText(k.strain)}${k.doubled === 2 ? 'XX' : k.doubled === 1 ? 'X' : ''} ${k.declarer === 'S' ? t('bid.byYou') : t('bid.by', { seat: seatName(k.declarer) })} ${resultText(r.result)}` : t('bid.passedOut')}. ${signed(pts)}`} style={{ flexDirection: 'row', alignItems: 'center', height: rowH, borderTopWidth: i ? 1 : 0, borderTopColor: RULE }}>
              <Text style={[printed, { width: numW, textAlign: 'center', letterSpacing: 0 }]}>{chicago ? i + 1 : r.board}</Text>
              <Text numberOfLines={1} style={[written, lean(i), { flex: 1 }]}>
                {k ? (
                  <>
                    {k.level}
                    {k.strain === 'NT' ? strainText('NT') : <Text style={{ fontFamily: font.regular, fontSize: hand - 6, color: red ? PEN_RED : PEN }}>{SUIT_SYMBOL[k.strain]}</Text>}
                    {k.doubled === 2 ? 'XX' : k.doubled === 1 ? 'X' : ''} {k.declarer === 'S' ? t('bid.byYou') : t('bid.by', { seat: seatName(k.declarer).charAt(0) })} {resultText(r.result)}
                  </>
                ) : (
                  t('bid.passedOut')
                )}
              </Text>
              <View style={col}>{points(r.we, i)}</View>
              <View style={col}>{points(r.they, i + 2)}</View>
              {showBest ? (
                <View style={col}>{r.best === undefined ? null : <Text style={[written, lean(i + 3), { fontSize: hand - 3, color: r.best !== pts ? PEN_RED : PRINT, fontVariant: ['tabular-nums'] }]}>{signed(r.best)}</Text>}</View>
              ) : null}
            </View>
          );
        })}
        {/* deals still to play: the number and who is vulnerable, as the pad prints them */}
        {pending.map((k) => (
          <View key={`p${k}`} style={{ flexDirection: 'row', alignItems: 'center', height: rowH, borderTopWidth: k ? 1 : 0, borderTopColor: RULE }}>
            <Text style={[printed, { width: numW, textAlign: 'center', letterSpacing: 0, opacity: 0.6 }]}>{k + 1}</Text>
            <Text style={[printed, { flex: 1, letterSpacing: 0, fontFamily: font.regular, opacity: 0.7 }]}>{t('score.vulLine', { v: vulText(chicagoDeal(k).vul) })}</Text>
            <View style={col} />
            <View style={col} />
            {showBest ? <View style={col} /> : null}
          </View>
        ))}
      </ScrollView>
      {/* the totals, under a heavy rule at the foot of the pad */}
      {total ? (
        <View accessible accessibilityLabel={`${t('score.total')}: ${t('score.totalLine', { we: total.we, they: total.they })}`} style={{ flexDirection: 'row', alignItems: 'center', height: rowH + 6, borderTopWidth: 2, borderTopColor: PRINT }}>
          <Text style={[printed, { flex: 1, paddingLeft: numW }]}>{t('score.total').toUpperCase()}</Text>
          <View style={col}><Text style={[written, lean(1), { fontSize: hand + 4, lineHeight: hand + 8, fontVariant: ['tabular-nums'] }]}>{total.we}</Text></View>
          <View style={col}><Text style={[written, lean(2), { fontSize: hand + 4, lineHeight: hand + 8, fontVariant: ['tabular-nums'] }]}>{total.they}</Text></View>
          {showBest ? <View style={col} /> : null}
        </View>
      ) : null}
    </View>
  );
}
