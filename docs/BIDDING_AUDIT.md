# Bidding, Strategy and Hints Audit

Audit of the bidding engine, the robots' card play, and every hint the app shows. Written 2026-12-16 against branch `claude/cool-cannon-uzxqep`. All 128 engine tests pass. Every finding marked **confirmed** was reproduced by running the engine on a real hand, not just by reading the code.

---

## 1. How it fits together

| Piece | File | What it does |
|---|---|---|
| Rule tables | `src/engine/bidding.ts` | Opening bids, responses to 1NT and 1 of a major, direct-seat overcalls/doubles, Acol versions, contract picker for "skip the bidding" deals |
| Robot bidder | `src/engine/auction.ts` | Legal calls, conventions, competitive bidding, and `place()`, the general "where should we play" engine |
| Reading calls | `auction.ts` `shownBy()` / `meaningOf()` | What each call promises (point range, suit lengths). Robots use this to read partner; the app shows it when you tap a call |
| Bidding hint | `src/engine/review.ts` `hintFor()` | The hint bulb in the auction and the after-hand bidding review |
| Play hints | `src/engine/coach.ts` | Plan before trick one, per-card tips, live count, double-dummy debrief |
| Robot card play | `src/engine/play.ts`, `robots.ts`, `leads.ts` | Leads, signals, declarer play, defence, difficulty levels |
| Drills | `drills.ts`, `openingDrills.ts` | Use the rule tables directly and skip any hand flagged `ambiguous` |

The single most important fact: **the bidding hint is the robot's call.** `hintFor()` calls `robotCall()` for your hand and seat. It only attaches a teaching sentence when one of the rule tables (opening, response to 1NT, response to a major, direct overcall, Jacoby answers, Acol notrump rebids) agrees with the robot. Otherwise it builds a generic line from `meaningOf()` plus your point count and longest suit. So the hint can never disagree with what the computer would bid, and any bidding bug below is also a hint bug.

---

## 2. The bidding logic, in plain terms

### 2.1 Hand evaluation (`cards.ts`)
- **HCP**: A=4, K=3, Q=2, J=1.
- **Balanced**: 4-3-3-3, 4-4-3-2, 5-3-3-2 only.
- **Rule of 20**: HCP + two longest suits >= 20 lets a 10-11 count open.
- **Good suit** (for weak twos, preempts, overcalls): 2 of the top 3 honours or 3 of the top 5.
- **Stopper**: A, Kx, Qxx or Jxxx.
- **Support points** (raising partner): HCP plus shortness, 5/3/1 for void/singleton/doubleton with four trumps, 3/2/1 with three. A singleton K, Q or J is not counted twice.

### 2.2 Openings, Standard American (`bidding.ts:31`)
| Hand | Call |
|---|---|
| 22+ HCP | 2C (strong, artificial) |
| 20-21 balanced | 2NT |
| 19+ with a 7-card suit | one of the suit (2C accepted) |
| 15-17 balanced | 1NT (a 5-card major is also accepted) |
| 12+, or 10-11 passing the Rule of 20 | one of a suit |
| 5-10 with a good 6-card major or diamonds, no side 4-card major | weak two |
| 5-10 with 8+ cards | 4-level preempt |
| 5-10 with a good 7-card suit | 3-level preempt |
| otherwise | pass |

Suit choice at the one level: five-card major first, longest suit, higher-ranking of equal 5+ suits. No five-card suit: 1D with 4-4 minors or longer diamonds, 1C with longer clubs or 3-3.

### 2.3 Responses
- **To 1NT** (`bidding.ts:106`): Jacoby transfers with any 5-card major at any strength; Stayman with a 4-card major and 8+; 2S puppet to 3C with a weak 6-card minor; otherwise pass 0-7, 2NT 8-9, 3NT 10-15, 4NT quantitative 16+.
- **To 1H/1S** (`bidding.ts:160`): with 3+ trumps, simple raise 6-9 support points, limit raise 11-12, Jacoby 2NT with 13+ HCP and four trumps. Without a fit: 1S over 1H with four spades, 1NT 6-9, two-over-one 11-16, a forcing new suit at 17+.
- **To 1C/1D** (`auction.ts:457`): majors up the line, 1D over 1C with four, minor raises with five and an unbalanced hand, otherwise 1NT/2NT/3NT by strength.
- **To 2C**: always 2D waiting.
- **To weak twos, preempts and anything else**: no rule table; it goes to `place()` (2.6).

### 2.4 Conventions the robots play
Stayman, Jacoby transfers, 2S minor puppet, the same over 2NT and 2C-2D-2NT, Jacoby 2NT with shortness answers (3-new-suit = shortness, 3M = 18+, 3NT = 15-17, 4M = minimum), simple Blackwood (5C = 0 or 4), Michaels cuebid, Unusual 2NT, negative doubles through 2S, takeout doubles, penalty doubles.

### 2.5 Competitive bidding (`auction.ts:489`, `bidding.ts:203`)
- Over their one-suit: 1NT with 15-18 balanced and a stopper; takeout double with 12+, **at most one card** in their suit and 3+ in every other suit; a one-level overcall with 8-16 and a *good* 5-card suit; two-level needs 11+; two-suiters use Michaels/Unusual 2NT; 17+ with nothing else doubles.
- Over 1NT: natural two-level bids with a good 6-card suit or 5-5.
- Over weak twos and preempts: double with 13/14/16+ and shortness; notrump with a stopper; a suit with a good 5+ card holding.
- Pass-out seat: adds 3 points ("borrow a king") before applying the same rules.
- After they open and respond: a good suit or a takeout double, never above the two level.

### 2.6 `place()`: the general engine (`auction.ts:887`)
When no specific rule fits, the robot works out the contract like this:
1. Read partner's minimum from `shownBy()`.
2. `total = my HCP + partner's minimum + 1` (the +1 assumes partner is a bit above minimum).
3. Pick a strain: an 8-card major fit; else an 8-card minor fit unless 25+, their suits stopped and a notrump shape; else a 6-card suit of mine; else notrump if their suits are stopped; else a 5-card suit; else go back to partner's suit, or double them.
4. Add dummy's shortness (support points) if I am the short-trump hand, and up to 2 for a 9th/10th trump below game.
5. Target: 33+ slam (Blackwood first with a suit fit), 25+ game (29 for a minor), 23+ invite, else partscore.
6. Bid toward the target, jumping to invite when a fit is agreed. Stop once game is reached unless there are slam values.

Separate safety nets: `mustBid()` stops the robot passing a forcing bid, `forcedCall()` picks the cheapest sensible bid, `preference()` returns to partner's first suit, `penaltyDouble()` counts defensive tricks.

### 2.7 Acol differences
12-14 1NT, 4-card suits openable (with Acol's suit choice rules for 4-4-4-1 and 4-4 hands), 15-19 balanced opens a suit and rebids 1NT/2NT/3NT (15-17/17-18/19), 23+ for 2C, 20-22 for 2NT, Stayman/invites 3 points higher over 1NT, no Jacoby 2NT (strong raises go via a new suit).

---

## 3. The hint logic

### 3.1 Bidding hint (bulb in the auction)
`hintFor()` (`review.ts:14`): call = `robotCall()`. Reason, in order:
1. If the matching rule table returns the same call with a reason, show that reason (the clearest text).
2. Else, for a pass, explain by who bid last ("partner placed it", "they bid and you have nothing to add").
3. Else `meaningOf()` for the call ("Stayman: asks for a 4-card major", "13 or more points, 4 or more spades") plus "You hold N high-card points and five spades".

The same function powers the after-hand bidding review (`reviewAuction`), so the review grades your calls against the robot.

### 3.2 Play hints
- **Plan before trick one** (`coach.ts:87`): notrump counts sure winners (unbroken top cards, capped at the longer holding); suit contracts count losers (missing A/K/Q among the top three cards of the longer holding).
- **Per-card tip** (`coach.ts:31`, declarer only), first match wins:
  - On lead with trumps out: "draw trumps", unless dummy is short where declarer has losers ("ruff first").
  - On lead: cash a master, else "lead toward your high cards".
  - Following: "your side has it won, play low"; void: ruff if it wins, else discard a loser.
  - Second hand low, third hand "only as high as needed", fourth hand "win cheaply", and "your honour goes up now" when you led toward it.
- **Debrief** (`coach.ts:147`): from trick 3 on (11 cards or fewer), each of your cards is checked double-dummy and any card that cost a trick is named, with a card that would have kept the result.

### 3.3 Robot card play
- **Leads** (`leads.ts`): top of a sequence, broken and interior sequences, ace from AK, top of a doubleton, fourth best from an honour, top/second from small cards, never underlead an ace against a suit.
- **Opening lead choice** (`play.ts:316`): vs notrump, longest suit; vs a suit, a scored choice (AK +10, touching honours +8, low singleton +6, penalties for leading away from A, K, Q or from Qx), with a passive trump lead when everything is unattractive.
- **Defence** (`play.ts:125`): second hand low but cover an honour, third hand high, attitude signals (high spot with Q or better), return partner's suit, hold up the ace once against dummy's long suit in notrump, avoid giving a ruff-sluff.
- **Declarer robot** (Medium; Hard and Expert plan by simulation, section 9): in a suit, ruff into dummy's void first when ruffs are needed, then draw trumps, cash masters, and lead the longest suit. In notrump it counts its sure tricks against the contract: if they make it, it cashes them; if not, it sets up its longest suit first (low toward the honours, or the top of a sequence), and it holds up a lone stopper by the Rule of 7.
- **Difficulty**: Easy plays a random legal card 30% of the time; Medium is the rules above; Hard switches to sampled double-dummy (8 layouts) at 7 cards; Expert at 8 cards with 10 layouts. None of them look at hidden cards.

---

## 4. Findings

### 4.1 Bugs (confirmed, all fixed)

All six are fixed on this branch, each with a regression test in `src/engine/__tests__/auditFixes.test.ts` that fails without the fix.

**B1. Balancing over a weak two jumps to 3NT on hands that bid 2NT direct.** `auction.ts:491` adds 3 points for the pass-out seat, then `auction.ts:528` uses that inflated count to choose between 2NT (15-18) and 3NT (19+). Repro: `AQ4 KJ3 KJ82 Q73` (16 HCP). Direct over 2D bids 2NT; in the pass-out seat (2D P P) it bids 3NT. The sweep found one of these going down 5 (21 combined points). The "borrow a king" bonus should lower the threshold to act, not raise the level.

**B2. A new suit over partner's weak two is treated as non-forcing, while it is read as 10+.** `mustBid()` returns false whenever our opening was not at the one level (`auction.ts:732`). Repro: 2D P 2H P, opener with `K4 72 KQJ862 973` passes. `meaningOf` says 2H shows "10 or more points, 4 or more hearts". The sweep found 2D P 2H P P P stopping in 2H with 25 combined points and 4H cold. In Standard American a new suit by responder to a weak two is forcing for one round.

**B3. Bidding hint reasons assume you sit South.** `hintFor()` hard-codes `'S'` as you and `'N'` as partner (`review.ts:18`, `review.ts:23`, `review.ts:67`). In a friends room you can sit anywhere (`Bidding.tsx:166`). Repro: West, partner East opens 1H, hand `KQ843 72 A62 J53`. The call is right (1S) but the reason says "a good five-card-plus spades suit: overcall 1♠", because it thinks the opponents opened. North and East get the generic text instead of the proper reason.

**B4. Jacoby 2NT with only three trumps, read as four.** `bidding.ts:169` bids 2NT with three-card support and 13+ (flagged ambiguous, so drills skip it, but the robots and hints still bid it). `shownBy()` and the hint then say "4 or more spades" (`auction.ts:335`). Opener may count a 9-card fit that isn't there. Repro: 1S P, responder `K82 AQ4 KJ64 J73`.

**B5. 9 HCP after Stayman bids game, but 9 HCP without Stayman invites.** `respondTo1NT` says 8-9 invites with 2NT. After 1NT-2C-2D, `place()` adds partner's 15 plus the +1 fudge to 9 and gets 25, so it bids 3NT. Repro: `KJ842 Q853 K6 73` (9 HCP), 1NT P 2C P 2D P bid 3NT. (With 8 HCP it bid 2NT, so the line was at 9 rather than 10.) The hint will teach both answers depending on route.

**B6. "Draw trumps" tip when the hand on lead has no trumps.** `tipFor()` checks the trumps held by both declarer's hands together (`coach.ts:42`), not the hand on lead. If dummy is on lead with no trumps left, the tip still says "Drawing them now stops them ruffing", which the player can't do from there. Same for "ruff first" when dummy has no trumps to ruff with.

### 4.2 Inconsistencies (small, all fixed)

All fixed on this branch, with tests at the end of `src/engine/__tests__/auditFixes.test.ts`; see section 6.

- **Two-over-one range.** The reason text says "10+, forcing" (`coach.en.ts:65`) and `shownBy` reads it as 10+ (`auction.ts:338`), but the robot only bids it with 11+ (`bidding.ts:187`). With exactly 10 it bids 1NT.
- **Minor-suit game threshold.** `place()` uses 29 points (`auction.ts:937`); `chooseContract()` uses 28 (`bidding.ts:405`). Auctions and skipped-bidding deals reach 5m on different values.
- **Passes cap nothing.** `shownBy()` skips passes entirely (`auction.ts:236`), so a player who passed 1NT (0-7) and later competes is read as having normal values. Seen in the sweep: P P 1NT P P 2H P P 2NT P 3NT, down 2 with 23 combined.
- **2C opener's rebid suit** is read as 4+ cards rather than 5+, so responder with three-card support bids 2NT rather than raising.
- **Blackwood never bids a grand slam** (`auction.ts:824`), though `chooseContract()` does.

### 4.3 Strategy gaps (the logic is sound but conservative or missing)

All are addressed on this branch; see sections 7 and 8.

- **Takeout doubles need a singleton or void** in their suit (`bidding.ts:211`). The textbook 13-count `AQ84 KJ63 72 K94` over 1D passes. Most teaching allows a doubleton; the app's own rules doc only says "shortness".
- **Overcalls need a "good" suit.** `KJ8754` with 10 HCP passes over 1H; `AJ852` with 11 HCP passes over 1C. Both are normal overcalls for most club players.
- **No raises of weak twos with weak hands** (Law of Total Tricks) and no 2NT feature/Ogust ask: 2S P, `Q83 J742 9862 73` passes.
- **No cuebid raise of an overcall** and no Jordan 2NT after a takeout double: 1H 1S P with 11 HCP and three spades bids 2S.
- **Opening leads ignore the auction.** The play engine never sees the bidding, so robots don't lead partner's suit or avoid the suit declarer bid.
- **Declarer robot** (when East-West declare) cashes masters early in notrump and never finesses or holds up; only the Hard/Expert endgame solver plays well, and only from 7-8 cards.
- **Loser count in the plan** uses the longer holding in each suit, so a suit like dummy singleton, declarer three small counts 3 losers rather than 1 plus two ruffs. The verdict text points at ruffs, so this is a teaching simplification rather than a bug, but it often reads "too many losers" on contracts that are fine.

---

## 5. Sweep results

300 random deals, all four seats bid by the robots (Standard American), final contract checked double-dummy (200 solved inside the time budget).

| Measure | Result |
|---|---|
| Passed out | 1 of 300 |
| Contracts that make | 157 of 200 (78%) |
| Down 2 or more | 12 |
| Games bid / failed | 100 / 21 |
| Slams bid / failed | 2 / 0 |
| Partscores where a game was cold with 25+ HCP | 5 of 98 |
| Versus the HCP guideline | 185 right, 104 higher, 10 lower |

The "higher" count is mostly distribution: the guideline counts HCP only, the robots add shortness and length, so the robots often (correctly) bid games the guideline calls part-scores. Overall the auction engine is sound for uncontested bidding. Most of the real errors sit in competitive and pass-out-seat bidding (B1, B2, the strict double/overcall rules) and in the reasons shown to players who don't sit South (B3).

---

## 6. What was fixed

- **B1**: the pass-out seat's extra 3 points decide whether to act; 2NT versus 3NT now goes by the real point count (`auction.ts`, `compete`).
- **B2**: a new suit by responder over a weak two is forcing (`mustBid`), is read as 14+ with five cards (`shownBy`), and the robot no longer bids one with fewer than 14 points.
- **B3**: `hintFor` works from the seat on turn instead of assuming South.
- **B4**: with three trumps and 13+, responder bids a new suit (1S over 1H with four spades, else the longer minor, or 2H over 1S with five) instead of Jacoby 2NT.
- **B5**: after 1NT-2C-answer, responder with fewer than 10 (13 in Acol) invites with 2NT rather than bidding 3NT.
- **B6**: the draw-trumps tip needs a trump in the hand on lead, and the ruff-first tip needs dummy to have a trump.

And the inconsistencies in 4.2:

- **Two-over-one**: the robot now bids it with 10+, matching the lessons, the reason text and how the call is read.
- **Minor-suit game**: 28 in both `place()` and `chooseContract()`. (Majors and notrump already agreed at 25; `place()` adds one point to partner's minimum to estimate the total, so its figures compare directly.)
- **Passes**: a pass instead of opening shows at most 11; a pass of partner's one-level opening in a quiet auction shows at most 5 (7 over 1NT, 10 in Acol). `place()` never counts on more than partner's maximum. Fixing this also exposed that a hand which passed partner's opening and bid later was read as answering it (a competitive 2NT after passing 1NT was read as an 8+ invitation); that is fixed too.
- **2C opener's suit rebid** is read as five or more.
- **Blackwood** bids the grand slam when no ace is missing and the pair holds 37+.

Same-seed sweep after these: 156 of 201 make, 4 missed games (was 5), 101 games bid with 21 failing. A little more aggressive, as expected from two-over-one at 10 and minor games at 28; within the noise of 200 deals.

## 7. Strategy gaps addressed

Each has tests in `src/engine/__tests__/strategy.test.ts`.

- **Takeout doubles**: a doubleton in their suit is allowed with 13+ (a singleton or void still with 12+).
- **Overcalls**: judged by the Suit Quality Test, length plus honours (A K Q J T) at least the tricks bid: 7 at the one level, 8 at the two. KJ8754 and AJ852 now overcall at the one level; 98652 does not. Also used when competing after they have opened and responded.
- **Weak-two raises**: with three or more trumps and under 14, raise to the level of the combined trumps (Law of Total Tricks): three trumps to the three level, four to game. The raise is read as preemptive (up to 13), so opener passes it.
- **Cuebid raise of an overcall**: with three-card support, 10+ HCP and 11+ support points, advancer cuebids their suit. It is read as 10+ with three trumps; the overcaller signs off with a minimum and bids game with extras.
- **Opening leads**: the play state now carries the suits each player showed (`suitsShown`, from the same reading the robots use). Against notrump the robot leads partner's suit; against a suit, partner's suit scores above everything but AK. Suits declarer's side bid are marked down.
- **Loser count in the plan**: counted in the hand with more trumps, and a side suit where the other hand is shorter and holds a trump loses only as many rounds as that hand can follow. The plan text says so.
- **Declarer robot**: see section 8.
- **Not changed**: no Jordan 2NT or weak-two feature ask.

Sweep after these changes (same 300 deals): 158 of 201 contracts make (was 157 of 200), 5 missed games (unchanged), 20 failed games of 99 (was 21 of 100). The changes act mostly in competitive auctions, which this sample has few of. One pattern the sweep still shows: after 2D P 2H P 3D, responder with six hearts prefers the diamond fit over its own major.

## 8. Declarer robot

The robot declarer now knows the contract's level (`newPlay(deal, strain, declarer, { shown, level })`) and plans from what a declarer can see: its own hand and dummy.

- **Sure tricks** (`topTricks`, `sureTricks`): per suit, the cards with no unplayed higher card outside our two hands, capped by the longer holding.
- **Notrump, short of tricks**: instead of cashing every master at once, it picks its longest combined suit that isn't all winners (five cards or more) and sets it up: low toward the hand with the honours, or the top of a touching sequence to knock out the stopper. Once the sure tricks make the contract, it cashes.
- **Hold-up**: with a single stopper in the suit the defenders lead, it ducks 7 minus our combined length times, unless the contract is already safe.
- **Ruffing first**: when the short-trump hand has ruffs to take, it leads a loser into dummy's void before drawing trumps.

Measured on 2000 deals (seed 777, contract from `chooseContract`, robots in every seat):

| | Before | After |
|---|---|---|
| Contracts made | 1180 | 1195 |
| Notrump made (of 438) | 183 | 196 |
| Suit made (of 1562) | 997 | 999 |
| Average declarer tricks | 8.197 | 8.209 |

Against double dummy (120 deals, seed 2024, the 64 the solver finished): makeable contracts made went from 32 to 33 of 40.

Tried and dropped because they lost tricks in the sweep: third-hand finesses (AQ over a low lead), leading toward a singleton as well as a void for a ruff, and unblocking honours from the short hand. The finesse in particular needs a proper plan (which finesse, from which hand, with entries) to beat simply cashing; left for later.


## 9. Hard and Expert declarers plan by simulation

On Hard and Expert, the robot declarer (and dummy) now chooses every card by simulation from trick one, in `robots.ts` (`plannedCard`). Before, only the last 7 or 8 cards were solved; the rest was the standard play of section 8.

For each card:

1. Deal the cards it can't see at random, many times, consistent with the voids shown so far (`sampleHidden`, as the ending solver already did). It never looks at the real hidden hands.
2. On each layout, try every distinct card (touching cards count once, `distinctCards`), play the hand out with standard play in all four seats down to 7 cards, then solve those last tricks exactly.
3. Play the card that makes the contract on the most layouts, then the one that takes most tricks. It only leaves the natural card for a clear gain (two more layouts made, or half a trick a layout), so noise doesn't produce odd plays.

12 layouts for Hard, 16 for Expert, within 300 ms a card (at least 3 layouts if they fit, never past 800 ms). In the ending the existing double-dummy sampling takes over as before.

**Why not a full double-dummy solve from trick one?** Measured in Node: a full 52-card solve takes 0.2 to several seconds with this solver, and notrump positions often don't finish. Twelve layouts times each candidate card would be tens of seconds a card on a laptop, more on a phone. Exact solving becomes affordable from about 9 cards left (170 ms a decision in Node, 6 layouts). Rollouts with an exact ending get most of the benefit at a few milliseconds a card.

Results, robots in every seat, declarer's side as named, defenders as stated (seed 31, contract from `chooseContract`):

| Declarer | vs standard defenders (300 deals) | vs Hard defenders (200 deals) |
|---|---|---|
| Standard play (Medium) | 178 made | 103 made |
| Old Hard (solver in the last 7 cards only) | 203 | 118 |
| New Hard | 221 | 135 |
| New Expert | | 134 |

Expert and Hard are level here (within noise); Expert's edge is in its earlier ending solve.

Time a card in Node for the new declarer: median 3 ms, 95th percentile 150 ms (Hard) and 195 ms (Expert), worst 372 ms (Hard) and 870 ms (Expert, from its existing 8-card ending solver). Phones are slower; the planner works to wall-clock limits, so it uses fewer layouts there rather than taking longer.

Test hand (`plannedDeclarer.test.ts`): 5NT where dummy's AK5432 of clubs has no outside entry, so declarer must duck a club first. Standard play cashes the clubs and goes down; Hard makes it on 10 of 10 random seeds, Expert on 9 of 10.

Limits:
- The rollouts assume standard play in the early tricks, from both sides. Plays that only pay off with later skill the standard robot lacks can be missed or misjudged; solving the ending exactly removed the worst of this (an odd duck of A-K-x at trick one).
- Sampling uses the voids shown, not the bidding's point counts or suit lengths. Reading the auction into the layouts (an opener holds their points, an overcaller their suit) is the next improvement.
- Defenders are unchanged: they still use standard play until the ending.
