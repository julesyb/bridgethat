/**
 * A small record of how long the computer takes to play, for finding slowdowns on a real phone.
 * Hidden: a long press on the version line in Settings shows it. Nothing is saved or sent anywhere.
 */
type Think = { hand: number; wall: number; work: number; slices: number; late: number; level: string };

const thinks: Think[] = [];
let hands = 0;
const started = Date.now();

/** a hand has started */
export function handStarted() {
  hands++;
}

/** one robot card: time from asking to the answer, time actually spent thinking, how many slices it took, and how late its card went down */
export function robotThought(wall: number, work: number, slices: number, late: number, level: string) {
  thinks.push({ hand: hands, wall, work, slices, late, level });
  if (thinks.length > 400) thinks.splice(0, thinks.length - 400);
}

function heapMB(): number | null {
  try {
    const h = (globalThis as { HermesInternal?: { getInstrumentedStats?: () => Record<string, number> } }).HermesInternal?.getInstrumentedStats?.();
    const bytes = h?.js_heapSize ?? h?.js_allocatedBytes;
    return typeof bytes === 'number' ? Math.round(bytes / 1e6) : null;
  } catch {
    return null;
  }
}

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

/** a few lines to read off the screen */
export function perfReport(): string {
  const byHand = new Map<number, Think[]>();
  for (const t of thinks) byHand.set(t.hand, [...(byHand.get(t.hand) ?? []), t]);
  const rows = [...byHand.entries()].slice(-8).map(([h, ts]) => {
    const wall = avg(ts.map((t) => t.wall));
    const work = avg(ts.map((t) => t.work));
    const lag = avg(ts.map((t) => (t.slices > 1 ? (t.wall - t.work) / (t.slices - 1) : 0)));
    const late = avg(ts.map((t) => t.late));
    return `hand ${h} (${ts[0].level}): think ${wall} ms (busy ${work}), gap ${lag}, late ${late} ms`;
  });
  const mins = Math.round((Date.now() - started) / 60000);
  const heap = heapMB();
  return [`${hands} hands in ${mins} min${heap !== null ? `, memory ${heap} MB` : ''}`, ...rows].join('\n');
}
