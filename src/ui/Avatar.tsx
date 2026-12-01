/**
 * Generated avatars: bold geometric shapes in colours that sit well on the royal blue board.
 * Made on the device from a short seed string, so nothing is fetched and nothing leaves the phone.
 * The same seed always draws the same avatar, so a seed is all that needs storing or sending to friends.
 */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Rect } from 'react-native-svg';
import { font, radius, size, useTheme } from './theme';

const PALETTE = ['#5B8CFF', '#0F1B47', '#FFFFFF', '#FF8A5B', '#FFD166', '#2EC4B6', '#EF476F', '#9B7BFF'];

/** Small, fast, deterministic random numbers from a string. */
function rngFrom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The robots' avatars: the same every game, so you get to know them. */
export const ROBOT_AVATAR: Record<'N' | 'E' | 'S' | 'W', string> = { N: 'partner-k', E: 'east-q3', S: 'south-j', W: 'west-a7' };

export const newAvatarSeed = () => Math.random().toString(36).slice(2, 9);

export function Avatar({ seed, size: S = 40, ring }: { seed: string; size?: number; ring?: string }) {
  const shapes = useMemo(() => {
    const r = rngFrom(seed || 'bridge');
    const pick = (avoid: string[] = []) => {
      const options = PALETTE.filter((x) => !avoid.includes(x));
      return options[Math.floor(r() * options.length)];
    };
    const bg = pick(['#FFFFFF']); // always a coloured tile, so it reads on any background
    const a = pick([bg]);
    const b = pick([bg, a]);
    const c = pick([bg, b]);
    return {
      bg,
      circle: { fill: a, cx: 20 + r() * 60, cy: 20 + r() * 60, r: 22 + r() * 18 },
      bar: { fill: b, x: r() * 50, y: r() * 50, w: 30 + r() * 40, h: 18 + r() * 22, rot: Math.floor(r() * 4) * 45 },
      stripe: { fill: c, y: 30 + r() * 40, rot: -30 + r() * 60 },
      dot: { fill: pick([bg]), cx: 25 + r() * 50, cy: 25 + r() * 50 },
    };
  }, [seed]);
  const id = `av-${seed}`;
  return (
    <View style={{ width: S, height: S, borderRadius: S * 0.3, overflow: 'hidden', borderWidth: ring ? 2.5 : 0, borderColor: ring }}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Defs>
          <ClipPath id={id}>
            <Rect width="100" height="100" />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${id})`}>
          <Rect width="100" height="100" fill={shapes.bg} />
          <Rect x="-20" y={shapes.stripe.y} width="140" height="10" fill={shapes.stripe.fill} transform={`rotate(${shapes.stripe.rot} 50 50)`} />
          <Circle cx={shapes.circle.cx} cy={shapes.circle.cy} r={shapes.circle.r} fill={shapes.circle.fill} />
          <Rect x={shapes.bar.x} y={shapes.bar.y} width={shapes.bar.w} height={shapes.bar.h} rx="4" fill={shapes.bar.fill} transform={`rotate(${shapes.bar.rot} 50 50)`} />
          <Circle cx={shapes.dot.cx} cy={shapes.dot.cy} r="7" fill={shapes.dot.fill} />
        </G>
      </Svg>
    </View>
  );
}

/** A grid of generated avatars to choose from, with More for a fresh batch. */
export function AvatarPicker({ value, onChange }: { value: string; onChange: (seed: string) => void }) {
  const c = useTheme();
  const fresh = () => Array.from({ length: 11 }, newAvatarSeed);
  const [batch, setBatch] = useState<string[]>(() => fresh());
  const options = value ? [value, ...batch.filter((x) => x !== value)].slice(0, 12) : [...batch, newAvatarSeed()].slice(0, 12);
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        {options.map((s) => (
          <Pressable key={s} onPress={() => onChange(s)} accessibilityRole="button" accessibilityLabel={s === value ? 'Your avatar, selected' : 'Choose this avatar'} style={{ padding: 3, borderRadius: 18, borderWidth: 3, borderColor: s === value ? c.primary : 'transparent' }}>
            <Avatar seed={s} size={54} />
          </Pressable>
        ))}
      </View>
      <Pressable onPress={() => setBatch(fresh())} accessibilityRole="button" style={{ alignSelf: 'center', marginTop: 12, minHeight: 44, paddingHorizontal: 18, borderRadius: radius.chip, borderWidth: 1, borderColor: c.lineControl, justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.ink }}>More</Text>
      </Pressable>
    </View>
  );
}
