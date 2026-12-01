/**
 * The "that one" corner brackets: the That family's signature. They frame the one thing that matters on a screen.
 */
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from './theme';

export function Brackets({ children, color, arm = 22, weight = 3, pad = 14, style }: { children: ReactNode; color?: string; arm?: number; weight?: number; pad?: number; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const col = color ?? c.ink;
  const corner = (v: 'top' | 'bottom', h: 'left' | 'right') => (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        [v]: 0,
        [h]: 0,
        width: arm,
        height: arm,
        borderColor: col,
        [`border${v === 'top' ? 'Top' : 'Bottom'}Width`]: weight,
        [`border${h === 'left' ? 'Left' : 'Right'}Width`]: weight,
        [`border${v === 'top' ? 'Top' : 'Bottom'}${h === 'left' ? 'Left' : 'Right'}Radius`]: weight * 2,
      }}
    />
  );
  return (
    <View style={[{ padding: pad, position: 'relative' }, style]}>
      {children}
      {corner('top', 'left')}
      {corner('top', 'right')}
      {corner('bottom', 'left')}
      {corner('bottom', 'right')}
    </View>
  );
}
