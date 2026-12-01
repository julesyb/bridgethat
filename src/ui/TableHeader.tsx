/**
 * The top of the card table: the contract framed in the family's corner brackets, with the details
 * (board, vulnerability, tricks, total) as small chips underneath. Round buttons either side.
 */
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brackets } from './Brackets';
import { IconClose } from './icons';
import { font, radius, size, useTheme } from './theme';
import { SUIT_SYMBOL, isRed, type Strain } from '../engine/cards';

export interface HeaderChip {
  text: string;
  /** the one chip that matters most (the trick count) stands out in navy */
  strong?: boolean;
}

const SOFT = 'rgba(255,255,255,0.55)';

export function TableButton({ label, onPress, active, children }: { label: string; onPress: () => void; active?: boolean; children: ReactNode }) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ minWidth: 44, height: 44, paddingHorizontal: 12, borderRadius: radius.chip, backgroundColor: active ? c.cardBack : SOFT, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}
    >
      {children}
    </Pressable>
  );
}

export function TableHeader({ level, strain, doubled = 0, by, chips, score, onExit, exitLabel = 'Close', right }: { level: number; strain: Strain; doubled?: 0 | 1 | 2; by: string; chips: HeaderChip[]; score?: { we: number; they: number }; onExit: () => void; exitLabel?: string; right?: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 12, paddingBottom: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 70, alignItems: 'flex-start' }}>
          <TableButton label={exitLabel} onPress={onExit}>
            <IconClose color={c.tableInk} size={18} />
          </TableButton>
        </View>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Brackets color={c.cardBack} arm={14} weight={2.5} pad={6} style={{ paddingHorizontal: 18 }}>
            <View accessibilityLabel={`Contract ${level}${strain}${doubled ? (doubled === 2 ? ' redoubled' : ' doubled') : ''} by ${by}`} style={{ alignItems: 'center' }}>
              <Text style={{ fontFamily: font.display, fontSize: 30, lineHeight: 34, color: c.tableInk }}>
                {level}
                <Text style={{ color: strain !== 'NT' && isRed(strain) ? '#A0001C' : c.tableInk }}>{strain === 'NT' ? 'NT' : SUIT_SYMBOL[strain]}</Text>
                {doubled === 2 ? 'XX' : doubled === 1 ? 'X' : ''}
              </Text>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.tableInk, opacity: 0.75 }}>by {by}</Text>
            </View>
          </Brackets>
        </View>
        <View style={{ width: 70, alignItems: 'flex-end' }}>{right}</View>
      </View>
      {score ? (
        // the score pad: points for each side across the sitting, always in view
        <View accessibilityLabel={`Score: North-South ${score.we}, East-West ${score.they}`} style={{ flexDirection: 'row', alignSelf: 'center', marginTop: 8, backgroundColor: '#FFFFFF', borderRadius: radius.card, overflow: 'hidden' }}>
          {([['NS', score.we], ['EW', score.they]] as const).map(([label, n], i) => (
            <View key={label} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingVertical: 6, paddingHorizontal: 16, borderLeftWidth: i ? 1 : 0, borderLeftColor: 'rgba(11,11,13,0.12)' }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.small, color: '#565962' }}>{label}</Text>
              <Text style={{ fontFamily: font.number, fontSize: size.heading, color: i ? '#111114' : c.cardBack }}>{n}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {chips.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 8 }}>
          {chips.map((ch) => (
            <View key={ch.text} style={{ backgroundColor: ch.strong ? c.cardBack : SOFT, borderRadius: radius.chip, paddingHorizontal: 11, paddingVertical: 4 }}>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: ch.strong ? '#FFFFFF' : c.tableInk }}>{ch.text}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
