/**
 * Validates every unit in src/content/units. Run: npm run validate
 * Checks hands, cards, calls, answers, ids and drill names.
 */
import { units } from '../src/content/index';
import { glossary } from '../src/content/glossary';
import { DRILL_IDS, DRILL_FOCUS, type Lesson, type Step, type DealDiagram, type AuctionDisplay } from '../src/content/types';
import { parseHand, parseCard, parseCall, cardId, sameCard } from '../src/engine/cards';

const errors: string[] = [];
const warn: string[] = [];
const ids = new Set<string>();

function checkHand(where: string, text: string | undefined, full: boolean) {
  if (text === undefined) return [];
  try {
    const h = parseHand(text);
    if (full && h.length !== 13) errors.push(`${where}: hand "${text}" has ${h.length} cards (needs 13)`);
    if (h.length > 13) errors.push(`${where}: hand "${text}" has ${h.length} cards`);
    const seen = new Set<string>();
    for (const c of h) {
      if (seen.has(cardId(c))) errors.push(`${where}: duplicate card ${cardId(c)} in "${text}"`);
      seen.add(cardId(c));
    }
    return h;
  } catch (e) {
    errors.push(`${where}: ${(e as Error).message}`);
    return [];
  }
}

function checkDiagram(where: string, d: DealDiagram | undefined) {
  if (!d) return;
  const all = new Set<string>();
  const counts: number[] = [];
  for (const seat of ['N', 'E', 'S', 'W'] as const) {
    const h = checkHand(`${where} diagram ${seat}`, d[seat], false);
    if (d[seat] !== undefined) counts.push(h.length);
    for (const c of h) {
      if (all.has(cardId(c))) errors.push(`${where}: card ${cardId(c)} appears in two diagram hands`);
      all.add(cardId(c));
    }
  }
  if (counts.length > 0 && new Set(counts).size > 1) warn.push(`${where}: diagram hands have different sizes (${counts.join(',')})`);
}

function checkAuction(where: string, a: AuctionDisplay | undefined) {
  if (!a) return;
  if (!['N', 'E', 'S', 'W'].includes(a.dealer)) errors.push(`${where}: bad dealer ${a.dealer}`);
  a.calls.forEach((c, i) => {
    if (c === '?' && i === a.calls.length - 1) return;
    try {
      parseCall(c);
    } catch (e) {
      errors.push(`${where}: auction ${(e as Error).message}`);
    }
  });
}

function checkCallText(where: string, c: string) {
  try {
    parseCall(c);
  } catch (e) {
    errors.push(`${where}: ${(e as Error).message}`);
  }
}

function checkStep(where: string, s: Step) {
  const any = s as unknown as Record<string, unknown>;
  for (const key of ['body', 'prompt', 'statement', 'explain']) {
    if (key in any && (typeof any[key] !== 'string' || !(any[key] as string).trim())) errors.push(`${where}: empty ${key}`);
  }
  switch (s.kind) {
    case 'teach':
      checkHand(where, s.hand, false);
      checkDiagram(where, s.diagram);
      checkAuction(where, s.auction);
      break;
    case 'mcq':
      checkHand(where, s.hand, false);
      checkDiagram(where, s.diagram);
      checkAuction(where, s.auction);
      if (s.choices.length < 2) errors.push(`${where}: mcq needs 2+ choices`);
      if (!Number.isInteger(s.answer) || s.answer < 0 || s.answer >= s.choices.length) errors.push(`${where}: mcq answer index ${s.answer} out of range`);
      if (new Set(s.choices).size !== s.choices.length) errors.push(`${where}: duplicate mcq choices`);
      break;
    case 'truefalse':
      checkHand(where, s.hand, false);
      checkDiagram(where, s.diagram);
      checkAuction(where, s.auction);
      if (typeof s.answer !== 'boolean') errors.push(`${where}: truefalse answer must be boolean`);
      break;
    case 'number':
      checkHand(where, s.hand, false);
      checkDiagram(where, s.diagram);
      checkAuction(where, s.auction);
      if (typeof s.answer !== 'number') errors.push(`${where}: number answer must be a number`);
      break;
    case 'bid':
      checkHand(where, s.hand, true);
      checkAuction(where, s.auction);
      checkCallText(where, s.answer);
      s.accept?.forEach((c) => checkCallText(where, c));
      break;
    case 'pickcard': {
      const h = checkHand(where, s.hand, false);
      checkDiagram(where, s.diagram);
      checkAuction(where, s.auction);
      for (const c of [s.answer, ...(s.accept ?? [])]) {
        try {
          const card = parseCard(c);
          if (!h.some((x) => sameCard(x, card))) errors.push(`${where}: pickcard answer ${c} is not in hand "${s.hand}"`);
        } catch (e) {
          errors.push(`${where}: ${(e as Error).message}`);
        }
      }
      break;
    }
    case 'table': {
      const all = new Set<string>();
      for (const seat of ['N', 'E', 'S', 'W'] as const) {
        const h = checkHand(`${where} table ${seat}`, s.hands?.[seat], false);
        for (const c of h) {
          if (all.has(cardId(c))) errors.push(`${where}: card ${cardId(c)} in two table hands`);
          all.add(cardId(c));
        }
      }
      for (const t of s.trick ?? []) {
        try {
          const c = parseCard(t.card);
          if (all.has(cardId(c))) errors.push(`${where}: trick card ${t.card} also in a hand`);
        } catch (e) {
          errors.push(`${where}: ${(e as Error).message}`);
        }
      }
      if (s.expect?.type === 'bid') s.expect.calls.forEach((c) => checkCallText(where, c));
      if (s.expect?.type === 'card')
        for (const c of s.expect.cards) {
          try {
            const card = parseCard(c);
            // the lesson table only takes taps on South's cards, so a card asked for anywhere else could never be played
            const owner = !!s.hands?.S && parseHand(s.hands.S).some((x) => sameCard(x, card));
            if (!owner) errors.push(`${where}: expected card ${c} is not in South's hand (the only hand you can tap)`);
          } catch (e) {
            errors.push(`${where}: ${(e as Error).message}`);
          }
        }
      Object.values(s.bids ?? {}).forEach((c) => checkCallText(where, c!));
      break;
    }
    case 'drill':
      if (!(DRILL_IDS as readonly string[]).includes(s.drill)) errors.push(`${where}: unknown drill "${s.drill}"`);
      if (!(s.count >= 1 && s.count <= 10)) errors.push(`${where}: drill count should be 1-10`);
      if (s.focus !== undefined && !DRILL_FOCUS[s.drill]?.includes(s.focus)) errors.push(`${where}: unknown focus "${s.focus}" for drill "${s.drill}"`);
      break;
    default:
      errors.push(`${where}: unknown step kind ${(s as { kind: string }).kind}`);
  }
}

const words = (x?: string) => (x ? x.split(/\s+/).filter(Boolean).length : 0);

/** The skill lesson format (see Lesson in src/content/types.ts): learn a little, then do a lot. */
function checkSkillLesson(l: Lesson) {
  if (!l.skill) return;
  const where = l.id;
  if (!l.skill.trim()) errors.push(`${where}: empty skill`);
  if (words(l.skill) > 8) errors.push(`${where}: skill "${l.skill}" is long; name it in 8 words or fewer`);
  const learn = l.steps.findIndex((s) => s.kind !== 'teach');
  const learnCount = learn === -1 ? l.steps.length : learn;
  if (learnCount > 2) errors.push(`${where}: ${learnCount} Learn steps; a skill lesson has at most 2`);
  l.steps.slice(0, learnCount).forEach((s, i) => {
    // a Learn card is one rule in large type (the title) and one short line or list under it
    if (s.kind !== 'teach') return;
    if (!s.title) errors.push(`${where} step ${i + 1}: Learn card needs the rule as its title`);
    if (words(s.title) > 12) errors.push(`${where} step ${i + 1}: Learn rule has ${words(s.title)} words; keep it to 12`);
    if (words(s.body) > 35) errors.push(`${where} step ${i + 1}: Learn line has ${words(s.body)} words; keep it to 35`);
    if (s.tip) errors.push(`${where} step ${i + 1}: Learn cards have no tip; the title is the rule`);
  });
  const rest = l.steps.slice(learnCount);
  if (rest.some((s) => s.kind === 'teach')) errors.push(`${where}: a teach step after the Do part starts; Learn steps go first`);
  const reps = rest.reduce((n, s) => n + (s.kind === 'drill' ? s.count : s.kind === 'table' && !s.expect ? 0 : 1), 0);
  if (reps < 6) errors.push(`${where}: ${reps} Do reps; a skill lesson needs at least 6`);
  // doing beats recalling: most reps are a hand you act on, not a multiple-choice or true/false about words
  const recall = rest.filter((s) => (s.kind === 'mcq' || s.kind === 'truefalse') && !('hand' in s && s.hand) && !('diagram' in s && s.diagram)).length;
  if (recall * 3 > reps) errors.push(`${where}: ${recall} of ${reps} Do reps are questions with no hand; most should be hands to act on`);
}

let lessonCount = 0;
let skillCount = 0;
let stepCount = 0;
let coreCount = 0;
for (const u of units) {
  if (ids.has(u.id)) errors.push(`duplicate unit id ${u.id}`);
  ids.add(u.id);
  if (u.lessons.length === 0) errors.push(`${u.id}: no lessons`);
  for (const l of u.lessons) {
    lessonCount++;
    if (l.core) coreCount++;
    if (ids.has(l.id)) errors.push(`duplicate lesson id ${l.id}`);
    ids.add(l.id);
    if (!l.skill && l.steps.length < 4) warn.push(`${l.id}: only ${l.steps.length} steps`);
    if (!l.steps.some((s) => s.kind !== 'teach' && s.kind !== 'table')) warn.push(`${l.id}: has no questions`);
    if (l.skill) skillCount++;
    checkSkillLesson(l);
    l.steps.forEach((s, i) => {
      stepCount++;
      checkStep(`${l.id} step ${i + 1}`, s);
    });
  }
}
for (const g of glossary) {
  if (g.lessonId && !ids.has(g.lessonId)) warn.push(`glossary "${g.term}" points at missing lesson ${g.lessonId}`);
}

for (const w of warn) console.log('warn:', w);
for (const e of errors) console.log('ERROR:', e);
console.log(`${units.length} units, ${lessonCount} lessons (${coreCount} quick-start), ${stepCount} steps, ${glossary.length} glossary terms`);
console.log(`${skillCount} of ${lessonCount} lessons in the skill format (learn a little, do a lot)`);
if (errors.length) {
  console.log(`${errors.length} error(s)`);
  process.exit(1);
}
console.log('Content OK');
