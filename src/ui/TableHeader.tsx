/**
 * The top of the card table: the contract framed in the family's corner brackets, the NS / EW score pad,
 * and the details (board, vulnerability, tricks) as small chips. Round buttons either side.
 *
 * Three shapes: a normal stacked header; a tighter one on small phones; and a single row when the screen
 * is short (a phone held sideways), so the cards keep the height.
 */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brackets } from './Brackets';
import { HomeButton } from './HomeButton';
import { useLayout } from './layout';
import { font, radius, size, useTheme } from './theme';
import { SUIT_SYMBOL, isRed, type Strain } from '../engine/cards';
import { strainText, t } from '../i18n';

export interface HeaderChip {
  text: string;
}

const SOFT = 'rgba(255,255,255,0.55)';

export function TableHeader({ level, strain, doubled = 0, by, chips, score, onExit, exitLabel = t('common.home'), right }: { level: number; strain: Strain; doubled?: 0 | 1 | 2; by: string; chips: HeaderChip[]; score?: { we: number; they: number }; onExit: () => void; exitLabel?: string; right?: ReactNode }) {
  // "by you", not "by You": the seat name for the player is a label, not a word inside a sentence
  const byText = by === t('seat.you') ? t('bid.byYou') : t('bid.by', { seat: by });
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width, big, short } = useLayout();
  const tight = height < 700;
  const contractSize = short ? 22 : tight ? 26 : big ? 40 : 30;

  const close = (
    <HomeButton onPress={onExit} label={exitLabel} compact={short || width < 420} />
  );
  const contractText = (
    <Text style={{ fontFamily: font.display, fontSize: contractSize, lineHeight: contractSize * 1.14, color: c.tableInk }}>
      {level}
      <Text style={{ color: strain !== 'NT' && isRed(strain) ? '#A0001C' : c.tableInk }}>{strain === 'NT' ? strainText(strain) : SUIT_SYMBOL[strain]}</Text>
      {doubled === 2 ? 'XX' : doubled === 1 ? 'X' : ''}
      {short ? <Text style={{ fontFamily: font.medium, fontSize: size.tiny }}>{`  ${byText}`}</Text> : null}
    </Text>
  );
  const contract = (
    <Brackets color={c.cardBack} arm={short ? 10 : 14} weight={2.5} pad={short ? 4 : 6} style={{ paddingHorizontal: short ? 12 : 18 }}>
      <View accessibilityLabel={t('table.contractSpoken', { contract: `${level}${strainText(strain)}${doubled === 2 ? t('bid.redoubled') : doubled === 1 ? t('bid.doubled') : ''}`, by: byText })} style={{ alignItems: 'center' }}>
        {contractText}
        {short ? null : <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.tableInk, opacity: 0.75 }}>{byText}</Text>}
      </View>
    </Brackets>
  );
  // the score pad: points for each side across the sitting, always in view
  const pad = score ? (
    <View accessibilityLabel={t('table.scoreSpoken', { ns: score.we, ew: score.they })} style={{ flexDirection: 'row', alignSelf: 'center', backgroundColor: '#FFFFFF', borderRadius: radius.card, overflow: 'hidden' }}>
      {([[t('side.NS'), score.we], [t('side.EW'), score.they]] as const).map(([label, n], i) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingVertical: short || tight ? 3 : 6, paddingHorizontal: short ? 10 : 16, borderLeftWidth: i ? 1 : 0, borderLeftColor: 'rgba(11,11,13,0.12)' }}>
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: '#565962' }}>{label}</Text>
          <Text style={{ fontFamily: font.number, fontSize: short ? size.body : size.heading, color: i ? '#111114' : c.cardBack }}>{n}</Text>
        </View>
      ))}
    </View>
  ) : null;
  const chipRow = chips.map((ch) => (
    <View key={ch.text} style={{ backgroundColor: SOFT, borderRadius: radius.chip, paddingHorizontal: 11, paddingVertical: 4 }}>
      <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.tableInk }}>{ch.text}</Text>
    </View>
  ));

  if (short)
    return (
      <View style={{ paddingTop: insets.top + 4, paddingLeft: 12 + insets.left, paddingRight: 12 + insets.right, paddingBottom: 2, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {close}
        {contract}
        {pad}
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>{chipRow}</View>
        {right}
      </View>
    );

  return (
    <View style={{ paddingTop: insets.top + (tight ? 2 : 6), paddingHorizontal: 12, paddingBottom: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 70, alignItems: 'flex-start' }}>{close}</View>
        <View style={{ flex: 1, alignItems: 'center' }}>{contract}</View>
        <View style={{ width: 70, alignItems: 'flex-end' }}>{right}</View>
      </View>
      {pad ? <View style={{ marginTop: tight ? 5 : 8 }}>{pad}</View> : null}
      {chips.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: tight ? 5 : 8 }}>{chipRow}</View> : null}
    </View>
  );
}
