import type { Unit } from '../types';

export const unit: Unit = {
  id: 'u14',
  number: 14,
  title: 'Advanced Card Play',
  subtitle: 'Endplays, squeezes and other expert tools',
  color: '#1b2631',
  lessons: [
    // ------------------------------------------------------------------
    {
      id: 'u14-endplay',
      title: 'Elimination and Endplays',
      summary: 'Make the opponents lead for you.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Let them do the work',
          body: "Some suits are much better when the **opponents** lead them. A two-way guess for a queen, or a finesse that's likely to fail, can turn into a sure thing if a defender is forced to lead the suit.",
        },
        {
          kind: 'teach',
          title: 'The throw-in',
          body: 'An **endplay** (or throw-in) puts a defender on lead at a moment when every card he holds gives you a trick: either he leads into your tenace, or he gives you a ruff-and-discard.',
        },
        {
          kind: 'teach',
          title: 'Ruff-and-discard',
          body: "If you and dummy are both void in a suit and both still have trumps, a defender who leads that suit lets you ruff in one hand and throw a loser from the other. That's a **ruff-and-discard** (or ruff-sluff), a gift to declarer.",
        },
        {
          kind: 'teach',
          title: 'Elimination first',
          body: "Before the throw-in, remove the defenders' safe exits: draw trumps and strip (eliminate) the side suits you don't want them to lead. Then give them the lead.",
          tip: 'Strip, then throw in.',
        },
        {
          kind: 'teach',
          title: 'An ending',
          body: '4♠. Trumps are drawn, and hearts are gone from both your hands. You still face a two-way guess for the ♣Q. Instead of guessing, lead your last diamond and let the defenders win it.',
          diagram: { N: '8.-.5.AJ4', W: '-.J.AK.Q7', E: '-.T.J.986', S: '9.-.2.KT3', contract: '4♠ by South' },
        },
        {
          kind: 'pickcard',
          prompt: 'You are on lead in your hand. Which card do you lead?',
          hand: '9.-.2.KT3',
          diagram: { N: '8.-.5.AJ4', W: '-.J.AK.Q7', E: '-.T.J.986' },
          answer: 'D2',
          explain: 'The ♦2, the throw-in card. Leading clubs yourself means guessing where the queen is.',
        },
        {
          kind: 'teach',
          title: 'In notrump',
          body: "There's no ruff-and-discard in notrump, but the idea still works: cash winners until a defender has only cards that must be led into your tenace (A Q, A J 10 and so on), then give him the lead.",
        },
        {
          kind: 'mcq',
          prompt: '4♠, trumps drawn, hearts stripped. You lead your last diamond and West wins the ♦A. If he now leads a heart or a diamond, what happens?',
          choices: [
            'He wins another trick',
            'You ruff in one hand and discard a club from the other',
            'You must guess the clubs anyway',
          ],
          answer: 1,
          explain: 'Ruff-and-discard: you ruff with one trump and throw a club from the other hand. Then the clubs need no guess at all, because the third round can be ruffed.',
          diagram: { N: '8.-.5.AJ4', W: '-.J.AK.Q7', E: '-.T.J.986', S: '9.-.2.KT3', contract: '4♠ by South' },
        },
        {
          kind: 'number',
          prompt: '4♠, trumps drawn, hearts stripped. West wins your diamond throw-in with the ♦A and leads a club. Dummy has ♣A J 4 and you have ♣K 10 3. How many club tricks do you take?',
          answer: 3,
          explain: "All three. If he leads the queen, dummy's ace takes it and your K 10 are good. If he leads the 7, play low from dummy and your 10 wins. Either way the guess has disappeared.",
          diagram: { N: '8.-.5.AJ4', W: '-.J.AK.Q7', E: '-.T.J.986', S: '9.-.2.KT3', contract: '4♠ by South' },
        },
        {
          kind: 'mcq',
          prompt: 'Which holding is ideal for an endplay?',
          choices: ['A K Q opposite 4 3 2', '7 6 5 opposite 4 3 2', 'A J 4 opposite K 10 3'],
          answer: 2,
          explain: "A J x opposite K 10 x is a two-way guess for the queen; if a defender leads the suit, the guess vanishes. A K Q needs no help, and 7 6 5 can't be rescued.",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u14-squeeze',
      title: 'The Simple Squeeze',
      summary: 'When one defender has to guard two suits.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Too many jobs',
          body: "Sometimes one defender is guarding two suits. If you keep leading winners, he eventually has to discard, and he can't keep both guards. That's a **squeeze**: a trick out of nowhere.",
        },
        {
          kind: 'teach',
          title: 'The ingredients',
          body: 'A simple squeeze needs:\n- one defender guarding two suits\n- you can win all but one of the remaining tricks\n- a winner to lead (the **squeeze card**) and entries to cash the threat that becomes good',
        },
        {
          kind: 'teach',
          title: 'A three-card ending',
          body: "South leads the ♣7, a winner. West holds the only guards in hearts (♥K Q against dummy's ♥A J) and in diamonds (♦K against dummy's ♦Q). No finesse can help: you have only two sure tricks. But West must throw one of his three cards.",
          diagram: { N: '-.AJ.Q.-', W: '-.KQ.K.-', E: '-.T9.J.-', S: '-.4.3.7', lead: 'South leads ♣7' },
        },
        {
          kind: 'pickcard',
          prompt: "Three cards left and you're on lead. West is guarding both red suits. Which card do you lead?",
          hand: '-.4.3.7',
          diagram: { N: '-.AJ.Q.-', W: '-.KQ.K.-', E: '-.T9.J.-' },
          answer: 'C7',
          explain: 'The ♣7, the squeeze card. West has to throw before dummy, and whatever he lets go sets up a trick for you. Leading a red card first lets West keep both guards and you lose a trick.',
        },
        {
          kind: 'teach',
          title: 'Rectifying the count',
          body: 'A squeeze usually works only when you can win every trick but one. If you have two losers left, the defender has a spare card to throw. So lose your unavoidable tricks **early** (often by ducking). This is called **rectifying the count**.',
        },
        {
          kind: 'teach',
          title: 'Position',
          body: "In this simple squeeze, both threats are in dummy, which plays after West. That's why dummy can wait to see West's discard. If East held the guards, he'd discard after dummy and could simply keep whatever dummy kept.",
        },
        {
          kind: 'teach',
          title: 'Spotting one',
          body: "When you're one trick short and one defender seems to hold all the stoppers (perhaps he opened the bidding), think squeeze: lose what you must early, then run your long suit and watch his discards.",
        },
        {
          kind: 'mcq',
          prompt: "Three cards left. You lead the ♣7, a winner. West holds ♥K Q and ♦K against dummy's ♥A J and ♦Q. What can West discard?",
          diagram: { N: '-.AJ.Q.-', W: '-.KQ.K.-', E: '-.T9.J.-', S: '-.4.3.7' },
          choices: ['Throw the ♦K safely', 'Throw a heart safely', 'Nothing works: either discard gives you a trick'],
          answer: 2,
          explain: "Nothing works. If West throws the ♦K, dummy lets go the ♥J and the ♦Q is now a winner. If he throws a heart, dummy lets go the ♦Q, and the ♥A drops his bare ♥K so the ♥J wins. Either way you take all three tricks, though you started with only two sure ones. Dummy discards after West, so it always keeps the threat that has just come alive.",
        },
        {
          kind: 'mcq',
          prompt: 'In a simple squeeze with both threats in dummy (North), which defender can you squeeze?',
          choices: ['West, who discards before dummy', 'East, who discards after dummy', 'Either one'],
          answer: 0,
          explain: "West. Dummy discards after him, keeping the right card. East would see dummy's discard first.",
        },
        {
          kind: 'mcq',
          prompt: 'You are one trick short with two losers left and a long suit to run. What should you do first?',
          choices: ['Run the long suit immediately', 'Duck a trick to rectify the count', 'Take a finesse'],
          answer: 1,
          explain: "Duck a trick first. With two losers left, the defender has a spare card and the squeeze won't work.",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u14-trump-coup',
      title: 'Trump Coup and Trump Reduction',
      summary: 'A finesse in trumps when you have no trump to lead.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'A finesse without a lead',
          body: "You hold ♠A Q and East holds ♠K 5. You'd love to finesse, but dummy has no trumps left to lead. A **trump coup** finesses anyway: lead a side card from dummy at the end, and East has to trump in front of you.",
        },
        {
          kind: 'teach',
          title: 'The ending',
          body: 'Two cards left. Dummy leads a club. East has only trumps: if he ruffs low you overruff with the queen; if he ruffs with the king you win the ace. Either way you take both tricks.',
          diagram: {
            N: '-.-.-.43',
            E: 'K5.-.-.-',
            S: 'AQ.-.-.-',
            W: '-.-.-.KQ',
            contract: 'Spades are trumps',
            lead: 'Dummy leads ♣4',
          },
        },
        {
          kind: 'pickcard',
          prompt: 'Dummy leads the ♣4 and East, with only trumps left, ruffs with the ♠5. Which card do you play?',
          hand: 'AQ.-.-.-',
          diagram: {
            N: '-.-.-.43',
            E: 'K5.-.-.-',
            W: '-.-.-.KQ',
            contract: 'Spades are trumps',
            lead: 'Dummy leads ♣4',
          },
          answer: 'SQ',
          explain: "Overruff with the queen. Your ace stays to beat East's king on the last trick, so you take both. Overruffing with the ace leaves your queen to lose to the king.",
        },
        {
          kind: 'teach',
          title: 'Trump reduction',
          body: "Usually you start with more trumps than East. To get the ending, you must shorten your trumps to the same length as his, by **ruffing** in your own hand, even ruffing dummy's winners. That's **trump reduction**.",
        },
        {
          kind: 'teach',
          title: 'The requirements',
          body: 'For a trump coup you need:\n- the same number of trumps as the defender sitting in front of you\n- to be in dummy at the end (so plan the entries)\n- the defender to hold only trumps when dummy leads',
        },
        {
          kind: 'number',
          prompt: 'Spades are trumps and two cards are left. Dummy leads a club; East has only ♠K 5 and you have ♠A Q. How many of the last two tricks do you win?',
          diagram: { N: '-.-.-.43', E: 'K5.-.-.-', S: 'AQ.-.-.-', W: '-.-.-.KQ', contract: 'Spades are trumps' },
          answer: 2,
          explain: "Both. East must trump in front of your A Q. If you had a spare trump, you'd have to ruff the club yourself and the coup would fail.",
        },
        {
          kind: 'mcq',
          prompt: "Why might you ruff one of dummy's winning cards in your hand?",
          choices: [
            'To make an extra trick',
            "To draw East's trumps",
            "To shorten your trumps to the same length as East's",
          ],
          answer: 2,
          explain: "Trump reduction. Ruffing a winner costs nothing if the coup then lets both your ace and queen score. It doesn't draw East's trumps; that's exactly what you can't do.",
        },
        {
          kind: 'mcq',
          prompt: 'East has shown up with ♠K x x behind your ♠A Q 10, and dummy is out of trumps. What do you aim for?',
          choices: [
            'Reduce your trumps and lead from dummy at the end',
            'Cash the ace and hope the king falls',
            'Lead the queen and hope East ducks',
          ],
          answer: 0,
          explain: "A trump coup. The king won't fall under the ace with East holding three, and leading the queen just loses to it.",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u14-mortons-fork',
      title: "Morton's Fork",
      summary: 'Give a defender two choices, both losing.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'A Tudor tax trick',
          body: "Cardinal Morton, a tax collector in Tudor England, argued that people who lived richly could afford to pay, and people who lived frugally must have savings. Either way they paid. **Morton's fork** in bridge gives a defender the same kind of choice.",
        },
        {
          kind: 'teach',
          title: 'The idea',
          body: 'Lead toward a king when West holds the ace. If West takes the ace, your king becomes a winner and you discard a loser on it. If West ducks, the king wins and his ace may never score. Either way you gain a trick.',
        },
        {
          kind: 'teach',
          title: 'An ending',
          body: 'Spades are trumps and the defenders have none left. You have a heart loser and the ♦5. West, who opened the bidding, surely has the ♦A.',
          diagram: { N: '9.4.K6.-', W: '-.KQ.AJ.-', E: '-.JT.QT.-', S: '8.A7.5.-', contract: 'Spades are trumps' },
        },
        {
          kind: 'pickcard',
          prompt: 'You are on lead. Which card do you play?',
          hand: '8.A7.5.-',
          diagram: { N: '9.4.K6.-', W: '-.KQ.AJ.-', E: '-.JT.QT.-' },
          answer: 'D5',
          explain: "Lead the ♦5 toward dummy's king and put West on the fork. Cashing the ♥A and giving up a heart first leaves you with two losers.",
        },
        {
          kind: 'teach',
          title: 'Spotting it',
          body: 'Look for a king opposite a short holding, a loser elsewhere that could be discarded, and a clue that the ace is in front of the king. Then make the defender choose.',
        },
        {
          kind: 'mcq',
          prompt: "Spades are trumps and the defenders have none. You lead the ♦5 toward dummy's ♦K, and West rises with the ♦A and leads a heart. How do you lose only one trick?",
          choices: [
            'Duck the heart and hope',
            'Win the ♥A, cross to dummy with a trump, and throw the ♥7 on the ♦K',
            'Ruff the heart',
          ],
          answer: 1,
          explain: "The ♦K is now a winner and the ♠9 gets you to dummy, so the ♥7 goes away. The ace was West's only trick.",
          diagram: { N: '9.4.K6.-', W: '-.KQ.AJ.-', E: '-.JT.QT.-', S: '8.A7.5.-', contract: 'Spades are trumps' },
        },
        {
          kind: 'mcq',
          prompt: "Spades are trumps and the defenders have none. You lead the ♦5 toward dummy's ♦K, and West ducks. What happens?",
          choices: [
            'West wins later with the ace',
            'You lose two tricks',
            "Dummy's king wins, and you can ruff the next diamond: West's ace never scores",
          ],
          answer: 2,
          explain: "You've no diamonds left, so West's ace can be ruffed. You lose just your heart.",
          diagram: { N: '9.4.K6.-', W: '-.KQ.AJ.-', E: '-.JT.QT.-', S: '8.A7.5.-', contract: 'Spades are trumps' },
        },
        {
          kind: 'mcq',
          prompt: 'Trumps are drawn. Dummy has ♣K 5 2 and you have a singleton ♣4, plus a losing heart. West opened the bidding, so he surely has the ♣A. What do you do?',
          choices: ['Lead the ♣K from dummy', "Lead the ♣4 toward dummy's king", 'Give up a club and a heart'],
          answer: 1,
          explain: 'Lead toward the king and put West on the fork. If he takes the ace, the king is a winner for your heart; if he ducks, the king wins and his ace can be ruffed later. Leading the king from dummy lets West capture it, and you still lose the heart.',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u14-avoidance',
      title: 'Avoidance Play',
      summary: 'Keep the dangerous defender off lead.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'The danger hand',
          body: "Often only **one** defender can hurt you: the one with established winners to cash, or the one who can lead through your king. That's the **danger hand**. The other is the safe hand. Plan your play so that if you must lose the lead, you lose it to the safe hand.",
        },
        {
          kind: 'teach',
          title: 'A hand',
          body: "3NT. West leads the ♠K. You hold up once and win the second spade; East has none left. You have 8 tricks and need the ♣Q for a 9th. It's a two-way guess.",
          diagram: { N: '863.A52.A74.AJ54', S: 'A74.KQ3.K952.KT3', contract: '3NT by South', lead: 'West leads ♠K' },
        },
        {
          kind: 'teach',
          title: 'Why it works',
          body: 'Both finesses are roughly 50%. But one of them is harmless when it fails and the other beats you. Choosing the harmless one turns a coin flip into a much better bet.',
        },
        {
          kind: 'pickcard',
          prompt: '3NT. You held up the ♠K and won the second spade with your ♠A. East has no spades left. Now go after the clubs, keeping West off lead.',
          hand: '7.KQ3.K952.KT3',
          diagram: { N: '8.A52.A74.AJ54', contract: '3NT by South' },
          answer: 'C3',
          accept: ['CK'],
          explain: "Start clubs from your hand, heading for a finesse of dummy's jack. If it loses, it loses to East, who has no spade to return. Leading the ♣10 (or playing from dummy toward your K 10) risks losing to West, who would cash his spades.",
        },
        {
          kind: 'teach',
          title: 'Other tools',
          body: "Avoidance comes in many shapes:\n- duck a trick into the safe hand when setting up a suit\n- lead toward an honor so the danger hand can't get in cheaply\n- hold up so that one defender becomes safe",
        },
        {
          kind: 'mcq',
          prompt: '3NT. West led the ♠K; you held up once and won the second spade, and East has none left. You have 8 tricks and the ♣Q is a two-way guess. Which way do you take the club finesse?',
          diagram: { N: '863.A52.A74.AJ54', S: 'A74.KQ3.K952.KT3', contract: '3NT by South', lead: 'West leads ♠K' },
          choices: [
            'Lead from dummy toward your K 10 and finesse the 10',
            "Lead from your hand toward dummy's A J and finesse the jack",
            'Cash the A and K and hope the queen drops',
          ],
          answer: 1,
          explain: 'Finesse the jack, playing West for the queen. If it loses, it loses to East, who has no spade to lead back. Finessing the 10 loses to West if it fails, and West cashes his spades.',
        },
        {
          kind: 'mcq',
          prompt: 'After a successful hold-up in notrump, who is usually the danger hand?',
          choices: ['The defender who has run out of the suit', 'Neither', 'The defender with the long suit'],
          answer: 2,
          explain: "The defender with the established long suit. The other defender can't reach those winners.",
        },
        {
          kind: 'truefalse',
          statement: "You're in 3NT. East has no spades left and West has established spades. You finesse dummy's ♣J and it loses to East's ♣Q. You still make the contract.",
          diagram: { N: '863.A52.A74.AJ54', S: 'A74.KQ3.K952.KT3', contract: '3NT by South' },
          answer: true,
          explain: "True. East has no spade to lead back, so you win his return, and with the queen gone your ♣10 joins the A and K: that's the 9th trick. Had the finesse lost to West instead, he'd have cashed his spades.",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u14-loser-on-loser',
      title: 'Loser on Loser',
      summary: 'Throw a loser instead of ruffing.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Swap one loser for another',
          body: "When a defender leads a suit you could ruff, sometimes it's better to **discard a loser** from another suit instead. You lose a trick you were going to lose anyway, but you avoid a problem the ruff would create.",
        },
        {
          kind: 'teach',
          title: 'Uses',
          body: "Loser-on-loser can:\n- avoid an overruff, or a promotion of a defender's trump\n- keep your trumps when the defense is forcing you\n- set up a long suit, or move the lead to the safe hand",
        },
        {
          kind: 'teach',
          title: 'Avoiding a promotion',
          body: "You hold ♠K Q J 8 7 and West has ♠A 10 9 4. East leads a heart; you and West are both out of hearts. Ruff low and West overruffs. Ruff with the jack and West's 10 and 9 move up: he makes two trump tricks either way. You also have a losing diamond.",
        },
        {
          kind: 'pickcard',
          prompt: 'Spades are trumps. West, who plays after you, holds ♠A 10 9 4 and no hearts. East leads the ♥A, and you have no hearts either. What do you play?',
          hand: 'KQJ87.-.5.-',
          diagram: {
            N: '32.7.4.T9',
            E: '65.AKQ.-.8',
            W: 'AT94.-.K.J',
            contract: 'Spades are trumps',
            lead: 'East leads ♥A',
          },
          answer: 'D5',
          explain: "Throw the losing ♦5. You lose the heart trick but not the diamond, and West's trumps stay put: he makes only his ace. Ruff low and he overruffs; ruff with the jack and his 10 and 9 are promoted. Either ruff gives him a second trump trick.",
        },
        {
          kind: 'teach',
          title: 'Against a forcing defense',
          body: 'If the defenders keep leading a suit to shorten your trumps, discard a loser on one of those leads instead of ruffing. You keep your trump length and control.',
        },
        {
          kind: 'teach',
          title: 'Moving the lead',
          body: "Loser-on-loser can also decide **who** wins the trick. Throwing a loser on the safe defender's winner keeps the danger hand off lead, as in avoidance play.",
        },
        {
          kind: 'mcq',
          prompt: 'Spades are trumps. You hold ♠K Q J 8 7 and a losing diamond; West, who plays after you, has ♠A 10 9 4 and no hearts. East leads a heart, and you have none. What is your best play?',
          choices: ['Ruff with the 7', 'Ruff with the jack', 'Discard your losing diamond'],
          answer: 2,
          explain: "Loser on loser. You lose the heart trick but not the diamond later, and West's trumps stay where they were: just one trick for the ace. Either ruff gives West a second trump trick.",
        },
        {
          kind: 'mcq',
          prompt: 'The defenders are forcing you to ruff and you are running short of trumps. What helps?',
          choices: ['Ruff every time', 'Discard a loser instead of ruffing once', 'Draw trumps faster'],
          answer: 1,
          explain: 'Discarding a loser keeps your trump length. Ruffing every time is exactly what the defense wants.',
        },
        {
          kind: 'mcq',
          prompt: 'Which situation suggests a loser-on-loser play?',
          choices: [
            'Ruffing would let a defender overruff or promote a trump',
            'You have all the top trumps',
            'Dummy has no losers',
          ],
          answer: 0,
          explain: 'When a ruff creates a problem, look for a loser to throw instead. With all the top trumps, just ruff.',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u14-dummy-reversal',
      title: 'Dummy Reversal',
      summary: 'Ruff in the long hand and let dummy draw trumps.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Turning the rule around',
          body: "Normally ruffing in your own (long-trump) hand gains nothing. But if you ruff there **often enough**, dummy's trumps become the master hand that draws trumps. That's a **dummy reversal**, and it can gain a trick.",
        },
        {
          kind: 'teach',
          title: 'The arithmetic',
          body: "You have five trumps, dummy three strong ones. Normally: five trump tricks. Ruff three times in your hand and let dummy's three draw trumps: 3 + 3 = six trump tricks.",
        },
        {
          kind: 'teach',
          title: 'A hand',
          body: "6♠. Dummy has ♠K Q J and four hearts headed by the ace; you have a singleton heart. There's a club loser you can't avoid.",
          diagram: { N: 'KQJ.A654.853.A65', S: 'AT987.3.AKQJ.742', contract: '6♠ by South' },
        },
        {
          kind: 'teach',
          title: 'How to play it',
          body: "♥A, ruff a heart. Lead a low trump to dummy's jack, ruff a heart. Low trump to the queen, ruff the last heart with your ace. ♣A to dummy, ♠K draws the last trump. Your trumps all outrank the defenders' small ones, so nothing gets overruffed.",
        },
        {
          kind: 'pickcard',
          prompt: "6♠. West led a club to dummy's ♣A. You cashed the ♥A and ruffed a heart with the ♠8. Get back to dummy for the next heart ruff.",
          hand: 'AT97.-.AKQJ.74',
          diagram: { N: 'KQJ.65.853.65', contract: '6♠ by South' },
          answer: 'S7',
          accept: ['S9', 'ST'],
          explain: "A low trump to dummy's jack. It draws a round of trumps and puts you in dummy to lead another heart. Dummy's diamonds are too small to win a trick, and a club would hand the defenders the lead.",
        },
        {
          kind: 'number',
          prompt: 'You have five trumps, dummy three good ones. You ruff three times in hand and dummy draws trumps. How many trump tricks do you take?',
          answer: 6,
          explain: "3 ruffs + 3 of dummy's trumps = 6, one more than the normal 5.",
        },
        {
          kind: 'number',
          prompt: '6♠. Dummy has ♠K Q J and four hearts to the ace; you have a singleton heart. If you simply draw trumps, how many tricks do you take?',
          diagram: { N: 'KQJ.A654.853.A65', S: 'AT987.3.AKQJ.742', contract: '6♠ by South' },
          answer: 11,
          explain: '5 spades, ♥A, 4 diamonds, ♣A = 11. The other clubs lose, and dummy has no short suit to ruff in. One short.',
        },
        {
          kind: 'number',
          prompt: "6♠. Dummy has ♠K Q J and four hearts to the ace; you have a singleton heart. You ruff three hearts in your hand and use dummy's ♠K Q J to draw trumps. How many tricks do you take?",
          diagram: { N: 'KQJ.A654.853.A65', S: 'AT987.3.AKQJ.742', contract: '6♠ by South' },
          answer: 12,
          explain: '3 ruffs + 3 trumps in dummy = 6 trump tricks, plus ♥A, 4 diamonds and ♣A = 12. Out of trumps on the last round, you even throw a club.',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u14-restricted-choice',
      title: 'Restricted Choice and Other Odds',
      summary: 'Probability tools beyond the split table.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Reading a falling card',
          body: 'When a defender drops an honor, it tells you something. The question is what. **Restricted choice** answers it for touching honors.',
        },
        {
          kind: 'teach',
          title: 'The setup',
          body: 'Dummy has ♠A K 10 9 5, you have ♠6 4 3 2, missing Q J 8 7. You lead low to the ace and East drops the **queen**. Next round West plays low. Finesse the 10, or play the king hoping East started with Q J?',
        },
        {
          kind: 'teach',
          title: 'The answer',
          body: "Finesse. With Q J doubleton, East could have played either honor; he'd pick the queen only half the time. With a singleton queen he had no choice. So the queen falling is more consistent with a singleton: the finesse wins about two times in three.",
          tip: 'A defender who could have played two equal cards is less likely to have had a choice.',
        },
        {
          kind: 'pickcard',
          prompt: 'Second round: you lead low and West plays the ♠8. Which card from dummy?',
          hand: 'KT95.-.-.-',
          answer: 'ST',
          accept: ['S9'],
          explain: 'Finesse (the 10, or the 9, both beat the 8). Restricted choice makes West about twice as likely as East to hold the jack. The king only wins if East started with Q J.',
        },
        {
          kind: 'teach',
          title: 'Vacant places',
          body: 'If one defender has shown lots of cards in one suit, he has less room for cards in the others. Suppose West preempted with seven hearts and East has one. West has 6 spaces for other cards, East has 12. East is twice as likely to hold any particular missing card.',
        },
        {
          kind: 'teach',
          title: 'Combining chances',
          body: "When you have two chances, try to take both. Test the one that doesn't lose the lead first (say, cash winners to see if a suit splits 3-3), and if it fails, fall back on the finesse.",
        },
        {
          kind: 'mcq',
          prompt: 'Dummy has ♦A 10 9 6 5 and you have ♦K 4 3 2, missing the Q J 8 7. You cash the ♦K and East drops the ♦Q. You lead a low diamond and West follows small. Which card from dummy?',
          choices: ['The ♦A, hoping East started with Q J', 'The ♦6', 'The ♦10: finesse'],
          answer: 2,
          explain: "Finesse. With Q J doubleton East might have dropped either card, so the queen falling is better explained by a singleton: the finesse wins about two times in three. Playing the ace only wins when East started with exactly Q J. The 6 doesn't even beat West's card.",
        },
        {
          kind: 'mcq',
          prompt: 'West has shown 7 hearts and East 1. Who is more likely to hold the missing ♣Q?',
          choices: ['West', 'East', 'They are equally likely'],
          answer: 1,
          explain: "East: 12 vacant places against West's 6, so about 2 to 1. Equal odds would ignore what the auction told you.",
        },
        {
          kind: 'mcq',
          prompt: 'You can hope for a 3-3 split (cashing three rounds, no loss of lead) or take a finesse. Best order?',
          choices: [
            'Test the split first, then finesse if needed',
            'Finesse first, then test the split',
            'Pick just one',
          ],
          answer: 0,
          explain: "Test the split first: if it works you don't need the finesse, and if it fails you still have the finesse. A losing finesse first may cost the lead and the second chance.",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u14-deception',
      title: 'Deceptive Plays',
      summary: 'Falsecards and traps for declarer and defenders.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Legal deception',
          body: "You may mislead the opponents with your **choice of card**. That's part of the game. You may not mislead them with hesitations, mannerisms or remarks: that's against the rules and the spirit of bridge.",
        },
        {
          kind: 'teach',
          title: 'The Bath Coup',
          body: 'West leads the ♥K (from K Q) and you hold ♥A J 4. **Duck**. If West continues, he leads into your A J and you make two tricks. If you win the ace at once, his queen later beats your jack.',
          diagram: { S: '-.AJ4.-.-', lead: 'West leads ♥K' },
        },
        {
          kind: 'pickcard',
          prompt: 'West leads the ♥K. Which card do you play?',
          hand: '-.AJ4.-.-',
          answer: 'H4',
          explain: "Duck with the 4: the Bath Coup. West can't continue hearts without giving you a trick with the jack. Winning the ace now leaves the J 4 under his queen.",
        },
        {
          kind: 'teach',
          title: 'Declarer signals too',
          body: "Defenders read each other's signals by comparing them with the cards they can see. You can blur that picture. A good guide: play as if **you** were signalling. Want them to continue? Play a high card. Want them to switch? Play low.",
        },
        {
          kind: 'teach',
          title: 'Defenders: the card you are known to hold',
          body: 'When declarer cashes the ace and you hold ♠Q J doubleton, both cards will fall in two rounds anyway. Play them in random order. If you always play the same one, declarer learns your habits.',
        },
        {
          kind: 'teach',
          title: "Don't fool partner",
          body: "A falsecard can deceive partner as well as declarer. Save them for spots where partner doesn't need the information (often in the trump suit) or can't be hurt by it.",
        },
        {
          kind: 'mcq',
          prompt: "West leads the ♠A and East plays the ♠4. You'd like West to continue spades. You hold ♠Q 7 2. Which card?",
          choices: ['♠2', '♠7', '♠Q'],
          answer: 1,
          explain: "The 7. Hiding the 2 makes East's 4 look like it might be an encouraging card. The 2 reveals that East's 4 is low, and the queen is your trick: don't waste it.",
        },
        {
          kind: 'mcq',
          prompt: 'You hold ♠Q J doubleton and declarer cashes the ace. Which card do you play?',
          choices: ['Either one, chosen at random', 'Always the queen', 'Always the jack'],
          answer: 0,
          explain: "Mix it up. A fixed habit lets declarer read you. Restricted choice is declarer's answer to this play.",
        },
        {
          kind: 'mcq',
          prompt: 'Which is NOT a legal form of deception?',
          choices: ['Playing a falsecard', 'Ducking with A J x', 'Pausing to suggest a problem you do not have'],
          answer: 2,
          explain: 'A deliberate pause to mislead is improper. Falsecards and ducks are pure card play.',
        },
      ],
    },
  ],
};
