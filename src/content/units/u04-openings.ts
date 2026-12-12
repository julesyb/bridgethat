import type { Unit } from '../types';

/**
 * Module 4 in the skill format: each lesson is one decision you make at the table, a rule card or two,
 * then fresh hands to bid until you can do it. Answers on fresh hands come from the bidding engine.
 */
export const unit: Unit = {
  id: 'u04',
  number: 4,
  title: "Opening the Bidding",
  subtitle: "When to open, and which bid tells partner the most",
  color: '#d35400',
  lessons: [
    // ------------------------------------------------------------------
    {
      id: 'u04-when',
      title: "Open or Pass",
      summary: "12 points opens. With 10 or 11, the Rule of 20 decides.",
      skill: "Decide to open or pass",
      core: true,
      steps: [
        {
          kind: 'teach',
          title: "12 points opens",
          body: "Count your high-card points. With **12 or more**, open the bidding. With **9 or fewer**, pass.\n\nThis hand has 12. Open.",
          hand: "KQ74.A93.QJ5.864",
          tip: "12+ HCP: open.",
        },
        {
          kind: 'teach',
          title: "10 or 11: the Rule of 20",
          body: "With **10 or 11**, add your points to the number of cards in your **two longest suits**. 20 or more: open. Under 20: pass.\n\nHere: 11 + 5 + 5 = 21. Open.",
          hand: "AJ853.KQT74.6.J3",
          tip: "HCP + two longest suits ≥ 20: open.",
        },
        { kind: 'drill', drill: 'opening', focus: 'openOrPass', count: 8 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-majors',
      title: "Open a Major",
      summary: "Five hearts or spades: open that major at the one level.",
      skill: "Open 1♥ or 1♠ with five",
      core: true,
      steps: [
        {
          kind: 'teach',
          title: "Five cards in a major",
          body: "With 12 or more points and **five or more** hearts or spades, open that major at the one level.\n\nFive spades here. Open 1♠.",
          hand: "KQ974.A62.K83.75",
          tip: "Five-card major: open it.",
        },
        {
          kind: 'teach',
          title: "Two five-card suits",
          body: "With two five-card suits, open the **higher-ranking** one. Spades rank highest, then hearts, diamonds, clubs.\n\nFive spades and five diamonds. Open 1♠.",
          hand: "AQ863.5.KJ742.A4",
          tip: "5-5: open the higher suit.",
        },
        { kind: 'drill', drill: 'opening', focus: 'major', count: 8 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-minors',
      title: "Open a Minor",
      summary: "No five-card major: open your longer minor.",
      skill: "Pick the right minor to open",
      core: true,
      steps: [
        {
          kind: 'teach',
          title: "No five-card major",
          body: "No five-card major? Open your **longer minor**, 1♣ or 1♦.\n\nFour diamonds and two clubs. Open 1♦.",
          hand: "AK74.Q93.KJ62.85",
          tip: "No five-card major: longer minor.",
        },
        {
          kind: 'teach',
          title: "Minors the same length",
          body: "With **4-4** in the minors, open 1♦. With **3-3**, open 1♣.\n\nThree diamonds and three clubs. Open 1♣.",
          hand: "AQ74.K93.Q62.K85",
          tip: "4-4: 1♦. 3-3: 1♣.",
        },
        { kind: 'drill', drill: 'opening', focus: 'minor', count: 8 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-1nt',
      title: "Open 1NT",
      summary: "15-17 and balanced: open 1NT.",
      skill: "Spot a 1NT opening",
      core: true,
      steps: [
        {
          kind: 'teach',
          title: "15-17 and balanced",
          body: "With **15-17** points and a **balanced** hand, open 1NT.\n\n15 points, balanced. Open 1NT.",
          hand: "KQ5.AJ84.K72.Q93",
          tip: "15-17 balanced: 1NT.",
        },
        {
          kind: 'teach',
          title: "Balanced shapes",
          body: "Balanced means **4-3-3-3**, **4-4-3-2** or **5-3-3-2**: no void, no singleton, at most one doubleton. Any other shape, or points outside 15-17, opens a suit.",
          tip: "Singleton or void: not 1NT.",
        },
        { kind: 'drill', drill: 'opening', focus: 'oneNT', count: 8 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-big',
      title: "Open 2NT or 2♣",
      summary: "20-21 balanced opens 2NT. 22 or more opens 2♣.",
      skill: "Open a big hand",
      core: true,
      steps: [
        {
          kind: 'teach',
          title: "20-21 balanced: 2NT",
          body: "With **20-21** points and a balanced hand, open 2NT.\n\n20 points, balanced. Open 2NT.",
          hand: "AK5.KQ4.AJ32.K54",
          tip: "20-21 balanced: 2NT.",
        },
        {
          kind: 'teach',
          title: "22 or more: 2♣",
          body: "With **22 or more**, open 2♣, whatever your shape. It says nothing about clubs. It tells partner to keep bidding.\n\n25 points. Open 2♣.",
          hand: "AKQ4.AK5.AQ72.K3",
          tip: "22+: 2♣.",
        },
        { kind: 'drill', drill: 'opening', focus: 'big', count: 6 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-weak-twos',
      title: "Weak Two Bids",
      summary: "5-10 points and a good six-card suit: open at the two level.",
      skill: "Open a weak two",
      core: true,
      steps: [
        {
          kind: 'teach',
          title: "A good six-card suit",
          body: "With **5-10** points and a good **six-card** suit in spades, hearts or diamonds, open at the two level. Good means two of the top three honours.\n\nOpen 2♠.",
          hand: "KQJ974.83.962.75",
          tip: "5-10, good six-card suit: open two.",
        },
        {
          kind: 'teach',
          title: "12 or more: open one",
          body: "A weak two is for **5-10** points only. With 12 or more and a six-card suit, open it at the one level.\n\n13 points. Open 1♠.",
          hand: "AKJ974.Q3.K62.75",
          tip: "12+: one level.",
        },
        { kind: 'drill', drill: 'opening', focus: 'weakTwo', count: 8 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-preempts',
      title: "Preempts",
      summary: "5-10 points and a good seven-card suit: open at the three level.",
      skill: "Open three with seven cards",
      core: true,
      steps: [
        {
          kind: 'teach',
          title: "Seven cards: open three",
          body: "With **5-10** points and a good **seven-card** suit, open at the three level. It takes bidding room away from the opponents.\n\nOpen 3♠.",
          hand: "KQJ9742.8.962.75",
          tip: "Seven cards, 5-10: open three.",
        },
        {
          kind: 'teach',
          title: "Six cards: open two",
          body: "Count the suit before you bid. **Six** cards make a weak two, **seven** make a three-level opening.\n\nSix spades. Open 2♠.",
          hand: "KQJ974.83.962.75",
          tip: "Six: two. Seven: three.",
        },
        { kind: 'drill', drill: 'opening', focus: 'preempt', count: 8 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-third-fourth-seat',
      title: "Fourth Seat",
      summary: "After three passes, the Rule of 15 decides.",
      skill: "Open or pass in fourth seat",
      core: false,
      steps: [
        {
          kind: 'teach',
          title: "The Rule of 15",
          body: "After three passes you can pass the deal out. With a borderline hand, add your points to your **spades**. 15 or more: open. Under 15: pass.\n\nHere: 10 + 5 = 15. Open 1♠.",
          hand: "KQ974.A62.J83.75",
          auction: { dealer: 'W', calls: ['P', 'P', 'P', '?'] },
          tip: "HCP + spades ≥ 15: open.",
        },
        { kind: 'drill', drill: 'opening', focus: 'fourthSeat', count: 8 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-review',
      title: "Open Any Hand",
      summary: "Every opening, mixed, on fresh hands.",
      skill: "Open any hand",
      core: false,
      steps: [
        {
          kind: 'teach',
          title: "Check in this order",
          body: "- 22+: 2♣\n- 20-21 balanced: 2NT\n- 15-17 balanced: 1NT\n- 12+: one of a suit\n- 5-10 with a good long suit: two or three level\n- Otherwise: pass",
        },
        { kind: 'drill', drill: 'opening', count: 10 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u04-first-answer',
      title: "Partner Opens: Your First Answer",
      summary: "Count your points, then answer partner's 1♥ or 1♠.",
      skill: "Answer partner's 1♥ or 1♠",
      core: true,
      steps: [
        {
          kind: 'teach',
          title: "Count, then answer",
          body: "Partner opened 1♥ or 1♠. Count your points:\n- 0-5: pass\n- 6-10 and 3+ cards in partner's suit: raise one level\n- 11-12 and 4+ cards: jump one level\n- No fit over 1♥: 1♠ with four spades, else 1NT\n- 13+: a new suit",
        },
        {
          kind: 'bid',
          prompt: "Partner opens 1♥. Your call?",
          hand: "J84.Q73.8642.953",
          auction: { dealer: 'N', calls: ['1H', 'P', '?'] },
          answer: 'P',
          explain: "3 HCP. With 0-5, pass.",
        },
        {
          kind: 'bid',
          prompt: "Partner opens 1♥. Your call?",
          hand: "K84.QJ3.J642.953",
          auction: { dealer: 'N', calls: ['1H', 'P', '?'] },
          answer: '2H',
          explain: "7 HCP and three hearts. With 6-10 and a fit, raise one level: 2♥.",
        },
        {
          kind: 'bid',
          prompt: "Partner opens 1♠. Your call?",
          hand: "Q72.K84.J863.Q95",
          auction: { dealer: 'N', calls: ['1S', 'P', '?'] },
          answer: '2S',
          explain: "8 HCP and three spades. With 6-10 and a fit, raise one level: 2♠.",
        },
        {
          kind: 'bid',
          prompt: "Partner opens 1♥. Your call?",
          hand: "A84.KJ73.QJ42.95",
          auction: { dealer: 'N', calls: ['1H', 'P', '?'] },
          answer: '3H',
          explain: "11 HCP and four hearts. With 11-12 and four-card support, jump one level: 3♥.",
        },
        {
          kind: 'bid',
          prompt: "Partner opens 1♠. Your call?",
          hand: "KJ74.A32.Q86.J54",
          auction: { dealer: 'N', calls: ['1S', 'P', '?'] },
          answer: '3S',
          explain: "11 HCP and four spades. With 11-12 and four-card support, jump one level: 3♠.",
        },
        {
          kind: 'bid',
          prompt: "Partner opens 1♥. Your call?",
          hand: "K84.73.QJ62.Q953",
          auction: { dealer: 'N', calls: ['1H', 'P', '?'] },
          answer: '1NT',
          explain: "8 HCP, two hearts and no four-card spade suit. With 6-10 and no fit: 1NT.",
        },
        {
          kind: 'bid',
          prompt: "Partner opens 1♥. Your call?",
          hand: "AQ84.K7.KJ62.953",
          auction: { dealer: 'N', calls: ['1H', 'P', '?'] },
          answer: '1S',
          explain: "13 HCP and four spades. With 13+, bid a new suit: 1♠. Partner must bid again.",
        },
        {
          kind: 'bid',
          prompt: "Partner opens 1♠. Your call?",
          hand: "J73.Q84.8642.953",
          auction: { dealer: 'N', calls: ['1S', 'P', '?'] },
          answer: 'P',
          explain: "4 HCP. With 0-5, pass.",
        },
      ],
    },
  ],
};
