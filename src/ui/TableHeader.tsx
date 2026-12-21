/**
 * The top of the card table: the contract framed in the family's corner brackets, the NS / EW score pad,
 * and the details (board, vulnerability, tricks) as small chips. Round buttons either side.
 *
 * Three shapes: a normal stacked header; a tighter one on small phones; and a single row when the screen
 * is short (a phone held sideways), so the cards keep the height.
 */
import type { ReactNode } from 'react';
import { SUIT_TEXT } from './glyph';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brackets } from './Brackets';
import { HomeButton } from './HomeButton';
import { REDEAL_GAP } from './GameControls';
import { useLayout } from './layout';
import { font, radius, size, useTheme } from './theme';
import { isRed, type Strain } from '../engine/cards';
import { strainText, t } from '../i18n';

export interface HeaderChip {
  text: string;
}

/** `column`: the details stacked in a panel beside the table (tablets, desktops, phones held sideways). */
export function TableHeader({ level, strain, doubled = 0, by, chips, score, onExit, exitLabel = t('common.home'), right, beside, column, below, inline }: { level: number; strain: Strain; doubled?: 0 | 1 | 2; by: string; chips: HeaderChip[]; score?: { we: number; they: number }; onExit: () => void; exitLabel?: string; right?: ReactNode; /** a button that sits next to Home (Redeal), so the right side keeps its two */ beside?: ReactNode; column?: boolean; below?: ReactNode; /** shown in the one-row header of a short screen, where there is no room for `below` */ inline?: ReactNode }) {
  // "by you", not "by You": the seat name for the player is a label, not a word inside a sentence
  const byText = by === t('seat.you') ? t('bid.byYou') : t('bid.by', { seat: by });
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width, big, short: low, slim } = useLayout();
  // a short screen gets everything in one row above the table
  const short = low || slim;
  const tight = height < 700;
  // on a phone the buttons are round icons, two a side (Home and Redeal, Hints and Sound), in slots of one width so
  // the contract sits in the middle
  const BTN = 44;
  const slot = Math.max(BTN + (beside ? REDEAL_GAP + BTN : 0), 2 * BTN + 8);
  // a phone held upright: the contract on one line with its declarer where that fits between the buttons, so the
  // table gets the height; on a narrow phone it stays in two lines
  const lineSize = 22;
  const words = `${level}${strain === 'NT' ? 'NT' : 'x'}${doubled === 2 ? 'XX' : doubled === 1 ? 'X' : ''}`;
  const lineW = words.length * lineSize * 0.62 + byText.length * size.small * 0.55 + 30;
  // a wide screen has room for the contract on one line with its chips beside it, so the table keeps the height
  const roomy = !column && width >= 700;
  const oneLine = short || roomy || (!big && !column && lineW <= width - 24 - 2 * slot - 12);
  const contractSize = column ? Math.round(size.display * 1.9) : short ? 22 : oneLine ? lineSize : big ? (tight ? 26 : 40) : width < 360 ? 22 : 26;

  const home = <HomeButton onPress={onExit} label={exitLabel} compact={short || width < 420 || (!big && !column)} />;
  const close = beside ? (
    <View style={{ flexDirection: 'row', gap: REDEAL_GAP }}>
      {home}
      {beside}
    </View>
  ) : (
    home
  );
  const contractText = (
    <Text style={{ fontFamily: font.display, fontSize: contractSize, lineHeight: contractSize * 1.14, color: c.ink }}>
      {level}
      <Text style={{ color: strain !== 'NT' && isRed(strain) ? c.heart : c.ink }}>{strain === 'NT' ? strainText(strain) : SUIT_TEXT[strain]}</Text>
      {doubled === 2 ? 'XX' : doubled === 1 ? 'X' : ''}
      {oneLine && !column ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft }}>{`  ${byText}`}</Text> : null}
    </Text>
  );
  const contract = (
    <Brackets color={c.primary} arm={oneLine || !big ? 10 : 14} weight={2.5} pad={oneLine || !big ? 4 : 6} style={{ paddingHorizontal: oneLine ? 12 : big ? 18 : 10 }}>
      <View accessibilityLabel={t('table.contractSpoken', { contract: `${level}${strainText(strain)}${doubled === 2 ? t('bid.redoubled') : doubled === 1 ? t('bid.doubled') : ''}`, by: byText })} style={{ alignItems: 'center' }}>
        {contractText}
        {oneLine ? null : <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{byText}</Text>}
      </View>
    </Brackets>
  );
  // the score pad: points for each side across the sitting, always in view
  const pad = score ? (
    <View accessibilityLabel={t('table.scoreSpoken', { ns: score.we, ew: score.they })} style={{ flexDirection: 'row', alignSelf: column ? 'stretch' : 'center', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: column ? 16 : radius.card, overflow: 'hidden' }}>
      {([[t('side.NS'), score.we], [t('side.EW'), score.they]] as const).map(([label, n], i) => (
        <View key={label} style={{ flex: column ? 1 : undefined, flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingVertical: column ? 12 : short || tight ? 3 : 6, paddingHorizontal: short && !column ? 10 : 16, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.inkSoft }}>{label}</Text>
          <Text style={{ fontFamily: font.number, fontSize: short && !column ? size.body : size.heading, color: i ? c.ink : c.brandText }}>{n}</Text>
        </View>
      ))}
    </View>
  ) : null;
  const chipRow = chips.map((ch) => (
    <View key={ch.text} style={{ backgroundColor: c.surfaceAlt, borderRadius: radius.chip, paddingHorizontal: oneLine ? 9 : 11, paddingVertical: oneLine ? 2 : 4 }}>
      <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{ch.text}</Text>
    </View>
  ));

  if (column)
    return (
      <View style={{ gap: 18 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {close}
          {right}
        </View>
        <View accessibilityLabel={t('table.contractSpoken', { contract: `${level}${strainText(strain)}${doubled === 2 ? t('bid.redoubled') : doubled === 1 ? t('bid.doubled') : ''}`, by: byText })} style={{ marginTop: 8 }}>
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.brandText }}>{t('table.contract')}</Text>
          {contractText}
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}>{byText}</Text>
        </View>
        {pad}
        {chips.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{chipRow}</View> : null}
        {below}
      </View>
    );

  if (short)
    return (
      <View style={{ paddingTop: insets.top + 6, paddingLeft: (slim ? 6 : 12) + insets.left, paddingRight: (slim ? 6 : 12) + insets.right, paddingBottom: 2, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {close}
        {contract}
        {pad}
        {inline}
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>{inline ? null : chipRow}</View>
        {right}
      </View>
    );

  return (
    <View style={{ paddingTop: insets.top + (tight || oneLine ? 2 : 6), paddingHorizontal: 12, paddingBottom: oneLine ? 2 : 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {/* the buttons run wider than this slot, so they sit above the centred contract and stay tappable */}
        <View style={{ width: big ? 70 : slot, alignItems: 'flex-start', zIndex: 1 }}>{close}</View>
        <View style={{ flex: 1, alignItems: 'center', ...(roomy && chips.length ? { flexDirection: 'row', justifyContent: 'center', gap: 10 } : null) }}>
          {contract}
          {roomy ? chipRow : null}
        </View>
        <View style={{ width: big ? 70 : slot, alignItems: 'flex-end' }}>{right}</View>
      </View>
      {pad ? <View style={{ marginTop: tight || oneLine ? 4 : 8 }}>{pad}</View> : null}
      {chips.length && !roomy ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: tight || oneLine ? 2 : 8 }}>{chipRow}</View> : null}
      {below ? <View style={{ marginTop: tight || oneLine ? 6 : 8 }}>{below}</View> : null}
    </View>
  );
}
