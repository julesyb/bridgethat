/**
 * The app's faces (see `font` in theme.ts): four for the interface, and a handwriting face for the score sheet. Phones and tablets bundle the TTFs.
 * Each face is imported from its own subpath so only these files are bundled, not every weight.
 * The web loads small woff2 files instead: see fonts.web.ts.
 */
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { InterTight_600SemiBold } from '@expo-google-fonts/inter-tight/600SemiBold';
import { Caveat_600SemiBold } from '@expo-google-fonts/caveat/600SemiBold';

/** [loaded, error], like expo-font's useFonts */
export function useAppFonts(): [boolean, Error | null] {
  return useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, InterTight_600SemiBold, Caveat_600SemiBold });
}
