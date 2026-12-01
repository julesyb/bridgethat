/**
 * Bridge That style guide, in code. EVERYTHING visual comes from here.
 * To restyle the app: change the tokens below (colors, fonts, sizes, radii, spacing). No component hard-codes a color or font.
 * See docs/STYLE_GUIDE.md.
 */
import { createContext, useContext } from 'react';

/**
 * Light palette: "Card Room Blue". Built around the app icon's blue (#5B8CFF): calm, high-contrast,
 * and easy on older eyes. The card table is a deep blue felt, not the usual green.
 */
const lightColors = {
  bg: '#F3F5FA', //          app background
  surface: '#FFFFFF', //     cards, sheets, buttons
  surfaceAlt: '#E6EAF3', //  quiet fills: segmented controls, chips
  ink: '#141A2B', //         main text
  inkSoft: '#525C73', //     secondary text
  line: '#D5DBE8', //        hairlines and borders
  primary: '#2E5BD6', //     main action color (a deeper shade of the icon blue, for contrast)
  onPrimary: '#FFFFFF', //   text on primary
  primarySoft: '#DCE5FB', // selected states, progress tracks
  accent: '#C2702E', //      coach, highlights
  accentSoft: '#F7E6D7',
  heart: '#C8243C', //       ♥ ♦
  spade: '#141A2B', //       ♠ ♣
  good: '#1F8A55',
  goodSoft: '#DDF1E6',
  bad: '#B83A2E',
  badSoft: '#F8E0DC',
  table: '#1D3466', //       the card table felt
  tableRim: '#2C4A88',
  tableInk: '#E9EEFA', //    text on the table
  cardFace: '#FFFFFF',
  cardInk: '#141A2B', //     black-suit ink on a card face
  cardBack: '#5B8CFF', //    card backs: the icon blue
  cardBackPattern: '#2E5BD6',
  scrim: 'rgba(12,18,32,0.5)',
};

export type Colors = typeof lightColors;

const darkColors: Colors = {
  bg: '#0F1320',
  surface: '#181E2E',
  surfaceAlt: '#222A3D',
  ink: '#EDF1FA',
  inkSoft: '#A3ACC2',
  line: '#2A3349',
  primary: '#7EA3FF',
  onPrimary: '#0B1226',
  primarySoft: '#1F2C4F',
  accent: '#E89A62',
  accentSoft: '#3A2A1E',
  heart: '#FF7A8A',
  spade: '#EDF1FA',
  good: '#5FD196',
  goodSoft: '#16352A',
  bad: '#F2877A',
  badSoft: '#3B2220',
  table: '#16284F',
  tableRim: '#223A6E',
  tableInk: '#E9EEFA',
  cardFace: '#F8FAFF',
  cardInk: '#141A2B',
  cardBack: '#5B8CFF',
  cardBackPattern: '#2E5BD6',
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
