/** A sheet that slides up over the table, and the pass-and-play cover that hides a hand until the right player taps. */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Btn } from './kit';
import { SlideUp } from './motion';
import { font, radius, size, space, useTheme } from './theme';
import { t } from '../i18n';

export function Sheet({ children, bottom }: { children: ReactNode; bottom: number }) {
  const c = useTheme();
  return (
    <SlideUp style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, borderColor: c.line, padding: 20, paddingBottom: 20 + bottom }}>
      <View style={{ maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>{children}</View>
    </SlideUp>
  );
}

/** Pass and play: hand the device to `who` (or to declarer). Their cards stay hidden until they tap. */
export function PassCover({ who, declarer, bottom, onReady }: { who: string; declarer?: boolean; bottom: number; onReady: () => void }) {
  const c = useTheme();
  return (
    <Sheet bottom={bottom}>
      <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, textAlign: 'center' }}>{declarer ? t('play.passToDeclarer') : t('play.passTo', { who })}</Text>
      <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft, textAlign: 'center', marginVertical: 12 }}>{t('play.lookAway')}</Text>
      <Btn title={declarer ? t('play.imDeclarer') : t('play.imWho', { who })} onPress={onReady} />
    </Sheet>
  );
}
