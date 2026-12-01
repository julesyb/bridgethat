import { Pressable, Text, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Eyebrow, Title, shadow } from '../ui/kit';
import { font, useTheme } from '../ui/theme';
import { IconLock } from '../ui/icons';
import { useProgress, today } from '../progress';
import { DRILL_IDS, type DrillId } from '../content/types';
import { DRILL_INFO } from '../engine/drills';
import { drillLesson, drillUnlocked } from '../content/curriculum';
import { dueCount } from '../session';

export type ModeAction = { type: 'play' } | { type: 'daily' } | { type: 'review' } | { type: 'drill'; drill: DrillId };

function Tile({ glyph, title, sub, onPress, disabled, accent }: { glyph: string; title: string; sub: string; onPress: () => void; disabled?: boolean; accent?: string }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[{ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: c.surface, borderRadius: 14, padding: 14, marginBottom: 10, opacity: disabled ? 0.55 : 1 }, shadow(c.dark)]}>
      <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: accent ?? c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        {disabled ? <IconLock color={c.muted} /> : <Text style={{ fontSize: 24, color: glyph === '♥' || glyph === '♦' ? c.redSuit : accent ? '#1C1B22' : c.ink, fontFamily: font.serif }}>{glyph}</Text>}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.bold, fontSize: 17, color: c.ink }}>{title}</Text>
        <Text style={{ fontFamily: font.regular, fontSize: 14, color: c.muted, lineHeight: 19 }}>{sub}</Text>
      </View>
    </Pressable>
  );
}

const GLYPHS = ['♠', '♥', '♦', '♣'];

export function Modes({ go }: { go: (a: ModeAction) => void }) {
  const c = useTheme();
  const { p } = useProgress();
  const due = dueCount(p);
  return (
    <Screen>
      <Title plain="Game" gold="modes" size={30} />
      <Eyebrow gold>Play</Eyebrow>
      <Tile glyph={'♠'} accent={c.gold} title="Play a Hand" sub={`Declare a real deal against robot defenders. ${p.hands.played ? `${p.hands.made}/${p.hands.played} made.` : 'Best after Unit 9.'}`} onPress={() => go({ type: 'play' })} />
      <Tile glyph="10" title="Daily Challenge" sub={p.daily[today()] !== undefined ? `Today: ${p.daily[today()]}/10. New set tomorrow.` : 'Ten hands, a new set every day.'} onPress={() => go({ type: 'daily' })} />
      <Tile glyph={'↻'} title="Review" sub={due ? `${due} due now. Spaced repetition keeps old skills fresh.` : 'Nothing due. Questions come back as you learn.'} onPress={() => go({ type: 'review' })} disabled={!due} />
      <Eyebrow>Drills</Eyebrow>
      <Text style={{ fontFamily: font.regular, color: c.muted, fontSize: 14, marginBottom: 10 }}>Endless fresh hands for one skill. Each opens once its lesson is done.</Text>
      {DRILL_IDS.map((d, i) => {
        const info = DRILL_INFO[d];
        const open = drillUnlocked(p, d);
        const st = p.drills[d];
        const lesson = drillLesson(d);
        return (
          <Tile
            key={d}
            glyph={GLYPHS[i % 4]}
            title={info.title}
            sub={open ? `${info.blurb}${st ? ` ${Math.round((st.correct / st.played) * 100)}% of ${st.played}.` : ''}` : `Unlocks after "${lesson?.title ?? 'its lesson'}".`}
            disabled={!open}
            onPress={() => go({ type: 'drill', drill: d })}
          />
        );
      })}
    </Screen>
  );
}
