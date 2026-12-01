/**
 * Bridge That style guide, in code. EVERYTHING visual comes from here.
 * To restyle the app: change the tokens below (colors, fonts, sizes, radii, spacing). No component hard-codes a color or font.
 * See docs/STYLE_GUIDE.md.
 */
import { createContext, useContext } from 'react';

/** Light palette: "Sage and Clay". Calm sage greens, a warm clay accent, crisp white cards. */
const lightColors = {
  bg: '#EEF2EC', //          app background
  surface: '#FFFFFF', //     cards, sheets, buttons
  surfaceAlt: '#E2E9E1', //  quiet fills: segmented controls, chips
  ink: '#1D2A24', //         main text
  inkSoft: '#5E6B64', //     secondary text
  line: '#D3DCD2', //        hairlines and borders
  primary: '#2F6B55', //     main action color
  onPrimary: '#FFFFFF', //   text on primary
  primarySoft: '#D9E9E0', // selected states, progress tracks
  accent: '#C9673F', //      coach, highlights, streak
  accentSoft: '#F6E3D8',
  heart: '#C8364A', //       ♥ ♦
  spade: '#1D2A24', //       ♠ ♣
  good: '#2F8F5B',
  goodSoft: '#DDF0E4',
  bad: '#B94A37',
  badSoft: '#F7E1DB',
  table: '#CFE0D3', //       the card table
  tableRim: '#B7CDBD',
  cardFace: '#FFFFFF',
  cardInk: '#1D2A24', //     black-suit ink on a card face
  cardBack: '#2F6B55',
  scrim: 'rgba(16,24,20,0.45)',
};

export type Colors = typeof lightColors;

const darkColors: Colors = {
  bg: '#111714',
  surface: '#1A221E',
  surfaceAlt: '#232E28',
  ink: '#E8EEE9',
  inkSoft: '#9AA8A0',
  line: '#2B3832',
  primary: '#7CC4A4',
  onPrimary: '#0E1A14',
  primarySoft: '#1E3A2E',
  accent: '#E59B78',
  accentSoft: '#3A2A22',
  heart: '#FF7D8B',
  spade: '#E8EEE9',
  good: '#6FD39B',
  goodSoft: '#1C3527',
  bad: '#F08A76',
  badSoft: '#3B2420',
  table: '#1E3229',
  tableRim: '#2A4337',
  cardFace: '#F7FAF7',
  cardInk: '#1D2A24',
  cardBack: '#3D8A6E',
  scrim: 'rgba(0,0,0,0.6)',
};

/** One family keeps it clean. Lexend was designed for reading ease, which suits learners of every age. */
export const font = {
  regular: 'Lexend_400Regular',
  medium: 'Lexend_500Medium',
  semibold: 'Lexend_600SemiBold',
  bold: 'Lexend_700Bold',
  /** headings */
  display: 'Lexend_600SemiBold',
  /** card ranks, scores */
  number: 'Lexend_600SemiBold',
};

/** Type scale at "Standard". Generous on purpose: many bridge players read without glasses on a phone. */
const baseSize = {
  display: 32,
  title: 25,
  heading: 20,
  body: 18,
  small: 16,
  tiny: 14,
  card: 20,
};

/**
 * Live type scale. App applies Settings > Text size here and then swaps the theme palette object,
 * so every component that reads the theme re-renders with the new sizes (no remount, no lost state).
 */
export const size = { ...baseSize };

export function applyTextScale(scale: number) {
  (Object.keys(baseSize) as (keyof typeof baseSize)[]).forEach((k) => (size[k] = Math.round(baseSize[k] * scale)));
}

export const radius = {
  card: 20,
  button: 999,
  chip: 999,
  small: 10,
  playingCard: 8,
};

export const space = {
  /** widest the content column gets on tablets and the web */
  maxContent: 600,
  page: 18,
  gap: 12,
  section: 26,
};

export type Palette = Colors & { dark: boolean };
export const light: Palette = { ...lightColors, dark: false };
export const dark: Palette = { ...darkColors, dark: true };

export const ThemeContext = createContext<Palette>(light);
export const useTheme = () => useContext(ThemeContext);
