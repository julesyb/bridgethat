import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, size, space, useTheme } from './theme';
import { IconChevron, IconClose } from './icons';
import { t } from '../i18n';
import { useBack } from './back';

/**
 * The one top bar for full-screen pages. It owns the safe-area top inset.
 * With onBack: a small back arrow and the title beside it, left-aligned and compact.
 * With onClose: an X, and `children` (e.g. a progress bar) or a centered title.
 */
export function Header({ title, sub, onBack, onClose, children, maxWidth = space.maxContent, soft }: { title?: ReactNode; sub?: ReactNode; onBack?: () => void; onClose?: () => void; children?: ReactNode; maxWidth?: number; soft?: boolean }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  // the back button does what this header's arrow or X does
  useBack(onBack ?? onClose);
  if (onBack && !children) {
    return (
      <View style={{ paddingTop: insets.top, backgroundColor: c.bg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.page - 10, minHeight: 48, maxWidth: maxWidth + 2 * space.page, width: '100%', alignSelf: 'center' }}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={6}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed || hovered ? c.surfaceAlt : 'transparent' })}
          >
            <View style={{ transform: [{ rotate: '180deg' }] }}>
              <IconChevron color={soft ? c.inkSoft : c.ink} size={20} />
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            {typeof title === 'string' ? <Text numberOfLines={1} onPress={soft ? onBack : undefined} style={{ fontFamily: soft ? font.regular : font.semibold, fontSize: size.body, color: soft ? c.inkSoft : c.ink }}>{title}</Text> : title}
            {sub ? (typeof sub === 'string' ? <Text style={{ fontFamily: font.regular, fontSize: size.tiny, color: c.inkSoft }}>{sub}</Text> : sub) : null}
          </View>
        </View>
      </View>
    );
  }
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 6, minHeight: 56, maxWidth: space.maxContent, width: '100%', alignSelf: 'center' }}>
        {onClose ? (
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
        {!children && onClose ? <View style={{ minWidth: 48 }} /> : null}
      </View>
    </View>
  );
}
