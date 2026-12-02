import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, size, space, useTheme } from './theme';
import { IconClose } from './icons';
import { t } from '../i18n';

/**
 * The one top bar for full-screen pages. It owns the safe-area top inset.
 * Pass onBack for a "Back" link, or onClose for an X. `children` replaces the centered title (e.g. a progress bar).
 */
export function Header({ title, sub, onBack, onClose, children }: { title?: ReactNode; sub?: ReactNode; onBack?: () => void; onClose?: () => void; children?: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 6, minHeight: 56, maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>
        {onBack ? (
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ padding: 10, minWidth: 64, minHeight: 48, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.medium, fontSize: size.body, color: c.primary }}>{'‹'} {t('common.back')}</Text>
          </Pressable>
        ) : onClose ? (
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} style={{ padding: 12, minWidth: 48, minHeight: 48, justifyContent: 'center' }}>
            <IconClose color={c.inkSoft} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1, alignItems: children ? 'stretch' : 'center' }}>
          {children ?? (
            <>
              {typeof title === 'string' ? <Text style={{ fontFamily: font.semibold, fontSize: size.heading, color: c.ink }}>{title}</Text> : title}
              {sub ? (typeof sub === 'string' ? <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.accent }}>{sub}</Text> : sub) : null}
            </>
          )}
        </View>
        {!children && (onBack || onClose) ? <View style={{ minWidth: onBack ? 64 : 48 }} /> : null}
      </View>
    </View>
  );
}
