/**
 * Content schema for the Julesy B Bridge curriculum.
 *
 * NOTATION
 * - A hand is written spades.hearts.diamonds.clubs, e.g. "AKQ32.K4.JT2.83".
 *   Ranks: A K Q J T 9 8 7 6 5 4 3 2 (T = ten). A void is "-" (e.g. "AKQ32.-.JT92.832").
 *   Full hands have exactly 13 cards. Diagrams may show partial hands (endings).
 * - A card is suit letter + rank: "SA" (ace of spades), "HT" (ten of hearts), "C2".
 * - A call is "P" (pass), "X" (double), "XX" (redouble) or level+strain: "1C" "1D" "1H" "1S" "1NT" ... "7NT".
 * - Seats: "N" | "E" | "S" | "W". The learner is always South unless a step says otherwise.
 *
 * TEXT
 * - Body/prompt/explain strings support **bold**, line breaks ("\n"), and bullet lines that start with "- ".
 * - Use the symbols ♠ ♥ ♦ ♣ directly; the app colors ♥ ♦ red automatically.
 */

export type Seat = 'N' | 'E' | 'S' | 'W';

export interface AuctionDisplay {
  /** Who called first. */
  dealer: Seat;
  /** Calls in order starting with the dealer. Use "?" as the final entry to mark the learner's turn. */
  calls: string[];
}

export interface DealDiagram {
  N?: string;
  E?: string;
  S?: string;
  W?: string;
  caption?: string;
  /** e.g. "4♠ by South" */
  contract?: string;
  /** e.g. "West leads ♥K" */
  lead?: string;
}

/** A short explanation screen. Keep to ONE idea, 1-4 short sentences. */
export interface TeachStep {
  kind: 'teach';
  title?: string;
  body: string;
  hand?: string;
  diagram?: DealDiagram;
  auction?: AuctionDisplay;
  /** Optional memory hook shown in a highlighted box. */
  tip?: string;
}

export interface McqStep {
  kind: 'mcq';
  prompt: string;
  hand?: string;
  diagram?: DealDiagram;
  auction?: AuctionDisplay;
  choices: string[];
  /** Index into choices (0-based). */
  answer: number;
  explain: string;
}

export interface TrueFalseStep {
  kind: 'truefalse';
  statement: string;
  hand?: string;
  diagram?: DealDiagram;
  auction?: AuctionDisplay;
  answer: boolean;
  explain: string;
}

export interface NumberStep {
  kind: 'number';
  prompt: string;
  hand?: string;
  diagram?: DealDiagram;
  auction?: AuctionDisplay;
  answer: number;
  explain: string;
}

/** Learner picks a call from the bidding box. */
export interface BidStep {
  kind: 'bid';
  prompt: string;
  /** Full 13-card hand for the learner. */
  hand: string;
  auction?: AuctionDisplay;
  answer: string;
  /** Other calls that are also accepted as correct. */
  accept?: string[];
  explain: string;
}

/** Learner taps a card from a hand. */
export interface PickCardStep {
  kind: 'pickcard';
  prompt: string;
  /** The hand the learner picks from (may be partial). */
  hand: string;
  diagram?: DealDiagram;
  /** Cards already played to this trick, in play order. The card the learner picks joins it. */
  trick?: { seat: Seat; card: string }[];
  auction?: AuctionDisplay;
  answer: string;
  accept?: string[];
  explain: string;
}

/**
 * Engine-generated practice. The app deals fresh random examples every time.
 * Valid drill ids are listed in DRILL_IDS.
 */
export interface DrillStep {
  kind: 'drill';
  drill: DrillId;
  count: number;
  /** Narrow the drill to one kind of hand (see DRILL_FOCUS). Fresh hands, same SRS key as the drill. */
  focus?: string;
}

export const DRILL_IDS = [
  'hcp', //            count high-card points in a random hand
  'balanced', //       is this hand balanced? yes/no
  'tricksNeeded', //   how many tricks does contract X need?
  'opening', //        choose the opening bid (SAYC) for a random hand
  'respond1NT', //     partner opened 1NT, choose a response (Stayman / transfers / NT raises)
  'respondMajor', //   partner opened 1♥ or 1♠, choose a response
  'overcall', //       RHO opened one of a suit: pass, overcall, 1NT or takeout double?
  'winners', //        count sure winners for a notrump contract (North + South shown)
  'leadcard', //       which card do you lead from this suit holding?
  'score', //          duplicate score for a contract and result
  'trumpsOut', //      rounds of trumps played: how many do East-West still hold?
  'suitLeft', //       a defender shows out: how many did the other start with?
  'shape', //          three suits shown: how many cards in the fourth?
  'pointsLeft', //     an opening's range less the honours seen, or 40 less what you can see
] as const;
export type DrillId = (typeof DRILL_IDS)[number];

/**
 * Narrower deals for a drill, so a skill lesson practises exactly its own skill.
 * opening: openOrPass (Open or Pass, 8-14 HCP), major (1♥/1♠), minor (1♣/1♦), oneNT (1NT or not), big (2NT, 2♣),
 * weakTwo (2♦/2♥/2♠ or pass), preempt (three-level or less), fourthSeat (Rule of 15 after three passes).
 */
export const DRILL_FOCUS: Partial<Record<DrillId, readonly string[]>> = {
  opening: ['openOrPass', 'major', 'minor', 'oneNT', 'big', 'weakTwo', 'preempt', 'fourthSeat'],
};

/**
 * A scripted moment at the card table. The coach says something; optionally the learner must DO something
 * (tap a seat, play a card, make a call) before moving on. Wrong taps get the hint, never a penalty.
 */
export interface TableStep {
  kind: 'table';
  /** What the coach says. */
  coach: string;
  /** Face-up hands. South is always the learner. */
  hands?: Partial<Record<Seat, string>>;
  /** Face-down hands: number of cards to show as backs. */
  hidden?: Partial<Record<Seat, number>>;
  /** Cards already on the table this trick, in play order. */
  trick?: { seat: Seat; card: string }[];
  /** Speech-bubble calls next to each seat (latest call). */
  bids?: Partial<Record<Seat, string>>;
  contract?: string;
  /** Seats to glow. */
  highlight?: Seat[];
  /**
   * What the learner must do. Omit for a simple Continue.
   * A card with `play: true` is played: once tapped it leaves the hand and joins the trick (the card the learner chose).
   */
  expect?: { type: 'seat'; seats: Seat[] } | { type: 'card'; cards: string[]; play?: boolean } | { type: 'bid'; calls: string[] };
  /** Shown (with the right answer glowing) after a wrong try. */
  hint?: string;
  /** Shown after the right action. */
  after?: string;
}

export type Step =
  | TeachStep
  | TableStep
  | McqStep
  | TrueFalseStep
  | NumberStep
  | BidStep
  | PickCardStep
  | DrillStep;

/**
 * SKILL LESSONS (the format every lesson is moving to)
 * A lesson with `skill` teaches ONE thing you can do afterwards, and is mostly doing:
 * - Learn: at most 2 teach steps, first. The title is the rule in large type (12 words or fewer), the body one short
 *   line or list (35 words or fewer), plus the example hand. No tip.
 * - Do: everything after, no more teach steps. At least 6 reps (a drill counts `count` times), mostly hands
 *   you act on (bid, pick a card, count) rather than multiple choice. Fresh drill hands where the engine can deal them.
 * - The skill is earned at 80% of the Do reps right; under that, the lesson stays open with fresh hands.
 * scripts/validate-content.ts enforces this.
 */
export interface Lesson {
  /** Globally unique, kebab-case, prefixed with unit number, e.g. "u02-hcp". */
  id: string;
  title: string;
  /** What you can do after this lesson, as a short plain phrase: "Open or pass any hand". Marks a skill lesson. */
  skill?: string;
  /** One line shown on the path. */
  summary: string;
  /** true = part of the Quick Start path. Deep Dive includes every lesson. */
  core: boolean;
  steps: Step[];
}

export interface Unit {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  /** Hex color for the unit banner. */
  color: string;
  lessons: Lesson[];
}

export interface GlossaryEntry {
  term: string;
  definition: string;
  /** Lesson id where this is taught, if any. */
  lessonId?: string;
}
