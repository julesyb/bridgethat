/**
 * Lessons in the player's language. The English lesson files stay the source; each language has a
 * dictionary per lesson file, English sentence -> translated sentence (src/i18n/content/<lang>/).
 * applyContentLang swaps the text in place (keeping the English originals), so every screen that
 * reads a lesson shows the chosen language with no other change.
 *
 * Only text a player reads is translated. Codes stay as they are: hands, cards, calls, answers, ids.
 */

/** Fields whose string value is prose. `choices` is an array of prose. */
export const TEXT_KEYS = new Set(['title', 'subtitle', 'summary', 'skill', 'body', 'tip', 'prompt', 'explain', 'statement', 'coach', 'hint', 'after', 'caption', 'lead', 'term', 'definition']);
const ARRAY_TEXT_KEYS = new Set(['choices']);
const NEST_KEYS = new Set(['lessons', 'steps', 'diagram']);

type Obj = Record<string, unknown>;

/** Every prose string in a unit, lesson list or glossary, in order, duplicates removed. */
export function collectText(root: unknown): string[] {
  const out = new Set<string>();
  const walk = (o: unknown) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o as Obj)) {
      if (TEXT_KEYS.has(k) && typeof v === 'string') out.add(v);
      else if (ARRAY_TEXT_KEYS.has(k) && Array.isArray(v)) v.forEach((x) => typeof x === 'string' && out.add(x));
      else if (NEST_KEYS.has(k)) walk(v);
    }
  };
  walk(root);
  return [...out];
}

const ORIGINAL = Symbol('en');

/** Replace prose in place with `dict[english]` (or English when missing). Safe to call repeatedly. */
export function translateInPlace(root: unknown, dict: Record<string, string> | null) {
  const walk = (o: unknown) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    const obj = o as Obj & { [ORIGINAL]?: Obj };
    const orig = (obj[ORIGINAL] ??= {});
    for (const [k, v] of Object.entries(obj)) {
      if (TEXT_KEYS.has(k) && typeof v === 'string') {
        const en = (orig[k] as string) ?? (orig[k] = v);
        obj[k] = dict?.[en] ?? en;
      } else if (ARRAY_TEXT_KEYS.has(k) && Array.isArray(v)) {
        const en = (orig[k] as string[]) ?? (orig[k] = [...v]);
        obj[k] = en.map((s) => dict?.[s] ?? s);
      } else if (NEST_KEYS.has(k)) walk(v);
    }
  };
  walk(root);
}
