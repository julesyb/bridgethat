/**
 * The deals of a sitting as a short list: deal number, contract and result as a scorecard writes them
 * (3NT by you =, 4♠ by West −1), and the points for your side on the right (+400, −100).
 * Chicago also lists the deals still to play, with who is vulnerable.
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

export function ScoreCard({ rows, maxRows = 6, chicago, total }: { rows: ScoreRow[]; maxRows?: number; chicago?: boolean; total?: { we: number; they: number } }) {
  const c = useTheme();
  const rowH = 44;
  const last = rows.length - 1;
  const pending = chicago ? Array.from({ length: Math.max(0, CHICAGO_DEALS - rows.length) }, (_, j) => rows.length + j) : [];
  const numW = 28;
  // once best play has been worked out for a board, a second column shows it beside what you scored
  const showBest = rows.some((r) => r.best !== undefined);
  const ptsW = 58;
  return (
    <View>
    <ScrollView style={{ maxHeight: rowH * (maxRows + (showBest ? 1 : 0)) }} ref={(r) => r?.scrollToEnd({ animated: false })} accessibilityLabel={t('score.title')}>
      {showBest ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 30 }}>
          <View style={{ flex: 1 }} />
          <Text style={{ width: ptsW, textAlign: 'right', fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('pts.you')}</Text>
          <Text style={{ width: ptsW, textAlign: 'right', fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('pts.best')}</Text>
        </View>
      ) : null}
      {rows.map((r, i) => {
        const k = r.contract;
        const red = !!k && k.strain !== 'NT' && isRed(k.strain);
        const pts = r.we - r.they;
        const strong = i === last;
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', height: rowH, borderTopWidth: i || showBest ? 1 : 0, borderTopColor: c.line }}>
            <Text style={{ width: numW, fontFamily: font.regular, fontSize: size.small, color: c.inkSoft }}>{chicago ? i + 1 : r.board}</Text>
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: strong ? font.semibold : font.regular, fontSize: size.small, color: c.ink }}>
              {k ? (
                <>
                  {k.level}
                  <Text style={{ color: red ? c.heart : c.ink }}>{k.strain === 'NT' ? strainText('NT') : SUIT_SYMBOL[k.strain]}</Text>
                  {k.doubled === 2 ? 'XX' : k.doubled === 1 ? 'X' : ''}
                  <Text style={{ fontFamily: font.regular, color: c.inkSoft }}> {k.declarer === 'S' ? t('bid.byYou') : t('bid.by', { seat: seatName(k.declarer) })} </Text>
                  {resultText(r.result)}
                </>
              ) : (
                <Text style={{ color: c.inkSoft }}>{t('bid.passedOut')}</Text>
              )}
            </Text>
            <Text style={{ width: showBest ? ptsW : undefined, textAlign: 'right', fontFamily: font.number, fontSize: size.small, color: pts > 0 ? c.good : pts < 0 ? c.bad : c.inkSoft, fontVariant: ['tabular-nums'] }}>{signed(pts)}</Text>
            {showBest ? (
              <Text style={{ width: ptsW, textAlign: 'right', fontFamily: font.number, fontSize: size.small, color: r.best !== undefined && r.best !== pts ? c.ink : c.inkSoft, fontVariant: ['tabular-nums'] }}>{r.best === undefined ? '' : signed(r.best)}</Text>
            ) : null}
          </View>
        );
      })}
      {pending.map((k) => (
        <View key={`p${k}`} style={{ flexDirection: 'row', alignItems: 'center', height: rowH, borderTopWidth: k ? 1 : 0, borderTopColor: c.line }}>
          <Text style={{ width: numW, fontFamily: font.regular, fontSize: size.small, color: c.inkFaint }}>{k + 1}</Text>
          <Text style={{ flex: 1, fontFamily: font.regular, fontSize: size.small, color: c.inkFaint }}>{t('score.vulLine', { v: vulText(chicagoDeal(k).vul) })}</Text>
        </View>
      ))}
    </ScrollView>
    {/* the running total, as the last line of the sheet */}
    {total ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', height: rowH, borderTopWidth: 1, borderTopColor: c.line }}>
        <Text style={{ flex: 1, fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{t('score.total')}</Text>
        <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink, fontVariant: ['tabular-nums'] }}>{t('score.totalLine', { we: total.we, they: total.they })}</Text>
      </View>
    ) : null}
    </View>
  );
}
