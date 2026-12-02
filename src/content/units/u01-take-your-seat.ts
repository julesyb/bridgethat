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
      coach: 'Bridge is played by four people, sitting at the four sides like a compass: **North, East, South and West**.\n\nYou always sit at the bottom, in the **South** seat.',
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
      hands: { S: 'A74.Q93.K862.J65' },
      hidden: { N: 13, E: 13, W: 13 },
    },
    {
      kind: 'table',
      coach: 'Your cards are grouped by suit: spades ♠, hearts ♥, diamonds ♦ and clubs ♣. Within each suit the **ace is highest**, then king, queen, jack, 10, and down to the 2.\n\nTap your highest heart.',
      hands: { S: 'A74.Q93.K862.J65' },
      hidden: { N: 13, E: 13, W: 13 },
      expect: { type: 'card', cards: ['HQ'] },
      hint: 'You have no ace or king of hearts, so your queen is your highest heart. Tap the ♥Q.',
      after: 'The ♥Q. Only the ♥A and ♥K rank higher, and you do not hold them.',
    },
    {
      kind: 'table',
      coach: 'The game is made of **tricks**. In a trick, each player plays one card, going clockwise. The highest card wins the trick.\n\nWest leads the ♠5 to start this trick. North and East play next, then you.',
      hands: { S: 'A74.Q93.K862.J65' },
      hidden: { N: 13, E: 13, W: 12 },
      trick: [{ seat: 'W', card: 'S5' }],
    },
    {
      kind: 'table',
      coach: 'North plays the ♠8 and East the ♠J. Now it is your turn.\n\nThe main rule: you must **follow suit**. A spade was led, so you must play a spade if you have one. Play a spade **high enough to win** the trick.',
      hands: { S: 'A74.Q93.K862.J65' },
      hidden: { N: 12, E: 12, W: 12 },
      trick: [
        { seat: 'W', card: 'S5' },
        { seat: 'N', card: 'S8' },
        { seat: 'E', card: 'SJ' },
      ],
      expect: { type: 'card', cards: ['SA'], play: true },
      hint: 'East’s ♠J is winning. Only your ♠A beats it.',
      after: 'Your ♠A beats East’s ♠J, so **you win the trick** for North-South.',
    },
    {
      kind: 'table',
      coach: 'The winner of a trick leads to the next one, so it is your lead. You may lead any card.\n\nLead your highest heart, the ♥Q.',
      hands: { S: '74.Q93.K862.J65' },
      hidden: { N: 12, E: 12, W: 12 },
      expect: { type: 'card', cards: ['HQ'], play: true },
      hint: 'Hearts are the red ♥ cards. Tap the ♥Q.',
      after: 'You led the ♥Q. The other players must now play a heart if they can.',
    },
    {
      kind: 'table',
      coach: 'West plays the ♥2 and North the ♥4. East has **no hearts left**, so East may play any card: East discards the ♣3.\n\nA card of another suit cannot win the trick (unless it is a trump, which comes later). Who wins this trick? Tap the winner.',
      hands: { S: '74.93.K862.J65' },
      hidden: { N: 11, E: 11, W: 11 },
      trick: [
        { seat: 'S', card: 'HQ' },
        { seat: 'W', card: 'H2' },
        { seat: 'N', card: 'H4' },
        { seat: 'E', card: 'C3' },
      ],
      expect: { type: 'seat', seats: ['S'] },
      hint: 'Only hearts count in a heart trick. Your ♥Q is the highest heart played. Tap You.',
      after: 'You win the trick with the ♥Q. East’s ♣3 does not count, because clubs were not led.',
    },
    {
      kind: 'teach',
      title: 'The basics of play',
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
