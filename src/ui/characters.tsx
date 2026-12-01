/**
 * Bridge That's avatars: 30 playing cards with a fun court character in the middle (kings, queens, jacks and
 * jesters with personality), small suit pips in the corners, on a single-colour tile. No letters on the cards.
 * Drawn in code, with no outside artwork, so they belong to the app.
 */
import type { ReactElement } from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

type Role = 'king' | 'queen' | 'jack' | 'jester';
type Eyes = 'dot' | 'wink' | 'sleepy' | 'wide' | 'smug';
type Mouth = 'smile' | 'grin' | 'oh' | 'tongue' | 'smirk';
type Extra = 'none' | 'sunglasses' | 'monocle' | 'glasses' | 'cheeks';
type Suit = 'S' | 'H' | 'D' | 'C';

interface Character {
  id: string;
  label: string;
  role: Role;
  skin: string;
  hair: string;
  eyes: Eyes;
  mouth: Mouth;
  extra: Extra[];
  suit: Suit;
  /** the tile behind the card */
  bg: string;
  /** robe, cap or hat colour */
  robe: string;
}

/** Faces and hair come in playful, non-human colours. */
const SKIN = ['#B69CFF', '#7CC8FF', '#8EE08A', '#FFB070', '#FF9ACB'];
const HAIR = { white: '#FF4FA3', grey: '#3D5AFE', brown: '#B6F23A', black: '#7B2FF7', ginger: '#FF7A1A', blonde: '#2EE6C5' };

const c = (
  id: string, label: string, role: Role, skin: number, hair: keyof typeof HAIR, eyes: Eyes, mouth: Mouth, extra: Extra[], suit: Suit, bg: string, robe: string,
): Character => ({ id, label, role, skin: SKIN[skin], hair: HAIR[hair], eyes, mouth, extra, suit, bg, robe });

export const CHARACTERS: Character[] = [
  c('k01', 'King in sunglasses', 'king', 0, 'white', 'dot', 'grin', ['sunglasses'], 'S', '#5B8CFF', '#E63946'),
  c('q01', 'Queen with a wink', 'queen', 1, 'ginger', 'wink', 'smile', ['cheeks'], 'H', '#FF8A5B', '#9B7BFF'),
  c('j01', 'Jack looking smug', 'jack', 2, 'black', 'smug', 'smirk', ['none'], 'D', '#2EC4B6', '#E63946'),
  c('x01', 'Jester sticking out his tongue', 'jester', 0, 'brown', 'wink', 'tongue', ['cheeks'], 'C', '#FFD166', '#9B7BFF'),
  c('k02', 'Sleepy king', 'king', 3, 'grey', 'sleepy', 'oh', ['none'], 'H', '#9B7BFF', '#2EC4B6'),
  c('q02', 'Queen in sunglasses', 'queen', 4, 'black', 'dot', 'grin', ['sunglasses'], 'S', '#EF476F', '#FFD166'),
  c('j02', 'Jack with glasses', 'jack', 0, 'blonde', 'wide', 'smile', ['glasses'], 'C', '#FF8A5B', '#5B8CFF'),
  c('x02', 'Surprised jester', 'jester', 3, 'black', 'wide', 'oh', ['none'], 'D', '#5B8CFF', '#EF476F'),
  c('k03', 'King with a monocle', 'king', 1, 'brown', 'smug', 'smirk', ['monocle'], 'D', '#FFD166', '#5B8CFF'),
  c('q03', 'Sleepy queen', 'queen', 0, 'blonde', 'sleepy', 'smile', ['cheeks'], 'C', '#2EC4B6', '#EF476F'),
  c('j03', 'Grinning jack', 'jack', 4, 'black', 'dot', 'grin', ['none'], 'H', '#9B7BFF', '#FFD166'),
  c('x03', 'Jester in sunglasses', 'jester', 1, 'ginger', 'dot', 'grin', ['sunglasses'], 'S', '#EF476F', '#2EC4B6'),
  c('k04', 'Winking king', 'king', 2, 'black', 'wink', 'grin', ['cheeks'], 'C', '#EF476F', '#FFD166'),
  c('q04', 'Queen with a monocle', 'queen', 2, 'grey', 'smug', 'smirk', ['monocle'], 'D', '#5B8CFF', '#2EC4B6'),
  c('j04', 'Sleepy jack', 'jack', 1, 'brown', 'sleepy', 'oh', ['none'], 'S', '#FFD166', '#9B7BFF'),
  c('x04', 'Smug jester', 'jester', 2, 'blonde', 'smug', 'smirk', ['none'], 'H', '#2EC4B6', '#FF8A5B'),
  c('k05', 'Wide-eyed king', 'king', 4, 'white', 'wide', 'oh', ['none'], 'S', '#2EC4B6', '#9B7BFF'),
  c('q05', 'Queen with glasses', 'queen', 3, 'brown', 'wide', 'smile', ['glasses'], 'H', '#FFD166', '#E63946'),
  c('j05', 'Jack in sunglasses', 'jack', 3, 'ginger', 'dot', 'smirk', ['sunglasses'], 'D', '#EF476F', '#2EC4B6'),
  c('x05', 'Sleepy jester', 'jester', 4, 'grey', 'sleepy', 'smile', ['cheeks'], 'S', '#9B7BFF', '#FFD166'),
  c('k06', 'King with glasses', 'king', 0, 'ginger', 'dot', 'smile', ['glasses'], 'H', '#FF8A5B', '#5B8CFF'),
  c('q06', 'Queen sticking out her tongue', 'queen', 1, 'black', 'wink', 'tongue', ['none'], 'C', '#9B7BFF', '#FF8A5B'),
  c('j06', 'Jack with a monocle', 'jack', 2, 'grey', 'smug', 'oh', ['monocle'], 'C', '#5B8CFF', '#FFD166'),
  c('x06', 'Jester with glasses', 'jester', 0, 'blonde', 'wide', 'grin', ['glasses'], 'H', '#FF8A5B', '#5B8CFF'),
  c('k07', 'King sticking out his tongue', 'king', 2, 'grey', 'wink', 'tongue', ['none'], 'D', '#9B7BFF', '#E63946'),
  c('q07', 'Grinning queen', 'queen', 4, 'white', 'dot', 'grin', ['cheeks'], 'S', '#2EC4B6', '#5B8CFF'),
  c('j07', 'Winking jack', 'jack', 0, 'brown', 'wink', 'tongue', ['cheeks'], 'H', '#FF8A5B', '#2EC4B6'),
  c('x07', 'Grinning jester', 'jester', 3, 'brown', 'dot', 'grin', ['cheeks'], 'C', '#5B8CFF', '#FFD166'),
  c('k08', 'Smiling king', 'king', 3, 'white', 'dot', 'smile', ['cheeks'], 'C', '#FFD166', '#2EC4B6'),
  c('q08', 'Surprised queen', 'queen', 0, 'brown', 'wide', 'oh', ['none'], 'D', '#EF476F', '#9B7BFF'),
];

const clash = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
CHARACTERS.forEach((ch, i) => {
  let k = i;
  while (clash(ch.skin, ch.bg) || clash(ch.skin, ch.hair) || clash(ch.skin, ch.robe)) ch.skin = SKIN[++k % SKIN.length];
});

export const characterById = (id: string) => CHARACTERS.find((ch) => ch.id === id);

const INK = '#1B1B1F';
const GOLD = '#FFC53D';
const GOLD_EDGE = '#D99A00';
const RED_SUIT = '#C8243C';
const SYM: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };

// face geometry (inside the 100 x 100 tile)
const FX = 50;
const FY = 58;
const FR = 14;
const EYE_L: [number, number] = [44.5, 56];
const EYE_R: [number, number] = [55.5, 56];
const MOUTH_Y = 64;

/** Behind the face: hair, beard, and the body in its robe. */
function back(ch: Character): ReactElement {
  const shoulders = <Path d="M26 98 C28 80 72 80 74 98 Z" fill={ch.robe} />;
  const ermine = (
    <G>
      <Path d="M34 84 C40 80 60 80 66 84 L66 89 C60 86 40 86 34 89 Z" fill="#FFFFFF" />
      <Circle cx="42" cy="85" r="1.1" fill={INK} />
      <Circle cx="50" cy="84" r="1.1" fill={INK} />
      <Circle cx="58" cy="85" r="1.1" fill={INK} />
    </G>
  );
  switch (ch.role) {
    case 'king':
      return (
        <G>
          {shoulders}
          {ermine}
          {/* the beard sits under the face */}
          <Path d={`M${FX - 15} ${FY + 1} C${FX - 15} ${FY + 26} ${FX + 15} ${FY + 26} ${FX + 15} ${FY + 1} Z`} fill={ch.hair} />
        </G>
      );
    case 'queen':
      return (
        <G>
          <Ellipse cx={FX} cy={FY + 4} rx="20" ry="23" fill={ch.hair} />
          {shoulders}
          {ermine}
        </G>
      );
    case 'jack':
      return (
        <G>
          {shoulders}
          <Path d="M40 82 L50 90 L60 82" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
        </G>
      );
    case 'jester':
      return (
        <G>
          {shoulders}
          {/* a zigzag ruff collar */}
          <Path d="M32 80 L36 86 L40 80 L44 86 L48 80 L52 86 L56 80 L60 86 L64 80 L68 86 L68 79 L32 79 Z" fill="#FFFFFF" stroke={INK} strokeWidth="0.8" />
        </G>
      );
  }
}

/** On top of the head: crown, tiara, cap with a feather, or the three-pointed jester hat. */
function headwear(ch: Character): ReactElement {
  const top = FY - FR;
  switch (ch.role) {
    case 'king':
      return (
        <G>
          <Path d={`M${FX - 14} ${top + 4} L${FX - 12} ${top - 12} L${FX - 5} ${top - 3} L${FX} ${top - 15} L${FX + 5} ${top - 3} L${FX + 12} ${top - 12} L${FX + 14} ${top + 4} Z`} fill={GOLD} stroke={GOLD_EDGE} strokeWidth="1.2" />
          <Circle cx={FX} cy={top - 1} r="2.2" fill="#E63946" />
          <Circle cx={FX - 8} cy={top + 1} r="1.6" fill="#2EC4B6" />
          <Circle cx={FX + 8} cy={top + 1} r="1.6" fill="#2EC4B6" />
        </G>
      );
    case 'queen':
      return (
        <G>
          <Path d={`M${FX - 11} ${top + 3} Q${FX} ${top - 6} ${FX + 11} ${top + 3} L${FX + 9} ${top - 3} L${FX + 4} ${top} L${FX} ${top - 8} L${FX - 4} ${top} L${FX - 9} ${top - 3} Z`} fill={GOLD} stroke={GOLD_EDGE} strokeWidth="1" />
          <Circle cx={FX} cy={top - 8} r="1.8" fill="#EF476F" />
        </G>
      );
    case 'jack':
      return (
        <G>
          {/* a soft cap tipped to one side, with a feather */}
          <Path d={`M${FX - 16} ${top + 6} C${FX - 16} ${top - 8} ${FX + 16} ${top - 10} ${FX + 16} ${top + 4} Z`} fill={ch.robe} />
          <Rect x={FX - 16} y={top + 3} width="32" height="4" rx="2" fill={INK} opacity="0.25" />
          <Path d={`M${FX + 8} ${top - 2} C${FX + 18} ${top - 14} ${FX + 22} ${top - 20} ${FX + 16} ${top - 24} C${FX + 16} ${top - 14} ${FX + 12} ${top - 8} ${FX + 8} ${top - 2} Z`} fill="#FFFFFF" stroke={INK} strokeWidth="0.8" />
        </G>
      );
    case 'jester':
      return (
        <G>
          <Path d={`M${FX - 15} ${top + 5} C${FX - 20} ${top - 6} ${FX - 26} ${top - 10} ${FX - 30} ${top - 14} C${FX - 20} ${top - 13} ${FX - 10} ${top - 8} ${FX - 6} ${top - 2} L${FX} ${top + 5} Z`} fill={ch.robe} />
          <Path d={`M${FX - 6} ${top - 2} C${FX - 4} ${top - 12} ${FX - 2} ${top - 18} ${FX} ${top - 22} C${FX + 2} ${top - 18} ${FX + 4} ${top - 12} ${FX + 6} ${top - 2} L${FX} ${top + 5} Z`} fill="#FFFFFF" stroke={INK} strokeWidth="0.6" />
          <Path d={`M${FX + 15} ${top + 5} C${FX + 20} ${top - 6} ${FX + 26} ${top - 10} ${FX + 30} ${top - 14} C${FX + 20} ${top - 13} ${FX + 10} ${top - 8} ${FX + 6} ${top - 2} L${FX} ${top + 5} Z`} fill={ch.robe} />
          <Rect x={FX - 15} y={top + 2} width="30" height="5" rx="2.5" fill={GOLD} />
          <Circle cx={FX - 30} cy={top - 14} r="3" fill={GOLD} stroke={GOLD_EDGE} strokeWidth="0.8" />
          <Circle cx={FX} cy={top - 22} r="3" fill={GOLD} stroke={GOLD_EDGE} strokeWidth="0.8" />
          <Circle cx={FX + 30} cy={top - 14} r="3" fill={GOLD} stroke={GOLD_EDGE} strokeWidth="0.8" />
        </G>
      );
  }
}

function eyes(kind: Eyes): ReactElement {
  const dot = (x: number, y: number) => (
    <G key={`d${x}`}>
      <Circle cx={x} cy={y} r="2.5" fill={INK} />
      <Circle cx={x - 0.8} cy={y - 0.8} r="0.8" fill="#FFFFFF" />
    </G>
  );
  const shut = (x: number, y: number, up: boolean) => <Path key={`s${x}`} d={`M${x - 3.2} ${y} Q${x} ${up ? y - 3.2 : y + 2.6} ${x + 3.2} ${y}`} stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />;
  const [lx, ly] = EYE_L;
  const [rx, ry] = EYE_R;
  switch (kind) {
    case 'dot':
      return <G>{[dot(lx, ly), dot(rx, ry)]}</G>;
    case 'wink':
      return <G>{[shut(lx, ly, true), dot(rx, ry)]}</G>;
    case 'sleepy':
      return <G>{[shut(lx, ly, false), shut(rx, ry, false)]}</G>;
    case 'wide':
      return (
        <G>
          {[EYE_L, EYE_R].map(([x, y]) => (
            <G key={x}>
              <Circle cx={x} cy={y} r="4" fill="#FFFFFF" stroke={INK} strokeWidth="1.1" />
              <Circle cx={x + 0.6} cy={y + 0.6} r="2" fill={INK} />
            </G>
          ))}
        </G>
      );
    case 'smug':
      return (
        <G>
          {[EYE_L, EYE_R].map(([x, y]) => (
            <G key={x}>
              <Circle cx={x} cy={y + 0.6} r="2.4" fill={INK} />
              <Line x1={x - 3.6} y1={y - 1} x2={x + 3.6} y2={y - 1} stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            </G>
          ))}
        </G>
      );
  }
}

function mouth(kind: Mouth, ch: Character): ReactElement {
  const y = MOUTH_Y;
  const king = ch.role === 'king';
  const m = (() => {
    switch (kind) {
      case 'smile':
        return <Path d={`M${FX - 4.5} ${y} Q${FX} ${y + 4.5} ${FX + 4.5} ${y}`} stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />;
      case 'grin':
        return (
          <G>
            <Path d={`M${FX - 6} ${y - 0.5} Q${FX} ${y + 8} ${FX + 6} ${y - 0.5} Z`} fill="#5A2328" />
            <Rect x={FX - 4.5} y={y - 0.5} width="9" height="2.2" fill="#FFFFFF" />
          </G>
        );
      case 'oh':
        return <Ellipse cx={FX} cy={y + 1.5} rx="2.4" ry="3" fill="#5A2328" />;
      case 'tongue':
        return (
          <G>
            <Ellipse cx={FX + 1.5} cy={y + 3} rx="2.6" ry="3.2" fill="#F27C93" />
            <Path d={`M${FX - 4.5} ${y} Q${FX} ${y + 4.5} ${FX + 4.5} ${y}`} stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </G>
        );
      case 'smirk':
        return <Path d={`M${FX - 4} ${y + 1} Q${FX + 1} ${y + 3} ${FX + 5} ${y - 1.5}`} stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />;
    }
  })();
  // kings get a curly moustache over the mouth
  const tash = king ? <Path d={`M${FX} ${y - 2} C${FX - 3} ${y - 5} ${FX - 9} ${y - 4} ${FX - 10} ${y - 1} C${FX - 7} ${y - 2.5} ${FX - 3} ${y - 1} ${FX} ${y - 1} C${FX + 3} ${y - 1} ${FX + 7} ${y - 2.5} ${FX + 10} ${y - 1} C${FX + 9} ${y - 4} ${FX + 3} ${y - 5} ${FX} ${y - 2} Z`} fill={ch.hair} stroke={INK} strokeWidth="0.4" /> : null;
  return (
    <G>
      {m}
      {tash}
    </G>
  );
}

function extras(ch: Character): ReactElement {
  const [lx, ly] = EYE_L;
  const [rx, ry] = EYE_R;
  return (
    <G>
      {ch.extra.includes('cheeks') ? (
        <G>
          <Circle cx={FX - 9} cy={FY + 4} r="2.6" fill="#F27C93" opacity="0.55" />
          <Circle cx={FX + 9} cy={FY + 4} r="2.6" fill="#F27C93" opacity="0.55" />
        </G>
      ) : null}
      {ch.extra.includes('sunglasses') ? (
        <G>
          <Rect x={lx - 5} y={ly - 3.5} width="9" height="7" rx="3" fill={INK} />
          <Rect x={rx - 4} y={ry - 3.5} width="9" height="7" rx="3" fill={INK} />
          <Line x1={lx + 4} y1={ly - 1.5} x2={rx - 4} y2={ry - 1.5} stroke={INK} strokeWidth="1.6" />
          <Line x1={lx - 3} y1={ly - 1.5} x2={lx} y2={ly - 1.5} stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
        </G>
      ) : null}
      {ch.extra.includes('glasses') ? (
        <G>
          <Circle cx={lx} cy={ly} r="4.6" fill="none" stroke={INK} strokeWidth="1.5" />
          <Circle cx={rx} cy={ry} r="4.6" fill="none" stroke={INK} strokeWidth="1.5" />
          <Line x1={lx + 4.6} y1={ly} x2={rx - 4.6} y2={ry} stroke={INK} strokeWidth="1.5" />
        </G>
      ) : null}
      {ch.extra.includes('monocle') ? (
        <G>
          <Circle cx={rx} cy={ry} r="4.8" fill="rgba(255,255,255,0.25)" stroke={GOLD_EDGE} strokeWidth="1.6" />
          <Path d={`M${rx + 4} ${ry + 3} Q${rx + 8} ${ry + 12} ${rx + 3} ${ry + 20}`} stroke={GOLD_EDGE} strokeWidth="1" fill="none" strokeDasharray="1.5 1.5" />
        </G>
      ) : null}
    </G>
  );
}

/** The art for one avatar (inside a 100 x 100 viewBox): coloured tile, white card, corner pips, the character. */
export function CharacterArt({ ch }: { ch: Character }) {
  const red = ch.suit === 'H' || ch.suit === 'D';
  const clip = `card-${ch.id}`;
  return (
    <G>
      <Rect width="100" height="100" fill={ch.bg} />
      <Defs>
        <ClipPath id={clip}>
          <Rect x="15" y="6" width="70" height="88" rx="9" />
        </ClipPath>
      </Defs>
      <Rect x="15" y="6" width="70" height="88" rx="9" fill="#FFFFFF" />
      <G clipPath={`url(#${clip})`}>
        {/* the character is drawn large so the face reads at small avatar sizes */}
        <G transform="translate(50 61) scale(1.45) translate(-50 -58)">
        {back(ch)}
        {/* ears, then the face */}
        <Circle cx={FX - FR + 0.5} cy={FY + 1} r="3" fill={ch.skin} />
        <Circle cx={FX + FR - 0.5} cy={FY + 1} r="3" fill={ch.skin} />
        {ch.role === 'queen' ? (
          <G>
            <Circle cx={FX - FR + 0.5} cy={FY + 5} r="1.8" fill="#FFFFFF" stroke={INK} strokeWidth="0.4" />
            <Circle cx={FX + FR - 0.5} cy={FY + 5} r="1.8" fill="#FFFFFF" stroke={INK} strokeWidth="0.4" />
          </G>
        ) : null}
        <Circle cx={FX} cy={FY} r={FR} fill={ch.skin} />
        {/* a fringe of hair for queens, jacks and jesters */}
        {ch.role !== 'king' ? <Path d={`M${FX - FR + 1} ${FY - 3} C${FX - FR + 2} ${FY - FR - 2} ${FX + FR - 2} ${FY - FR - 2} ${FX + FR - 1} ${FY - 3} C${FX + 6} ${FY - 8} ${FX - 6} ${FY - 8} ${FX - FR + 1} ${FY - 3} Z`} fill={ch.hair} /> : null}
        {eyes(ch.eyes)}
        {mouth(ch.mouth, ch)}
        {extras(ch)}
        {headwear(ch)}
        </G>
      </G>
      <Rect x="15" y="6" width="70" height="88" rx="9" fill="none" stroke="rgba(0,0,0,0.14)" strokeWidth="1.2" />
      <SvgText x="23" y="19" fontSize="11" fontWeight="bold" fill={red ? RED_SUIT : INK} textAnchor="middle">
        {SYM[ch.suit]}
      </SvgText>
      <SvgText x="77" y="89" fontSize="11" fontWeight="bold" fill={red ? RED_SUIT : INK} textAnchor="middle" transform="rotate(180 78 84)">
        {SYM[ch.suit]}
      </SvgText>
    </G>
  );
}
