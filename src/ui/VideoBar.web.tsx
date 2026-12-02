/**
 * Video at a table with friends, on the website. A small Video button at the top right; once on, a column of
 * small tiles (you first, then each player with their seat and name) with mute, camera and leave buttons.
 * The video goes straight between the players' browsers; see net/video.ts.
 */
import { createElement, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { font, size, useTheme } from './theme';
import { IconCamera, IconClose, IconMic } from './icons';
import { VideoMesh, videoSupported } from '../net/video';
import { t } from '../i18n';
import type { VideoBarProps } from './VideoBar';

export type { VideoBarProps };

function Video({ stream, self }: { stream: MediaStream; self?: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream;
  }, [stream]);
  // your own picture is mirrored, like a mirror; your own sound is never played back to you
  return createElement('video', {
    ref,
    autoPlay: true,
    playsInline: true,
    muted: !!self,
    style: { width: '100%', height: '100%', objectFit: 'cover', transform: self ? 'scaleX(-1)' : undefined, backgroundColor: '#11162A', display: 'block' },
  });
}

export function VideoBar({ me, present, label, send, inbox, top }: VideoBarProps) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const narrow = width < 600;
  const tileW = narrow ? 92 : 132;
  const tileH = Math.round(tileW * 0.75);
  const [, redraw] = useReducer((x: number) => x + 1, 0);
  const mesh = useMemo(() => new VideoMesh(me, send, redraw), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [mine, setMine] = useState<MediaStream | null>(null);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [note, setNote] = useState('');

  useEffect(() => {
    inbox.current = (s) => void mesh.handle(s);
    return () => {
      inbox.current = null;
      mesh.stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => mesh.keepOnly(present), [present.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!videoSupported()) return null;

  const join = async () => {
    setNote('');
    try {
      setMine(await mesh.start());
      setMic(true);
      setCam(true);
    } catch {
      setNote(t('video.blocked'));
    }
  };
  const leave = () => {
    mesh.stop();
    setMine(null);
  };

  const round = (on: boolean) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: on ? c.surface : c.bad });
  const tile = (key: string, stream: MediaStream, name: string, self?: boolean) => (
    <View key={key} style={{ width: tileW, height: tileH, borderRadius: 12, overflow: 'hidden', backgroundColor: '#11162A', borderWidth: 2, borderColor: c.surface }}>
      <Video stream={stream} self={self} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,14,30,0.6)', paddingVertical: 2, paddingHorizontal: 6 }}>
        <Text numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: size.tiny, color: '#FFFFFF' }}>{name}</Text>
      </View>
    </View>
  );

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', right: 12, top, zIndex: 300, alignItems: 'flex-end', gap: 8 }}>
      {mine ? (
        <>
          {tile('me', mine, t('video.you'), true)}
          {[...mesh.streams.entries()].map(([id, stream]) => tile(id, stream, label(id)))}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={mic ? t('video.mute') : t('video.unmute')} onPress={() => { mesh.setMic(!mic); setMic(!mic); }} style={round(mic)}>
              <IconMic size={20} color={mic ? c.ink : '#FFFFFF'} off={!mic} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={cam ? t('video.cameraOff') : t('video.cameraOn')} onPress={() => { mesh.setCamera(!cam); setCam(!cam); }} style={round(cam)}>
              <IconCamera size={20} color={cam ? c.ink : '#FFFFFF'} off={!cam} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t('video.leave')} onPress={leave} style={round(true)}>
              <IconClose size={18} color={c.ink} />
            </Pressable>
          </View>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('video.join')}
          onPress={join}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 })}
        >
          <IconCamera size={20} color={c.ink} />
          <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{t('video.join')}</Text>
        </Pressable>
      )}
      {note ? (
        <View style={{ maxWidth: 240, backgroundColor: c.surface, borderRadius: 12, padding: 10 }}>
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.ink }}>{note}</Text>
        </View>
      ) : null}
    </View>
  );
}
