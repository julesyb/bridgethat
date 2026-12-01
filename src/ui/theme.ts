import { createContext, useContext } from 'react';

export const light = {
  dark: false,
  bg: '#F4EFE6',
  surface: '#FFFFFF',
  surface2: '#EBE5D9',
  ink: '#1C1B22',
  muted: '#6B6876',
  line: '#E4DDD0',
  gold: '#E8B84B',
  goldDeep: '#6B4A12',
  goldText: '#A3741A',
  redSuit: '#C8102E',
  blackSuit: '#1C1B22',
  good: '#2F8F4E',
  goodSoft: '#E3F3E8',
  bad: '#8F1D1D',
  badSoft: '#F8E4E2',
  felt: '#1F5C43',
  scrim: 'rgba(20,19,24,0.55)',
};

export type Palette = typeof light;

export const dark: Palette = {
  dark: true,
  bg: '#1C1B22',
  surface: '#26252E',
  surface2: '#32313B',
  ink: '#F4EFE6',
  muted: '#A9A5B3',
  line: '#3A3944',
  gold: '#E8B84B',
  goldDeep: '#6B4A12',
  goldText: '#E8B84B',
  redSuit: '#FF6B6B',
  blackSuit: '#F4EFE6',
  good: '#5CC983',
  goodSoft: '#1F3A2A',
  bad: '#FF8A80',
  badSoft: '#3D2222',
  felt: '#173F2F',
  scrim: 'rgba(0,0,0,0.6)',
};

export const font = {
  serif: 'LibreBaskerville_700Bold',
  serifRegular: 'LibreBaskerville_400Regular',
  serifItalic: 'LibreBaskerville_400Regular_Italic',
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
};

export const ThemeContext = createContext<Palette>(light);
export const useTheme = () => useContext(ThemeContext);
