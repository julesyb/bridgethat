import Svg, { Path, Circle, Rect } from 'react-native-svg';

type P = { size?: number; color: string };

export const IconHome = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill={color} />
  </Svg>
);
export const IconClose = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" stroke={color} strokeWidth={2.4} strokeLinecap="round">
    <Path d="M5 5l14 14M19 5 5 19" />
  </Svg>
);
export const IconLock = ({ size = 18, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
    <Rect x={5} y={11} width={14} height={10} rx={2} />
    <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
);
export const IconCheck = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M5 12.5 10 17 19 7" />
  </Svg>
);
export const IconStar = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="m12 2 3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.8 9.4 9 8.6z" fill={color} />
  </Svg>
);

export const IconPerson = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <Circle cx={12} cy={8} r={4} />
    <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </Svg>
);
export const IconChevron = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 5l7 7-7 7" />
  </Svg>
);
export const IconRepeat = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" />
    <Path d="M20 4v4.5h-4.5" />
    <Path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5" />
    <Path d="M4 20v-4.5h4.5" />
  </Svg>
);

/* Solid glyphs in the That family style: flat, chunky shapes on a 100 grid. */
export const GlyphLearn = ({ size = 30, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" fill={color}>
    <Path d="M50 18 6 37l44 19 34-14.7V62h8V37z" />
    <Path d="M24 52v15c0 7 11 13 26 13s26-6 26-13V52L50 63z" />
  </Svg>
);
export const GlyphPlay = ({ size = 30, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" fill={color}>
    <Path d="M14 30.5 44.5 22.3a6 6 0 0 1 7.3 4.3l.6 2.4H40a10 10 0 0 0-10 10v44.6l-4.6 1.2a6 6 0 0 1-7.3-4.2L9.7 37.8a6 6 0 0 1 4.3-7.3z" />
    <Path d="M42 34h40a6 6 0 0 1 6 6v46a6 6 0 0 1-6 6H42a6 6 0 0 1-6-6V40a6 6 0 0 1 6-6zm20 13c-5 6-13 10-13 17 0 5.5 6 8 10.5 4.5L56.5 76h11l-3-7.5C69 72 75 69.5 75 64c0-7-8-11-13-17z" fillRule="evenodd" />
  </Svg>
);
export const IconBulb = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 18h6M10 21h4" />
    <Path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />
  </Svg>
);
export const IconSound = ({ size = 24, color, off }: P & { off?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4 9h3l5-4v14l-5-4H4z" />
    {off ? <Path d="M16 9l5 6M21 9l-5 6" /> : <Path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />}
  </Svg>
);
export const IconBack = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M19 12H5M11 18l-6-6 6-6" />
  </Svg>
);
export const IconCamera = ({ size = 24, color, off }: P & { off?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 7h11a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" />
    <Path d="M15 10.5l6-3.5v10l-6-3.5" />
    {off ? <Path d="M2 3l20 18" /> : null}
  </Svg>
);
export const IconMic = ({ size = 24, color, off }: P & { off?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z" />
    <Path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    {off ? <Path d="M3 3l18 18" /> : null}
  </Svg>
);
export const IconUndo = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M8 5 4 9l4 4" />
    <Path d="M4 9h10a6 6 0 0 1 0 12h-4" />
  </Svg>
);
