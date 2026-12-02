import Svg, { Path, Circle, Rect } from 'react-native-svg';

type P = { size?: number; color: string };

export const IconHome = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill={color} />
  </Svg>
);
export const IconLearn = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M2 7l10-4 10 4-10 4z" />
    <Path d="M6 9v5c0 1.7 2.7 3 6 3s6-1.3 6-3V9" />
    <Path d="M22 7v6" />
  </Svg>
);
export const IconModes = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
    <Circle cx={12} cy={12} r={8} />
    <Circle cx={12} cy={12} r={2.5} fill={color} />
    <Path d="M12 1v4M12 19v4M1 12h4M19 12h4" strokeLinecap="round" />
  </Svg>
);
export const IconStats = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
    <Rect x={3} y={13} width={4} height={8} rx={1} />
    <Rect x={10} y={8} width={4} height={13} rx={1} />
    <Rect x={17} y={3} width={4} height={18} rx={1} />
  </Svg>
);
export const IconBrowse = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round">
    <Path d="M4 4.5C4 3.7 4.7 3 5.5 3H20v16H5.5A1.5 1.5 0 0 0 4 20.5z" />
    <Path d="M4 20.5C4 21.3 4.7 22 5.5 22H20" />
    <Path d="M8 8h8M8 12h6" strokeLinecap="round" />
  </Svg>
);
export const IconSettings = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
    <Circle cx={12} cy={12} r={3.2} />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Svg>
);
export const IconFlame = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8.2 1.4.9 2.4 1.8 2.8C10.6 8.2 11.5 5 12 2z" fill={color} />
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

export const IconCards = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round">
    <Rect x={3} y={5} width={11} height={15} rx={2} transform="rotate(-8 8.5 12.5)" />
    <Rect x={10} y={4} width={11} height={15} rx={2} transform="rotate(8 15.5 11.5)" />
  </Svg>
);
export const IconPerson = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <Circle cx={12} cy={8} r={4} />
    <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </Svg>
);
export const IconFriends = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <Circle cx={9} cy={8} r={3.5} />
    <Circle cx={17} cy={9} r={2.8} />
    <Path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
    <Path d="M15.5 14.2c3.3-.4 6 1.7 6 5" />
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
export const IconCalendar = ({ size = 24, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8}>
    <Rect x={3.5} y={5} width={17} height={15} rx={3} />
    <Path d="M3.5 10h17M8 3v4M16 3v4" strokeLinecap="round" />
  </Svg>
);

/* Solid glyphs in the That family style: flat, chunky shapes on a 100 grid. */
export const GlyphLearn = ({ size = 30, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" fill={color}>
    <Path d="M50 18 6 37l44 19 34-14.7V62h8V37z" />
    <Path d="M24 52v15c0 7 11 13 26 13s26-6 26-13V52L50 63z" />
  </Svg>
);
export const GlyphComputer = ({ size = 30, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" fill={color}>
    <Path d="M20 16h60a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8V24a8 8 0 0 1 8-8zm30 13c-5 6-14 10-14 18 0 6 6 9 11 5l-3 9h12l-3-9c5 4 11 1 11-5 0-8-9-12-14-18z" fillRule="evenodd" />
    <Path d="M38 76h24v6H38zM28 84h44a3 3 0 0 1 0 6H28a3 3 0 0 1 0-6z" />
  </Svg>
);
export const GlyphFriends = ({ size = 30, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" fill={color}>
    <Path d="M36 18a15 15 0 1 1 0 30 15 15 0 0 1 0-30zM68 24a12 12 0 1 1 0 24 12 12 0 0 1 0-24z" />
    <Path d="M8 84c0-17 12.5-29 28-29s28 12 28 29zM60 84c0-10-3-18-9-24 4.5-2.5 10-4 17-4 13 0 24 10 24 28z" />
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
