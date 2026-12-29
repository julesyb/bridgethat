/**
 * Long thinking without freezing the screen. A generator that stops (yields) often is run a few milliseconds at a
 * time, with a short rest between slices for taps, animations and the next frame.
 * The generator gets a clock that counts only the time spent working, so its own time limits mean the same
 * whether it runs straight through or in slices.
 */

export interface SliceOptions {
  /** milliseconds of work per slice */
  work?: number;
  /** milliseconds of rest between slices */
  rest?: number;
}

/**
 * Run the generator made by `make` in slices and hand its result to `done`. Returns a function that stops it;
 * a stopped run never calls `done`.
 */
export function runInSlices<T>(make: (clock: () => number) => Generator<void, T, void>, done: (value: T, stats: { spent: number; slices: number }) => void, { work = 12, rest = 4 }: SliceOptions = {}): () => void {
  let spent = 0;
  let slices = 0;
  let sliceStart = 0;
  let working = false;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const clock = () => spent + (working ? Date.now() - sliceStart : 0);
  const gen = make(clock);
  const step = () => {
    timer = null;
    if (stopped) return;
    working = true;
    slices++;
    sliceStart = Date.now();
    let result: IteratorResult<void, T>;
    try {
      do result = gen.next();
      while (!result.done && Date.now() - sliceStart < work);
    } finally {
      spent += Date.now() - sliceStart;
      working = false;
    }
    if (result.done) done(result.value, { spent, slices });
    else timer = setTimeout(step, rest);
  };
  timer = setTimeout(step, 0);
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    gen.return(undefined as T);
  };
}

/** Run a generator to its end in one go. */
export function runToEnd<T>(g: Generator<void, T, void>): T {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}
