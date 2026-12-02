/**
 * The score sheet for a sitting, as bridge players keep it: one line per board with the contract, who played it,
 * the result, and the points in the We or They column. The latest board is last and marked; totals underneath.
 */
import { ScrollView, Text, View } from 'react-native';
import { font, size, useTheme } from './theme';
import { isRed, SUIT_SYMBOL } from '../engine/cards';
import type { ScoreRow } from '../engine/scorePad';
import { seatName, strainText, t } from '../i18n';

export function ScoreCard({ rows, we, they, maxRows = 6 }: { rows: ScoreRow[]; we: number; they: number; maxRows?: number }) {
  const c = useTheme();
  const cell = { fontFamily: font.regular, fontSize: size.small, color: c.ink } as const;
  const head = { fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft } as const;
  const num = { flex: 0.8, textAlign: 'right' as const };
  const rowH = size.small * 2.6;
  const last = rows.length - 1;
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 }} accessibilityLabel={t('score.title')}>
      <View style={{ flexDirection: 'row', paddingBottom: 6 }}>
        <Text style={[head, { flex: 0.7 }]}>{t('score.board')}</Text>
        <Text style={[head, { flex: 1.6 }]}>{t('score.contract')}</Text>
        <Text style={[head, { flex: 1.1 }]}>{t('score.result')}</Text>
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
              <Text style={[cell, { flex: 0.7, fontFamily: weight }]}>{r.board}</Text>
              <View style={{ flex: 1.6 }}>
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
              <Text style={[cell, { flex: 1.1, fontFamily: weight }]}>{result}</Text>
              <Text style={[cell, num, { fontFamily: weight }]}>{r.we || ''}</Text>
              <Text style={[cell, num, { fontFamily: weight }]}>{r.they || ''}</Text>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: rowH, borderTopWidth: 2, borderTopColor: c.ink }}>
        <Text style={[cell, { flex: 0.7 + 1.6 + 1.1, fontFamily: font.semibold }]}>{t('score.total')}</Text>
        <Text style={[cell, num, { fontFamily: font.semibold, color: we > they ? c.good : c.ink }]}>{we}</Text>
        <Text style={[cell, num, { fontFamily: font.semibold, color: they > we ? c.bad : c.ink }]}>{they}</Text>
      </View>
    </View>
  );
}
