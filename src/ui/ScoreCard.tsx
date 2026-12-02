/**
 * The score sheet for a sitting, as bridge players keep it: one line per board with the contract, who played it,
 * the result, and the points in the We or They column. The latest board is last and marked; totals underneath.
 * Chicago (`chicago`): the deal number and who is vulnerable, with the deals still to play greyed out to 4.
 */
import { ScrollView, Text, View } from 'react-native';
import { font, size, useTheme } from './theme';
import { isRed, SUIT_SYMBOL } from '../engine/cards';
import type { ScoreRow } from '../engine/scorePad';
import { CHICAGO_DEALS, chicagoDeal, type Vul } from '../engine/chicago';
import { seatName, strainText, t } from '../i18n';

/** Vulnerability seen from your side (North-South): None, Us, Them, Both. */
const vulLabel = (v: Vul) => t(v === 'None' ? 'chicago.vulNone' : v === 'Both' ? 'chicago.vulBoth' : v === 'NS' ? 'chicago.vulUs' : 'chicago.vulThem');

export function ScoreCard({ rows, we, they, maxRows = 6, chicago }: { rows: ScoreRow[]; we: number; they: number; maxRows?: number; chicago?: boolean }) {
  const c = useTheme();
  const cell = { fontFamily: font.regular, fontSize: size.small, color: c.ink } as const;
  const head = { fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft } as const;
  const num = { flex: 0.8, textAlign: 'right' as const };
  const rowH = size.small * 2.6;
  const last = rows.length - 1;
  // Chicago swaps the board number for the deal and adds who is vulnerable
  const first = chicago ? 0.55 : 0.7;
  const vulW = 1.25;
  const contractW = chicago ? 1.2 : 1.6;
  const resultW = 1.1;
  const pending = chicago ? Array.from({ length: Math.max(0, CHICAGO_DEALS - rows.length) }, (_, j) => rows.length + j) : [];
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 }} accessibilityLabel={t('score.title')}>
      <View style={{ flexDirection: 'row', paddingBottom: 6 }}>
        <Text style={[head, { flex: first }]}>{chicago ? t('score.deal') : t('score.board')}</Text>
        {chicago ? <Text numberOfLines={1} style={[head, { flex: vulW }]}>{t('score.vul')}</Text> : null}
        <Text style={[head, { flex: contractW }]}>{t('score.contract')}</Text>
        <Text style={[head, { flex: resultW }]}>{t('score.result')}</Text>
        <Text style={[head, num]}>{t('score.we')}</Text>
        <Text style={[head, num]}>{t('score.they')}</Text>
      </View>
      {/* older boards scroll; the newest is always in view */}
      <ScrollView style={{ maxHeight: rowH * maxRows }} ref={(r) => r?.scrollToEnd({ animated: false })}>
        {rows.map((r, i) => {
          const k = r.contract;
          const red = !!k && k.strain !== 'NT' && isRed(k.strain);
          const result = !k ? '' : r.result > 0 ? t('play.madePlus', { n: r.result }) : r.result === 0 ? t('play.made') : t('play.down', { n: -r.result });
          const weight = i === last ? font.semibold : font.regular;
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: i === last ? c.surfaceAlt : 'transparent', marginHorizontal: -8, paddingHorizontal: 8 }}>
              <Text style={[cell, { flex: first, fontFamily: weight }]}>{chicago ? i + 1 : r.board}</Text>
              {chicago ? <Text style={[cell, { flex: vulW, color: c.inkSoft }]}>{r.vul ? vulLabel(r.vul) : ''}</Text> : null}
              <View style={{ flex: contractW }}>
                {k ? (
                  <>
                    <Text style={[cell, { fontFamily: font.semibold }]}>
                      {k.level}
                      <Text style={{ color: red ? c.heart : c.ink }}>{k.strain === 'NT' ? strainText('NT') : SUIT_SYMBOL[k.strain]}</Text>
                      {k.doubled === 2 ? 'XX' : k.doubled === 1 ? 'X' : ''}
                    </Text>
                    <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>{k.declarer === 'S' ? t('bid.byYou') : t('bid.by', { seat: seatName(k.declarer) })}</Text>
                  </>
                ) : (
                  <Text style={[cell, { color: c.inkSoft }]}>{t('bid.passedOut')}</Text>
                )}
              </View>
              <Text style={[cell, { flex: resultW, fontFamily: weight }]}>{result}</Text>
              <Text style={[cell, num, { fontFamily: weight }]}>{r.we || ''}</Text>
              <Text style={[cell, num, { fontFamily: weight }]}>{r.they || ''}</Text>
            </View>
          );
        })}
        {pending.map((k) => (
          <View key={`p${k}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH, borderTopWidth: 1, borderTopColor: c.line }}>
            <Text style={[cell, { flex: first, color: c.inkFaint }]}>{k + 1}</Text>
            <Text style={[cell, { flex: vulW, color: c.inkFaint }]}>{vulLabel(chicagoDeal(k).vul)}</Text>
            <Text style={[cell, { flex: contractW + resultW + 1.6, color: c.inkFaint }]}>{t('score.toPlay')}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH, borderTopWidth: 2, borderTopColor: c.ink }}>
        <Text style={[cell, { flex: first + (chicago ? vulW : 0) + contractW + resultW, fontFamily: font.semibold }]}>{t('score.total')}</Text>
        <Text style={[cell, num, { fontFamily: font.semibold, color: we > they ? c.good : c.ink }]}>{we}</Text>
        <Text style={[cell, num, { fontFamily: font.semibold, color: they > we ? c.bad : c.ink }]}>{they}</Text>
      </View>
    </View>
  );
}
