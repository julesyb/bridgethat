import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { font, useTheme } from './theme';
import { t } from '../i18n';

/**
 * The course as a bridge: one deck plank per module.
 * Finished planks are laid in green, the current one is half laid,
 * the rest are outlines. A marker stands over the current plank.
 * `part` is how far into the current module you are, 0 to 1.
 * Each plank carries its module's number. With `onPick`, a plank can be tapped to go to that module.
 */
export function BridgeMap({ total, done, part, current, onPick, labels }: { total: number; done: number; part: number; current: number | null; onPick?: (i: number) => void; labels?: string[] }) {
  const c = useTheme();
  const W = 360;
  const H = 150;
  const left = 10;
  const right = W - 10;
  const deckY = 100;
  const PH = 18; // plank height: room for the module number inside it
  const gap = 2;
  const pw = (right - left - gap * (total - 1)) / total;
  const x = (i: number) => left + i * (pw + gap);
  // two towers at a third and two thirds, cables hanging between them
  const t1 = left + (right - left) / 3;
  const t2 = left + ((right - left) * 2) / 3;
  const top = 14;
  const cable = `M${left} ${deckY} Q${(left + t1) / 2} ${deckY - 18} ${t1} ${top} Q${(t1 + t2) / 2} ${deckY + 20} ${t2} ${top} Q${(t2 + right) / 2} ${deckY - 18} ${right} ${deckY}`;
  // hangers: from the deck up to where the cable sits above it
  const cableY = (px: number) => {
    const quad = (a: number, b: number, p0: number, p1: number, p2: number) => {
      const s = (px - a) / (b - a);
      return (1 - s) * (1 - s) * p0 + 2 * (1 - s) * s * p1 + s * s * p2;
    };
    if (px < t1) return quad(left, t1, deckY, deckY - 18, top);
    if (px < t2) return quad(t1, t2, top, deckY + 20, top);
    return quad(t2, right, top, deckY - 18, deckY);
  };
  const hangers = Array.from({ length: 13 }, (_, i) => left + ((right - left) * (i + 1)) / 14).filter((h) => Math.abs(h - t1) > 8 && Math.abs(h - t2) > 8);
  const steel = c.lineControl;
  const water = c.lineControl;
  const mx = current === null ? null : x(current) + pw / 2;

  return (
    <View accessibilityRole={onPick ? undefined : 'image'} accessibilityLabel={onPick ? undefined : t('learn.doneOf', { done, n: total })} style={{ width: '100%', aspectRatio: W / H }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        <Path d={`M24 ${deckY + 30}h26M96 ${deckY + 40}h34M190 ${deckY + 32}h22M262 ${deckY + 42}h30M320 ${deckY + 30}h22`} stroke={water} strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" />
        {/* the towers stop at the deck and carry on below it, so they never cover a plank's number */}
        {[t1, t2].map((tx) => (
          <G key={tx}>
            <Rect x={tx - 4} y={top} width={8} height={deckY - top - 1} rx={2} fill={steel} />
            <Rect x={tx - 4} y={deckY + PH + 1} width={8} height={26 - PH} rx={2} fill={steel} />
          </G>
        ))}
        <Path d={cable} fill="none" stroke={steel} strokeWidth={1.5} />
        <G stroke={steel} strokeWidth={1}>
          {hangers.map((h) => (
            <Path key={h} d={`M${h} ${cableY(h)}V${deckY}`} />
          ))}
        </G>
        {Array.from({ length: total }, (_, i) => {
          const laid = i < done;
          const now = i === current;
          return (
            <G key={i}>
              <Rect x={x(i)} y={deckY} width={pw} height={PH} rx={2} fill={laid ? c.primary : now ? c.primarySoft : 'none'} stroke={laid ? 'none' : now ? c.primary : steel} strokeWidth={1} strokeDasharray={laid || now ? undefined : '3 2'} />
              {now && part > 0 ? <Rect x={x(i)} y={deckY + PH - 3} width={pw * Math.min(1, part)} height={3} rx={1.5} fill={c.primary} /> : null}
              {pw >= 12 ? (
                <SvgText x={x(i) + pw / 2} y={deckY + PH / 2 + 3.5} fontSize={pw >= 20 ? 10 : 8} fontFamily={font.semibold} fontWeight="600" fill={laid ? c.onPrimary : now ? c.primary : c.inkSoft} textAnchor="middle">
                  {String(i + 1)}
                </SvgText>
              ) : null}
            </G>
          );
        })}
        {mx !== null ? (
          <G>
            {/* you are here: a pin over the current plank */}
            <Path d={`M${mx} ${deckY - 12}V${deckY}`} stroke={c.primary} strokeWidth={1.5} />
            <Circle cx={mx} cy={deckY - 17} r={6} fill={c.primary} />
          </G>
        ) : null}
      </Svg>
      {/* one tap target per plank, a little taller than the plank so it is easy to hit */}
      {onPick
        ? Array.from({ length: total }, (_, i) => (
            <Pressable
              key={i}
              onPress={() => onPick(i)}
              accessibilityRole="button"
              accessibilityLabel={labels?.[i] ?? String(i + 1)}
              hitSlop={4}
              style={({ hovered, pressed }: { hovered?: boolean; pressed?: boolean }) => ({
                position: 'absolute',
                left: `${(x(i) / W) * 100}%`,
                width: `${(pw / W) * 100}%`,
                top: `${((deckY - 30) / H) * 100}%`,
                height: `${((PH + 44) / H) * 100}%`,
                borderRadius: 6,
                backgroundColor: pressed ? c.primarySoft : hovered ? c.surfaceAlt : 'transparent',
                opacity: pressed || hovered ? 0.6 : 1,
              })}
            />
          ))
        : null}
    </View>
  );
}
