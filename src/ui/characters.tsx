/**
 * Bridge That's cast: 30 original cartoon characters, drawn in code. Animals with an expression and a silly
 * accessory, on a coloured tile. No outside artwork is used, so they belong to the app.
 */
import type { ReactElement } from 'react';
import { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';

type Animal = 'cat' | 'dog' | 'bear' | 'owl' | 'frog' | 'pig' | 'penguin' | 'fox' | 'bunny' | 'panda';
type Eyes = 'dot' | 'wink' | 'sleepy' | 'wide' | 'smug' | 'hearts';
type Mouth = 'smile' | 'grin' | 'oh' | 'tongue' | 'flat';
type Acc = 'none' | 'tophat' | 'crown' | 'party' | 'beret' | 'curlers' | 'glasses' | 'sunglasses' | 'monocle' | 'bowtie' | 'mustache' | 'headphones' | 'flower';

interface Character {
  id: string;
  label: string;
  animal: Animal;
  eyes: Eyes;
  mouth: Mouth;
  acc: Acc[];
  bg: string;
}

export const CHARACTERS: Character[] = [
  { id: 'c01', label: 'Pig in sunglasses', animal: 'pig', eyes: 'dot', mouth: 'grin', acc: ['sunglasses'], bg: '#5B8CFF' },
  { id: 'c02', label: 'Owl with a monocle and top hat', animal: 'owl', eyes: 'wide', mouth: 'flat', acc: ['monocle', 'tophat'], bg: '#FFD166' },
  { id: 'c03', label: 'Frog wearing a crown', animal: 'frog', eyes: 'smug', mouth: 'smile', acc: ['crown'], bg: '#9B7BFF' },
  { id: 'c04', label: 'Cat in hair curlers', animal: 'cat', eyes: 'sleepy', mouth: 'smile', acc: ['curlers'], bg: '#2EC4B6' },
  { id: 'c05', label: 'Dog with glasses and a bow tie', animal: 'dog', eyes: 'dot', mouth: 'tongue', acc: ['glasses', 'bowtie'], bg: '#FF8A5B' },
  { id: 'c06', label: 'Bear with a party hat', animal: 'bear', eyes: 'wink', mouth: 'grin', acc: ['party'], bg: '#2EC4B6' },
  { id: 'c07', label: 'Penguin in a bow tie', animal: 'penguin', eyes: 'dot', mouth: 'flat', acc: ['bowtie'], bg: '#FF8A5B' },
  { id: 'c08', label: 'Fox in a beret', animal: 'fox', eyes: 'smug', mouth: 'smile', acc: ['beret'], bg: '#5B8CFF' },
  { id: 'c09', label: 'Bunny with headphones', animal: 'bunny', eyes: 'sleepy', mouth: 'smile', acc: ['headphones'], bg: '#FFD166' },
  { id: 'c10', label: 'Panda with heart eyes', animal: 'panda', eyes: 'hearts', mouth: 'grin', acc: ['none'], bg: '#EF476F' },
  { id: 'c11', label: 'Pig with a moustache', animal: 'pig', eyes: 'smug', mouth: 'flat', acc: ['mustache', 'tophat'], bg: '#2EC4B6' },
  { id: 'c12', label: 'Cat in sunglasses', animal: 'cat', eyes: 'dot', mouth: 'smile', acc: ['sunglasses'], bg: '#EF476F' },
  { id: 'c13', label: 'Owl in glasses', animal: 'owl', eyes: 'dot', mouth: 'flat', acc: ['glasses'], bg: '#5B8CFF' },
  { id: 'c14', label: 'Frog with a flower', animal: 'frog', eyes: 'wink', mouth: 'tongue', acc: ['flower'], bg: '#FF8A5B' },
  { id: 'c15', label: 'Dog in a party hat', animal: 'dog', eyes: 'wide', mouth: 'grin', acc: ['party'], bg: '#9B7BFF' },
  { id: 'c16', label: 'Bear with a moustache', animal: 'bear', eyes: 'dot', mouth: 'flat', acc: ['mustache', 'beret'], bg: '#FFD166' },
  { id: 'c17', label: 'Penguin wearing a crown', animal: 'penguin', eyes: 'smug', mouth: 'flat', acc: ['crown'], bg: '#2EC4B6' },
  { id: 'c18', label: 'Fox with headphones', animal: 'fox', eyes: 'wink', mouth: 'grin', acc: ['headphones'], bg: '#EF476F' },
  { id: 'c19', label: 'Bunny in hair curlers', animal: 'bunny', eyes: 'dot', mouth: 'oh', acc: ['curlers'], bg: '#9B7BFF' },
  { id: 'c20', label: 'Panda in a top hat', animal: 'panda', eyes: 'smug', mouth: 'smile', acc: ['tophat', 'bowtie'], bg: '#FFD166' },
  { id: 'c21', label: 'Pig with heart eyes', animal: 'pig', eyes: 'hearts', mouth: 'smile', acc: ['flower'], bg: '#9B7BFF' },
  { id: 'c22', label: 'Cat with a monocle', animal: 'cat', eyes: 'wide', mouth: 'oh', acc: ['monocle'], bg: '#FFD166' },
  { id: 'c23', label: 'Owl in a party hat', animal: 'owl', eyes: 'wink', mouth: 'flat', acc: ['party'], bg: '#EF476F' },
  { id: 'c24', label: 'Frog in sunglasses', animal: 'frog', eyes: 'dot', mouth: 'grin', acc: ['sunglasses'], bg: '#5B8CFF' },
  { id: 'c25', label: 'Dog in a beret', animal: 'dog', eyes: 'sleepy', mouth: 'smile', acc: ['beret'], bg: '#2EC4B6' },
  { id: 'c26', label: 'Bear with headphones', animal: 'bear', eyes: 'sleepy', mouth: 'smile', acc: ['headphones'], bg: '#9B7BFF' },
  { id: 'c27', label: 'Penguin in sunglasses', animal: 'penguin', eyes: 'dot', mouth: 'grin', acc: ['sunglasses'], bg: '#FFD166' },
  { id: 'c28', label: 'Fox wearing a crown', animal: 'fox', eyes: 'dot', mouth: 'tongue', acc: ['crown'], bg: '#2EC4B6' },
  { id: 'c29', label: 'Bunny with a bow tie', animal: 'bunny', eyes: 'wide', mouth: 'grin', acc: ['bowtie'], bg: '#5B8CFF' },
  { id: 'c30', label: 'Panda in hair curlers', animal: 'panda', eyes: 'sleepy', mouth: 'oh', acc: ['curlers'], bg: '#FF8A5B' },
];

export const characterById = (id: string) => CHARACTERS.find((c) => c.id === id);

const INK = '#1B1B1F';
const SKIN: Record<Animal, string> = { cat: '#B8BFCB', dog: '#C8925A', bear: '#8B5E3C', owl: '#9C7B5B', frog: '#6CC24A', pig: '#F6A6B2', penguin: '#1F2937', fox: '#F08A3C', bunny: '#EDE7E3', panda: '#FFFFFF' };

/** Where the eyes sit for each animal. */
function eyeSpots(a: Animal): [number, number][] {
  if (a === 'frog') return [[34, 38], [66, 38]];
  if (a === 'owl') return [[38, 50], [62, 50]];
  return [[40, 52], [60, 52]];
}

function head(a: Animal): ReactElement {
  const s = SKIN[a];
  switch (a) {
    case 'cat':
      return (
        <G>
          <Path d="M24 40 L27 14 L45 30 Z M76 40 L73 14 L55 30 Z" fill={s} />
          <Path d="M28 34 L29 20 L39 29 Z M72 34 L71 20 L61 29 Z" fill="#F7B7C3" />
          <Circle cx="50" cy="56" r="30" fill={s} />
          <Path d="M46 61 L54 61 L50 66 Z" fill="#F48CA0" />
          <Line x1="22" y1="62" x2="38" y2="64" stroke={INK} strokeWidth="1.5" />
          <Line x1="22" y1="68" x2="38" y2="67" stroke={INK} strokeWidth="1.5" />
          <Line x1="78" y1="62" x2="62" y2="64" stroke={INK} strokeWidth="1.5" />
          <Line x1="78" y1="68" x2="62" y2="67" stroke={INK} strokeWidth="1.5" />
        </G>
      );
    case 'dog':
      return (
        <G>
          <Ellipse cx="23" cy="52" rx="9" ry="19" fill="#8A5A2B" transform="rotate(18 23 52)" />
          <Ellipse cx="77" cy="52" rx="9" ry="19" fill="#8A5A2B" transform="rotate(-18 77 52)" />
          <Circle cx="50" cy="56" r="29" fill={s} />
          <Ellipse cx="50" cy="66" rx="13" ry="10" fill="#F1D6B0" />
          <Ellipse cx="50" cy="61" rx="5" ry="3.6" fill={INK} />
        </G>
      );
    case 'bear':
      return (
        <G>
          <Circle cx="26" cy="31" r="10" fill={s} />
          <Circle cx="74" cy="31" r="10" fill={s} />
          <Circle cx="26" cy="31" r="5" fill="#D9B38C" />
          <Circle cx="74" cy="31" r="5" fill="#D9B38C" />
          <Circle cx="50" cy="56" r="30" fill={s} />
          <Ellipse cx="50" cy="66" rx="12" ry="10" fill="#D9B38C" />
          <Ellipse cx="50" cy="61" rx="4.5" ry="3.2" fill={INK} />
        </G>
      );
    case 'owl':
      return (
        <G>
          <Path d="M24 34 L28 16 L40 28 Z M76 34 L72 16 L60 28 Z" fill={s} />
          <Ellipse cx="50" cy="56" rx="31" ry="30" fill={s} />
          <Circle cx="38" cy="50" r="12" fill="#F3E3C3" />
          <Circle cx="62" cy="50" r="12" fill="#F3E3C3" />
          <Path d="M46 58 L54 58 L50 66 Z" fill="#F2A93B" />
        </G>
      );
    case 'frog':
      return (
        <G>
          <Circle cx="34" cy="38" r="12" fill={s} />
          <Circle cx="66" cy="38" r="12" fill={s} />
          <Ellipse cx="50" cy="62" rx="35" ry="24" fill={s} />
          <Circle cx="34" cy="38" r="7.5" fill="#FFFFFF" />
          <Circle cx="66" cy="38" r="7.5" fill="#FFFFFF" />
          <Circle cx="45" cy="56" r="1.6" fill={INK} />
          <Circle cx="55" cy="56" r="1.6" fill={INK} />
        </G>
      );
    case 'pig':
      return (
        <G>
          <Path d="M26 36 L24 18 L40 28 Z M74 36 L76 18 L60 28 Z" fill="#F48CA0" />
          <Circle cx="50" cy="56" r="30" fill={s} />
          <Ellipse cx="50" cy="64" rx="11" ry="8" fill="#F48CA0" />
          <Ellipse cx="46" cy="64" rx="2" ry="3" fill="#B5455C" />
          <Ellipse cx="54" cy="64" rx="2" ry="3" fill="#B5455C" />
        </G>
      );
    case 'penguin':
      return (
        <G>
          <Circle cx="50" cy="56" r="31" fill={s} />
          <Path d="M50 40 C34 30 22 46 28 64 C34 82 66 82 72 64 C78 46 66 30 50 40 Z" fill="#FFFFFF" />
          <Path d="M43 60 L57 60 L50 69 Z" fill="#F59E0B" />
        </G>
      );
    case 'fox':
      return (
        <G>
          <Path d="M22 42 L24 12 L44 30 Z M78 42 L76 12 L56 30 Z" fill={s} />
          <Path d="M27 34 L28 20 L38 29 Z M73 34 L72 20 L62 29 Z" fill="#FFFFFF" />
          <Circle cx="50" cy="56" r="30" fill={s} />
          <Path d="M22 58 C30 76 44 82 50 82 C56 82 70 76 78 58 C68 66 58 64 50 72 C42 64 32 66 22 58 Z" fill="#FFFFFF" />
          <Circle cx="50" cy="64" r="3.6" fill={INK} />
        </G>
      );
    case 'bunny':
      return (
        <G>
          <Ellipse cx="38" cy="20" rx="8" ry="20" fill={s} />
          <Ellipse cx="62" cy="20" rx="8" ry="20" fill={s} />
          <Ellipse cx="38" cy="20" rx="4" ry="14" fill="#F7B7C3" />
          <Ellipse cx="62" cy="20" rx="4" ry="14" fill="#F7B7C3" />
          <Circle cx="50" cy="58" r="29" fill={s} />
          <Circle cx="50" cy="61" r="3" fill="#F48CA0" />
          <Rect x="46" y="72" width="8" height="6" rx="1.5" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
        </G>
      );
    case 'panda':
      return (
        <G>
          <Circle cx="27" cy="31" r="10" fill={INK} />
          <Circle cx="73" cy="31" r="10" fill={INK} />
          <Circle cx="50" cy="56" r="30" fill={s} />
          <Ellipse cx="40" cy="52" rx="8" ry="10" fill={INK} transform="rotate(25 40 52)" />
          <Ellipse cx="60" cy="52" rx="8" ry="10" fill={INK} transform="rotate(-25 60 52)" />
          <Ellipse cx="50" cy="62" rx="4.5" ry="3.2" fill={INK} />
        </G>
      );
  }
}

function eyes(kind: Eyes, a: Animal): ReactElement {
  const [[lx, ly], [rx, ry]] = eyeSpots(a);
  // on dark patches (panda, penguin) the pupils are white
  const pupil = a === 'panda' ? '#FFFFFF' : INK;
  const dot = (x: number, y: number) => (
    <G key={`${x}`}>
      <Circle cx={x} cy={y} r="4.2" fill={pupil} />
      <Circle cx={x - 1.3} cy={y - 1.3} r="1.3" fill={a === 'panda' ? INK : '#FFFFFF'} />
    </G>
  );
  const shut = (x: number, y: number, up: boolean) => <Path key={`s${x}`} d={`M${x - 5} ${y} Q${x} ${up ? y - 5 : y + 4} ${x + 5} ${y}`} stroke={pupil} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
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
          {[lx, rx].map((x, i) => (
            <G key={x}>
              <Circle cx={x} cy={i ? ry : ly} r="7" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
              <Circle cx={x + 1} cy={(i ? ry : ly) + 1} r="3.2" fill={INK} />
            </G>
          ))}
        </G>
      );
    case 'smug':
      return (
        <G>
          {[lx, rx].map((x, i) => (
            <G key={x}>
              <Circle cx={x} cy={i ? ry : ly} r="4.2" fill={pupil} />
              <Line x1={x - 6} y1={(i ? ry : ly) - 1.5} x2={x + 6} y2={(i ? ry : ly) - 1.5} stroke={pupil} strokeWidth="2.6" strokeLinecap="round" />
            </G>
          ))}
        </G>
      );
    case 'hearts':
      return (
        <G>
          {[lx, rx].map((x, i) => {
            const y = i ? ry : ly;
            return <Path key={x} d={`M${x} ${y + 4} C${x - 8} ${y - 1} ${x - 4} ${y - 7} ${x} ${y - 3} C${x + 4} ${y - 7} ${x + 8} ${y - 1} ${x} ${y + 4} Z`} fill="#E63946" />;
          })}
        </G>
      );
  }
}

function mouth(kind: Mouth, a: Animal): ReactElement | null {
  if (a === 'penguin' || a === 'owl') return kind === 'grin' || kind === 'oh' ? <Ellipse cx="50" cy="74" rx="3" ry="3.5" fill="#3B1F1F" /> : null;
  const y = a === 'dog' || a === 'bear' ? 70 : a === 'pig' ? 74 : a === 'frog' ? 66 : 70;
  const w = a === 'frog' ? 14 : 8;
  switch (kind) {
    case 'smile':
      return <Path d={`M${50 - w} ${y} Q50 ${y + 8} ${50 + w} ${y}`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
    case 'grin':
      return (
        <G>
          <Path d={`M${50 - w - 2} ${y - 1} Q50 ${y + 13} ${50 + w + 2} ${y - 1} Z`} fill="#3B1F1F" />
          <Rect x={50 - w + 1} y={y - 1} width={(w - 1) * 2} height="3.5" fill="#FFFFFF" />
        </G>
      );
    case 'oh':
      return <Ellipse cx="50" cy={y + 2} rx="3.5" ry="4.5" fill="#3B1F1F" />;
    case 'tongue':
      return (
        <G>
          <Ellipse cx="53" cy={y + 5} rx="4" ry="5" fill="#F27C93" />
          <Path d={`M${50 - w} ${y} Q50 ${y + 8} ${50 + w} ${y}`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </G>
      );
    case 'flat':
      return <Line x1={50 - w + 2} y1={y + 1} x2={50 + w - 2} y2={y + 1} stroke={INK} strokeWidth="2.6" strokeLinecap="round" />;
  }
}

function accessory(kind: Acc, a: Animal): ReactElement | null {
  const [[lx, ly], [rx, ry]] = eyeSpots(a);
  const top = a === 'bunny' ? 30 : a === 'frog' ? 28 : 27;
  switch (kind) {
    case 'none':
      return null;
    case 'tophat':
      return (
        <G>
          <Rect x="35" y={top - 22} width="30" height="22" rx="2" fill={INK} />
          <Rect x="35" y={top - 6} width="30" height="5" fill="#E63946" />
          <Rect x="27" y={top - 2} width="46" height="5" rx="2.5" fill={INK} />
        </G>
      );
    case 'crown':
      return (
        <G>
          <Path d={`M31 ${top + 2} L34 ${top - 16} L42 ${top - 5} L50 ${top - 20} L58 ${top - 5} L66 ${top - 16} L69 ${top + 2} Z`} fill="#FFD166" stroke="#D99A00" strokeWidth="1.5" />
          <Circle cx="50" cy={top - 4} r="2.6" fill="#EF476F" />
          <Circle cx="38" cy={top - 2} r="2" fill="#2EC4B6" />
          <Circle cx="62" cy={top - 2} r="2" fill="#2EC4B6" />
        </G>
      );
    case 'party':
      return (
        <G transform={`rotate(-14 50 ${top})`}>
          <Polygon points={`38,${top + 2} 50,${top - 26} 62,${top + 2}`} fill="#EF476F" />
          <Line x1="42" y1={top - 7} x2="56" y2={top - 3} stroke="#FFD166" strokeWidth="3" />
          <Line x1="46" y1={top - 16} x2="53" y2={top - 14} stroke="#FFD166" strokeWidth="3" />
          <Circle cx="50" cy={top - 26} r="4" fill="#FFD166" />
        </G>
      );
    case 'beret':
      return (
        <G>
          <Ellipse cx="45" cy={top + 1} rx="24" ry="8" fill="#E63946" transform={`rotate(-10 45 ${top})`} />
          <Circle cx="44" cy={top - 7} r="3" fill="#E63946" />
        </G>
      );
    case 'curlers':
      return (
        <G>
          <Rect x="28" y={top - 2} width="13" height="9" rx="4.5" fill="#F7A8C4" stroke="#FFFFFF" strokeWidth="1.5" />
          <Rect x="43.5" y={top - 7} width="13" height="9" rx="4.5" fill="#8EC5FF" stroke="#FFFFFF" strokeWidth="1.5" />
          <Rect x="59" y={top - 2} width="13" height="9" rx="4.5" fill="#FFD166" stroke="#FFFFFF" strokeWidth="1.5" />
        </G>
      );
    case 'glasses':
      return (
        <G>
          <Circle cx={lx} cy={ly} r="9" fill="rgba(255,255,255,0.25)" stroke={INK} strokeWidth="2.6" />
          <Circle cx={rx} cy={ry} r="9" fill="rgba(255,255,255,0.25)" stroke={INK} strokeWidth="2.6" />
          <Line x1={lx + 9} y1={ly} x2={rx - 9} y2={ry} stroke={INK} strokeWidth="2.6" />
        </G>
      );
    case 'sunglasses':
      return (
        <G>
          <Rect x={lx - 10} y={ly - 6} width="18" height="12" rx="5" fill={INK} />
          <Rect x={rx - 8} y={ry - 6} width="18" height="12" rx="5" fill={INK} />
          <Line x1={lx + 8} y1={ly - 2} x2={rx - 8} y2={ry - 2} stroke={INK} strokeWidth="3" />
          <Line x1={lx - 6} y1={ly - 3} x2={lx - 1} y2={ly - 3} stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
        </G>
      );
    case 'monocle':
      return (
        <G>
          <Circle cx={rx} cy={ry} r="9" fill="rgba(255,255,255,0.25)" stroke="#D4A017" strokeWidth="2.6" />
          <Path d={`M${rx + 7} ${ry + 6} Q${rx + 12} ${ry + 22} ${rx + 4} ${ry + 32}`} stroke="#D4A017" strokeWidth="1.6" fill="none" strokeDasharray="2 2" />
        </G>
      );
    case 'bowtie':
      return (
        <G>
          <Path d="M50 88 L37 81 L37 95 Z M50 88 L63 81 L63 95 Z" fill="#E63946" />
          <Circle cx="50" cy="88" r="3.2" fill="#B81D2B" />
        </G>
      );
    case 'mustache':
      return <Path d="M50 66 C45 60 36 61 32 68 C37 66 43 68 50 68 C57 68 63 66 68 68 C64 61 55 60 50 66 Z" fill="#3B2A1A" />;
    case 'headphones':
      return (
        <G>
          <Path d="M20 58 A30 30 0 0 1 80 58" stroke={INK} strokeWidth="5" fill="none" />
          <Rect x="13" y="50" width="11" height="18" rx="4" fill="#EF476F" />
          <Rect x="76" y="50" width="11" height="18" rx="4" fill="#EF476F" />
        </G>
      );
    case 'flower':
      return (
        <G>
          {[0, 72, 144, 216, 288].map((d) => (
            <Circle key={d} cx={72 + 6 * Math.cos((d * Math.PI) / 180)} cy={top + 4 + 6 * Math.sin((d * Math.PI) / 180)} r="5" fill="#FF8FB1" />
          ))}
          <Circle cx="72" cy={top + 4} r="3.5" fill="#FFD166" />
        </G>
      );
  }
}

/** The SVG body of one character (inside a 100 x 100 viewBox), background tile included. */
export function CharacterArt({ ch }: { ch: Character }) {
  return (
    <G>
      <Rect width="100" height="100" fill={ch.bg} />
      <G transform="translate(0 4)">
        {head(ch.animal)}
        {eyes(ch.eyes, ch.animal)}
        {mouth(ch.mouth, ch.animal)}
        {ch.acc.map((x) => (
          <G key={x}>{accessory(x, ch.animal)}</G>
        ))}
      </G>
    </G>
  );
}
