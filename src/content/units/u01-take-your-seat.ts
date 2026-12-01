import type { Lesson } from '../types';

/**
 * The very first lesson. Pure gameplay: the learner sits down at the table and is walked through
 * a single trick, tapping seats and cards. Nothing is assumed.
 */
export const takeYourSeat: Lesson = {
  id: 'u01-take-your-seat',
  title: 'Take Your Seat',
  summary: 'Sit down at the table, meet your partner and play your first trick.',
  core: true,
  steps: [
    {
      kind: 'table',
      coach: 'Welcome to the table. Bridge is played by four people, sitting at the four sides like a compass: **North, East, South and West**.\n\nYou always sit at the bottom, in the **South** seat.',
      highlight: ['S'],
    },
    {
      kind: 'table',
      coach: 'Bridge is a partnership game. The person sitting **across** from you is your partner. You win or lose together.\n\nTap your partner.',
      expect: { type: 'seat', seats: ['N'] },
      hint: 'Your partner sits directly across the table, at the top. Tap North.',
      after: 'That’s your partner, North. You two are a team, called **North-South**.',
    },
    {
      kind: 'table',
      coach: 'The two players on either side of you are the opponents. They are partners too, called **East-West**.\n\nTap the opponent on your **left**.',
      expect: { type: 'seat', seats: ['W'] },
      hint: 'Your left is West, on the left side of the table.',
      after: 'West sits on your left. Players call them **LHO** (left-hand opponent) and **RHO** (right-hand opponent, East).',
    },
    {
      kind: 'table',
      coach: 'Every hand starts with a full deck of 52 cards dealt out one at a time, so everyone gets **13 cards**. Here are yours.\n\nOnly you can see your hand. The others hold theirs face down.',
      hands: { S: 'AK74.Q93.K82.J65' },
      hidden: { N: 13, E: 13, W: 13 },
    },
    {
      kind: 'table',
      coach: 'Your cards are grouped by suit: spades ♠, hearts ♥, diamonds ♦ and clubs ♣. Within each suit the **ace is highest**, then king, queen, jack, 10, and down to the 2.\n\nTap your highest spade.',
      hands: { S: 'AK74.Q93.K82.J65' },
      hidden: { N: 13, E: 13, W: 13 },
      expect: { type: 'card', cards: ['SA'] },
      hint: 'The ace beats every other card in its suit. Tap the ♠A.',
      after: 'The ace of spades. Nothing in spades can beat it.',
    },
    {
      kind: 'table',
      coach: 'The game is made of **tricks**. In a trick, each player puts down one card, going around clockwise. Whoever plays the highest card wins the trick.\n\nWest has started this trick with the ♠5.',
      hands: { S: 'AK74.Q93.K82.J65' },
      hidden: { N: 13, E: 12, W: 12 },
      trick: [{ seat: 'W', card: 'S5' }],
    },
    {
      kind: 'table',
      coach: 'Your partner played the ♠8 and East the ♠J. Now it’s your turn.\n\nThe golden rule: you must **follow suit**. A spade was led, so you must play a spade if you have one. Play a spade **high enough to win** the trick.',
      hands: { S: 'AK74.Q93.K82.J65' },
      hidden: { N: 12, E: 12, W: 12 },
      trick: [
        { seat: 'W', card: 'S5' },
        { seat: 'N', card: 'S8' },
        { seat: 'E', card: 'SJ' },
      ],
      expect: { type: 'card', cards: ['SA', 'SK'] },
      hint: 'East’s ♠J is winning. Your ♠A or ♠K beats it.',
      after: 'Your spade beats East’s jack, so **you win the trick** for North-South. One down, twelve to go.',
    },
    {
      kind: 'table',
      coach: 'Whoever wins a trick leads to the next one. Say you won with the ♠A: here’s what you have left. It’s your lead, and you can play any card you like.\n\nThis time, lead a heart.',
      hands: { S: 'K74.Q93.K82.J65' },
      hidden: { N: 12, E: 12, W: 12 },
      expect: { type: 'card', cards: ['HQ', 'H9', 'H3'] },
      hint: 'Hearts are the red ♥ cards. Tap any of them.',
      after: 'You led a heart, so now everyone else must follow with a heart if they can.',
    },
    {
      kind: 'table',
      coach: 'West played the ♥2 and partner the ♥4. East has **no hearts left**, so East can play anything. East throws away the ♣3.\n\nA card of another suit can’t win the trick (unless it is a trump, which you’ll meet soon). Who is winning this trick?',
      hands: { S: 'K74.93.K82.J65' },
      hidden: { N: 11, E: 11, W: 11 },
      trick: [
        { seat: 'S', card: 'HQ' },
        { seat: 'W', card: 'H2' },
        { seat: 'N', card: 'H4' },
        { seat: 'E', card: 'C3' },
      ],
      expect: { type: 'seat', seats: ['S'] },
      hint: 'Only hearts count in a heart trick. Your ♥Q is the highest heart played.',
      after: 'You win again with the ♥Q. East’s club didn’t count, because it wasn’t the suit that was led.',
    },
    {
      kind: 'teach',
      title: 'That’s the heart of bridge',
      body: 'Everything else builds on what you just did:\n- Four players, two partnerships. Partner sits across.\n- Thirteen cards each, thirteen tricks per hand.\n- Follow suit if you can. Highest card of the led suit wins.\n- The winner leads next.\n\nNext you’ll learn how the deck works in more detail, then trumps, then how a hand is bid.',
    },
    {
      kind: 'truefalse',
      statement: 'Spades were led. You have two spades and a strong ace of hearts. You may play the ace of hearts to try to win the trick.',
      answer: false,
      explain: 'You must follow suit when you can. With spades in your hand, you have to play a spade. Playing a heart here is a **revoke**, and it gets penalized.',
    },
    {
      kind: 'mcq',
      prompt: 'Hearts were led. The cards played are: West ♥6, North ♥K, East ♠A, South ♥3. Nobody is using trumps. Who won the trick?',
      choices: ['East, with the ♠A', 'North, with the ♥K', 'West, who led', 'South, last to play'],
      answer: 1,
      explain: 'Only hearts count in a heart trick. The ♠A is a different suit, so it can’t win (without trumps). The highest heart is North’s ♥K.',
    },
    {
      kind: 'mcq',
      prompt: 'You just won a trick. What happens next?',
      choices: ['The player on your left leads', 'You lead to the next trick', 'The dealer leads', 'Partner leads'],
      answer: 1,
      explain: 'The winner of each trick leads to the next one. That’s why winning a trick also gives you control.',
    },
  ],
};
