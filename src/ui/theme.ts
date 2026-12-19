/**
 * BridgeThat style guide, in code. EVERYTHING visual comes from here.
 * Built on the That Apps family system (tokens.css), with dark green as BridgeThat's main colour,
 * green and red only for right and wrong. The cards carry the colour.
 * Older key names (ink, inkSoft, primary...) are kept so components read the same tokens.
 */
import { createContext, useContext } from 'react';

const darkColors = {
  bg: '#0E1013', //          a soft near-black: pure black glares against bright text
  surface: '#1A1D21', //     cards stand clearly off the page
  surfaceAlt: '#24282D', //  surface-2
  ink: '#F7F8F8', //         text-1
  inkSoft: '#B9BEC7', //     text-2, light enough to read at small sizes (about 9:1 on the page)
  inkFaint: '#9DA3AD', //    text-3 (about 7:1)
  line: 'rgba(255,255,255,0.18)', // 1px borders do the separating; no shadows on the page
  lineControl: '#9499A2', // borders on anything you can tap
  track: '#737780',
  primary: '#3FB37A', //     green, lifted so it reads as text on black too: the main button, the Learn card, whose turn it is
  onPrimary: '#0B0B0D',
  primarySoft: '#0F2A1D', // quiet green fill behind icons
  onPrimarySoft: 'rgba(11,11,13,0.16)',
  accent: '#F2F3F5', //      chrome emphasis stays grey
  accentSoft: '#1B1B1F',
  brand: '#3FB37A', //       bridge accent (green, lifted to read on black): streak dot, active marker, winning card
  brandText: '#5CCB92',
  good: '#4ADE80', //        ok-text
  goodMark: '#22C55E',
  goodSoft: '#0F2A19',
  bad: '#FF8F8F', //         no-text
  badMark: '#EF4444',
  badSoft: '#2C1214',
  heart: '#FF8C99', //       red suits in text on the page
  spade: '#F2F3F5',
  table: '#3FA36F', //       the game board is felt green, the same in light and dark
  tableRim: 'rgba(11,11,13,0.12)',
  tableInk: '#0B0B0D', //    dark text sits best on the bright felt
  cardFace: '#F7F7F5',
  cardInk: '#111114',
  cardRed: '#C8243C', //     red suits on a card face
  cardBack: '#0F1B47', //    deep navy backs stand out on the green table
  cardBackPattern: '#5B8CFF',
  scrim: 'rgba(0,0,0,0.45)',
};

export type Colors = typeof darkColors;

const lightColors: Colors = {
  bg: '#FBFBFA',
  surface: '#FFFFFF',
  surfaceAlt: '#F2F2F0',
  ink: '#111114',
  inkSoft: '#5E626B',
  inkFaint: '#6B6E76',
  line: '#E8E8E6',
  lineControl: '#8B8D94',
  track: '#8F9198',
  primary: '#1D6B43', //     dark green, white text on it
  onPrimary: '#FFFFFF',
  primarySoft: '#E5F1EA',
  onPrimarySoft: 'rgba(255,255,255,0.18)',
  accent: '#111114',
  accentSoft: '#F2F2F0',
  brand: '#1D6B43', //       dark green, readable as small marks on white
  brandText: '#1D6B43',
  good: '#166534',
  goodMark: '#16A34A',
  goodSoft: '#ECF8F0',
  bad: '#B91C1C',
  badMark: '#DC2626',
  badSoft: '#FDEEEE',
  heart: '#C8243C',
  spade: '#111114',
  table: '#3FA36F',
  tableRim: 'rgba(11,11,13,0.12)',
  tableInk: '#0B0B0D',
  cardFace: '#FFFFFF',
  cardInk: '#111114',
  cardRed: '#C8243C',
  cardBack: '#0F1B47', //    deep navy backs stand out on the green table
  cardBackPattern: '#5B8CFF',
  scrim: 'rgba(0,0,0,0.25)',
};

/** Inter Tight for headings and numbers, Inter for reading. Weights 400 to 600 only. */
export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_600SemiBold',
  display: 'InterTight_600SemiBold',
  number: 'InterTight_600SemiBold',
  /** handwriting, for the score sheet only */
  hand: 'Caveat_600SemiBold',
};

/**
 * Type scale at "Standard": a normal reading size (16 body, as most apps use). Larger sizes are one tap away in
 * Settings > Text size (Large 18, Larger 21, Largest 23), and phones add their own system text size on top.
 */
const baseSize = {
  display: 28,
  title: 23,
  heading: 19,
  body: 16,
  small: 14,
  tiny: 13,
  card: 18,
};

/**
 * Live type scale. App applies Settings > Text size here and then swaps the theme palette object,
 * so every component that reads the theme re-renders with the new sizes (no remount, no lost state).
 */
export const size = { ...baseSize };

/** How much Settings > Text size has scaled the type (1 at Standard), for things drawn around text such as card faces. */
export const textScale = () => size.card / baseSize.card;

export function applyTextScale(scale: number) {
  (Object.keys(baseSize) as (keyof typeof baseSize)[]).forEach((k) => (size[k] = Math.round(baseSize[k] * scale)));
}

/** Small, consistent corners (after Linear): 6 for small marks, 8 for controls, 10 for cards and panels. */
export const radius = {
  card: 10,
  xl: 12,
  button: 8,
  chip: 999,
  small: 6,
  playingCard: 6,
};

export const space = {
  /** widest the content column gets on tablets and the web */
  maxContent: 560,
  page: 16,
  gap: 12,
  section: 24,
};

/** The app icon's tile colour, the same in light and dark. */
export const TILE = '#1D6B43';
/** White cards on the green tile. */
export const TILE_INK = '#FFFFFF';

/** Motion: short and calm. */
export const motion = { fast: 150, base: 200, card: 280 };

export type Palette = Colors & { dark: boolean };
export const light: Palette = { ...lightColors, dark: false };
export const dark: Palette = { ...darkColors, dark: true };

/**
 * Game mode: every screen at the table (bidding, play, the result, the debrief, live tables) sits on the
 * green felt board, the same in light and dark. Dark text, white panels and cards, deep green buttons.
 */
export const board: Palette = {
  ...lightColors,
  dark: false,
  bg: '#3FA36F',
  surface: '#FFFFFF',
  surfaceAlt: 'rgba(255,255,255,0.55)',
  ink: '#0B2A1A', //          deep green-black reads better on the felt than pure black
  inkSoft: '#123A25',
  inkFaint: '#123A25',
  line: 'rgba(11,11,13,0.14)',
  lineControl: 'rgba(11,11,13,0.45)',
  track: 'rgba(11,11,13,0.25)',
  primary: '#0F3D26', //      deep green buttons with white text
  onPrimary: '#FFFFFF',
  primarySoft: 'rgba(255,255,255,0.55)',
  onPrimarySoft: 'rgba(255,255,255,0.18)',
  accent: '#0B0B0D',
  accentSoft: 'rgba(255,255,255,0.55)',
  brand: '#0F3D26',
  brandText: '#0F3D26',
  good: '#08401F',
  bad: '#6A0012',
  heart: '#7A0016', //       deep red: about 4:1 on the felt for large text, 11:1 on white cards,
  spade: '#0B0B0D',
};

export const ThemeContext = createContext<Palette>(dark);
export const useTheme = () => useContext(ThemeContext);
/** The player's own Light or Dark choice, whatever a game screen has put over it: pages inside a game (the hand review) go back to it. */
export const AppThemeContext = createContext<Palette>(light);
export const useAppTheme = () => useContext(AppThemeContext);

/** Round controls on a game screen: a quiet fill, and a solid one when switched on. Felt and the dark game screen each get their own. */
export const softFill = (c: Palette) => c.surfaceAlt;
export const onFill = (c: Palette) => (c.dark ? c.primary : c.cardBack);
export const onFillInk = (c: Palette) => (c.dark ? c.onPrimary : '#FFFFFF');

/**
 * Paper, for what is kept by hand at the table: the score pad and the auction as it is written down.
 * Paper is cream whatever the app's colours, a little dimmer when the app is dark.
 */
export const paper = {
  light: '#FBF6E4',
  dark: '#E9E1CA',
  /** the faint blue lines */
  rule: '#BFD0E6',
  /** what the printer put on the pad */
  print: '#56678A',
  /** what the player wrote */
  pen: '#1F2A44',
  penRed: '#C0271F',
  edge: 'rgba(31,42,68,0.18)',
};
/** no hand writes dead level: each entry leans a touch, the same way every time */
export const lean = (i: number) => ({ transform: [{ rotate: `${[-0.8, 0.5, -0.3, 0.9][i % 4]}deg` }] });
