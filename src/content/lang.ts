/**
 * Show the lessons and glossary in the chosen language. The French text is a separate download,
 * fetched the first time French is chosen, so English players never pay for it.
 */
import { units } from './index';
import { glossary } from './glossary';
import { translateInPlace } from './localize';
import type { Lang } from '../i18n';

let shown: Lang = 'en';

export async function applyContentLang(lang: Lang): Promise<boolean> {
  if (lang === shown) return false;
  const dict = lang === 'fr' ? (await import('../i18n/content/fr')).default : null;
  translateInPlace(units, dict);
  translateInPlace(glossary, dict);
  shown = lang;
  return true;
}
