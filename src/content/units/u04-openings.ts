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
          title: "**12+** points: open. **9 or fewer**: pass.",
          body: "12 points. Open.",
          hand: "KQ74.A93.QJ5.864",
        },
        {
          kind: 'teach',
          title: "**10-11**: add your two longest suits. **20+** opens.",
          body: "11 + 5 + 5 = 21. Open.",
          hand: "AJ853.KQT74.6.J3",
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
          title: "Five hearts or spades: open **1♥** or **1♠**.",
          body: "Five spades. Open 1♠.",
          hand: "KQ974.A62.K83.75",
        },
        {
          kind: 'teach',
          title: "Two five-card suits: open the **higher** one.",
          body: "Spades and diamonds. Open 1♠.",
          hand: "AQ863.5.KJ742.A4",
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
          title: "No five-card major: open the **longer minor**.",
          body: "Four diamonds, two clubs. Open 1♦.",
          hand: "AK74.Q93.KJ62.85",
        },
        {
          kind: 'teach',
          title: "Minors equal: **4-4** opens 1♦, **3-3** opens 1♣.",
          body: "Three of each. Open 1♣.",
          hand: "AQ74.K93.Q62.K85",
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
          title: "**15-17** and balanced: open **1NT**.",
          body: "15 points, balanced. Open 1NT.",
          hand: "KQ5.AJ84.K72.Q93",
        },
        {
          kind: 'teach',
          title: "Balanced: **4-3-3-3**, **4-4-3-2** or **5-3-3-2**.",
          body: "A singleton or a void is not balanced.",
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
          title: "**20-21** and balanced: open **2NT**.",
          body: "20 points, balanced. Open 2NT.",
          hand: "AK5.KQ4.AJ32.K54",
        },
        {
          kind: 'teach',
          title: "**22+**: open **2♣**, any shape.",
          body: "25 points. Open 2♣. It says nothing about clubs.",
          hand: "AKQ4.AK5.AQ72.K3",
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
          title: "**5-10** and a good six-card ♠, ♥ or ♦: open **two**.",
          body: "Good: two of the top three honours. Open 2♠.",
          hand: "KQJ974.83.962.75",
        },
        {
          kind: 'teach',
          title: "**12+** with six cards: open at the **one** level.",
          body: "13 points. Open 1♠.",
          hand: "AKJ974.Q3.K62.75",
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
          title: "**5-10** and a good seven-card suit: open **three**.",
          body: "Seven spades. Open 3♠.",
          hand: "KQJ9742.8.962.75",
        },
        {
          kind: 'teach',
          title: "Six cards: **two**. Seven cards: **three**.",
          body: "Six spades. Open 2♠.",
          hand: "KQJ974.83.962.75",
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
          title: "After three passes: points + spades. **15+** opens.",
          body: "10 + 5 = 15. Open 1♠.",
          hand: "KQ974.A62.J83.75",
          auction: { dealer: 'W', calls: ['P', 'P', 'P', '?'] },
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
          title: "Check from the top.",
          body: "- 22+: 2♣\n- 20-21 balanced: 2NT\n- 15-17 balanced: 1NT\n- 12+: one of a suit\n- 5-10, good long suit: two or three\n- Otherwise: pass",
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
          title: "Partner opens 1♥ or 1♠. Count your points.",
          body: "- 0-5: pass\n- 6-10, 3+ cards: raise to two\n- 11-12, 4+ cards: raise to three\n- No fit over 1♥: 1♠ with four, else 1NT\n- 13+: a new suit",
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
