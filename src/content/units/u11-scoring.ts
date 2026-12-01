import type { Unit } from '../types';

export const unit: Unit = {
  id: 'u11',
  number: 11,
  title: 'Keeping Score',
  subtitle: 'Points, bonuses and the strategy they create',
  color: '#a04000',
  lessons: [
    // ------------------------------------------------------------------
    {
      id: 'u11-slams',
      title: 'Slam Bonuses',
      summary: 'The biggest numbers in bridge, and how sure you need to be.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'The scoresheet throws a party',
          body: 'You met trick scores, game bonuses and undertricks back in module 3. Now the big ones: bid 12 or 13 tricks and make them, and you collect the biggest bonuses in the game. This is why the slam module worked so hard on finding them.',
        },
        {
          kind: 'teach',
          title: 'Small slam bonus',
          body: 'A **small slam** (six-level, 12 tricks) earns **500** not vulnerable, **750** vulnerable.\nIt comes on top of the trick score and the game bonus, which you still get.',
        },
        {
          kind: 'teach',
          title: 'Grand slam bonus',
          body: 'A **grand slam** (seven-level, all 13 tricks) earns **1000** not vulnerable, **1500** vulnerable.\nIt replaces the small slam bonus; you do not get both.',
        },
        {
          kind: 'teach',
          title: 'Is a small slam worth the risk?',
          body: 'Not vulnerable, 6♠ making scores 980. Stopping in 4♠ with 12 tricks scores 480: you gain **500** by bidding it.\nIf the slam fails (11 tricks), you get -50 instead of 450: you lose **500**.\nEven money. So bid small slams that are about 50% or better.',
        },
        {
          kind: 'teach',
          title: 'Grand slams need more',
          body: '7♠ making (not vulnerable) is 1510, versus 1010 for 6♠ with an overtrick: a gain of 500.\nBut if the grand fails, you get -50 instead of 980: a loss of 1030.\nRisking about 1000 to win about 500 means you want roughly 2-to-1 odds in your favor.',
        },
        {
          kind: 'number',
          prompt: '6♠ not vulnerable, made exactly. What is the score?',
          answer: 980,
          explain: 'Trick score 6 x 30 = 180, game bonus 300, small slam bonus 500: 180 + 300 + 500 = 980. Leaving out the game bonus (680) is the common slip: a slam is also a game.',
        },
        {
          kind: 'number',
          prompt: '6NT vulnerable, made exactly. What is the score?',
          answer: 1440,
          explain: 'Trick score 40 + 5 x 30 = 190, vulnerable game bonus 500, vulnerable small slam bonus 750: 1440. Using the non-vulnerable bonuses would give 990.',
        },
        {
          kind: 'number',
          prompt: '7♥ vulnerable, made. What is the score?',
          answer: 2210,
          explain: 'Trick score 7 x 30 = 210, vulnerable game bonus 500, vulnerable grand slam bonus 1500: 2210. If you added the 750 small slam bonus too, you got 2960, which double-counts.',
        },
        {
          kind: 'mcq',
          prompt: 'Hearts are agreed and your side holds every key card. You can count 12 sure tricks, and a 13th needs a finesse to work. What do you bid?',
          choices: ['6♥', '7♥', '7NT'],
          answer: 0,
          explain: '6♥. A finesse is about 50%, and a grand slam risks roughly twice what it gains, so you want about 2-to-1 odds before bidding seven. Small slams are worth bidding at even money; grand slams are not.',
        },
        {
          kind: 'mcq',
          prompt: '7NT not vulnerable, made. What is the score?',
          choices: ['+1020', '+1520', '+2220', '+1220'],
          answer: 1,
          explain: 'Trick score 40 + 6 x 30 = 220, game bonus 300, grand slam bonus 1000: 1520. +2220 uses the vulnerable bonuses (500 + 1500).',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u11-doubled',
      title: 'Doubled and Redoubled',
      summary: 'Doubled trick scores, the insult, and expensive undertricks.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Raising the stakes',
          body: "When the opponents reach a contract you expect to beat, a double can say: \"I'll take the money.\" This is a **penalty double**. (Low-level doubles of an opening bid are takeout doubles, as you saw in the competitive module. Here we mean doubles of a final contract.)",
        },
        {
          kind: 'teach',
          title: 'Redouble',
          body: "If declarer's side thinks the double is wrong, they can **redouble**, raising the stakes again. Doubling and redoubling multiply everything: the rewards for making and the cost of going down.",
        },
        {
          kind: 'teach',
          title: 'The trick score doubles',
          body: 'Doubled, the trick score is multiplied by 2. Redoubled, by 4.\nThis can turn a partscore into a game: 2♥ doubled = 2 x 30 x 2 = **120**, which is 100 or more.',
          tip: 'Doubling a partscore can hand them a game bonus if it makes.',
        },
        {
          kind: 'teach',
          title: 'The insult',
          body: 'Make a doubled contract and you get an extra **50** (100 if redoubled). Players call it the **insult**: a reward for making it despite their scorn.',
        },
        {
          kind: 'teach',
          title: 'Doubled overtricks',
          body: 'Doubled overtricks are worth **100** each not vulnerable, **200** vulnerable, whatever the strain.\nRedoubled: 200 not vulnerable, 400 vulnerable.',
        },
        {
          kind: 'teach',
          title: 'Doubled undertricks, not vulnerable',
          body: 'Not vulnerable: **100** for the first undertrick, **200** each for the second and third, **300** each after that.\n- Down 1 = 100\n- Down 2 = 300\n- Down 3 = 500\n- Down 4 = 800',
        },
        {
          kind: 'teach',
          title: 'Doubled undertricks, vulnerable',
          body: 'Vulnerable: **200** for the first undertrick and **300** for each one after.\n- Down 1 = 200\n- Down 2 = 500\n- Down 3 = 800',
        },
        {
          kind: 'teach',
          title: 'Redoubled undertricks',
          body: 'Redoubled undertricks cost exactly twice the doubled amounts.\n4♠ redoubled, vulnerable, down 2: 2 x 500 = **1000**.',
        },
        {
          kind: 'number',
          prompt: '2♥ doubled, not vulnerable, made exactly. What is the score?',
          answer: 470,
          explain: 'Trick score 60 x 2 = 120, which is a game: game bonus 300, plus the insult 50 = 470. The tempting slip is 220 (120 + 50 partscore bonus + 50 insult): once the doubled trick score reaches 100, you get the game bonus, not the 50.',
        },
        {
          kind: 'number',
          prompt: '1NT doubled, not vulnerable, made exactly. What is the score?',
          answer: 180,
          explain: 'Trick score 40 x 2 = 80, still under 100, so partscore bonus 50, plus the insult 50 = 180. Doubled 1NT is not quite a game.',
        },
        {
          kind: 'number',
          prompt: '1♠ doubled, not vulnerable, making 8 tricks (one overtrick). What is the score?',
          answer: 260,
          explain: 'Trick score 30 x 2 = 60, partscore bonus 50, insult 50, one doubled overtrick 100: 260. Pricing the overtrick at 30 (undoubled rate) gives 190.',
        },
        {
          kind: 'number',
          prompt: '4♠ doubled, not vulnerable, down 3. How many points do the defenders score?',
          answer: 500,
          explain: '100 + 200 + 200 = 500. 300 (3 x 100) treats every undertrick like the first one; after the first, doubled undertricks get pricier.',
        },
        {
          kind: 'number',
          prompt: '3NT doubled, vulnerable, down 2. How many points do the defenders score?',
          answer: 500,
          explain: '200 + 300 = 500. 300 is the non-vulnerable price for down two doubled.',
        },
        {
          kind: 'mcq',
          prompt: '1♥ redoubled, not vulnerable, made exactly. What is the score?',
          choices: ['+230', '+160', '+520', '+420'],
          answer: 2,
          explain: 'Trick score 30 x 4 = 120, a game: 120 + 300 game bonus + 100 redoubled insult = 520. +230 would treat it as a partscore, which it stops being once the trick score reaches 100.',
        },
        { kind: 'drill', drill: 'score', count: 5 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u11-sacrifices',
      title: 'Sacrifices',
      summary: 'When going down doubled is the best score available.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Losing on purpose',
          body: 'Sometimes the best score available is a minus. If the opponents are about to make a vulnerable game, going down doubled in your own contract can cost less. That is a **sacrifice** (or **save**).',
        },
        {
          kind: 'teach',
          title: 'A classic save',
          body: 'East-West are vulnerable; you are not. They bid to 4♠, which will make: 620 to them.\nIf you bid 5♦ and they double, going down three costs 500. You lose 500 instead of 620, a gain of 120.',
          auction: { dealer: 'W', calls: ['1S', '2D', '4S', '?'] },
        },
        {
          kind: 'teach',
          title: 'Vulnerability is everything',
          body: 'The best time to save is **favorable** vulnerability: you are not vulnerable, they are. Their game is worth a lot (620) and your undertricks are cheap.\nAt **unfavorable** vulnerability (you vulnerable, they not), their game is only 420, and your doubled undertricks are expensive.',
        },
        {
          kind: 'teach',
          title: 'Two conditions',
          body: 'A sacrifice pays only if:\n- their contract really would make, and\n- your penalty is smaller than their score.\nCount your likely tricks honestly before you bid on.',
        },
        {
          kind: 'teach',
          title: 'The phantom sacrifice',
          body: 'The worst result is saving against a contract that was going down. You turn a plus score into a minus.\nWhen you have real defensive values (aces and kings outside trumps), lean toward defending.',
          tip: "Don't sacrifice against a game you might beat.",
        },
        {
          kind: 'teach',
          title: 'Saving against slams',
          body: 'A vulnerable small slam in a major is worth 1430. Even down five doubled not vulnerable (1100) is cheaper.\nSlam saves can pay, but only if you are sure the slam is making.',
        },
        {
          kind: 'number',
          prompt: 'You are not vulnerable. Your 5♦ doubled goes down 3. How many points do you lose?',
          answer: 500,
          explain: 'Doubled, not vulnerable: 100 + 200 + 200 = 500. Their vulnerable 4♠ was worth 620, so the save gained 120.',
        },
        {
          kind: 'mcq',
          prompt: 'You are vulnerable; they are not. Their 4♠ would make for 420. You save in 5♦, get doubled and go down 2 (-500). Was it a good save?',
          choices: ['Yes, you saved 80', 'It broke even', 'No, you lost 80 more than defending would'],
          answer: 2,
          explain: 'Defending costs 420; the save costs 500. You paid 80 for the privilege. That is why saves rarely pay at unfavorable vulnerability.',
        },
        {
          kind: 'truefalse',
          statement: 'At favorable vulnerability, going down 4 doubled to save against their vulnerable game (620) is a good result.',
          answer: false,
          explain: 'Down 4 doubled not vulnerable = 100 + 200 + 200 + 300 = 800. That is worse than 620. Down 3 (500) would have been a good save; one more trick turns it into a loss.',
        },
        {
          kind: 'number',
          prompt: 'Not vulnerable, you save in 7♦ doubled against their vulnerable 6♠ and go down 5. How many points do you lose?',
          answer: 1100,
          explain: '100 + 200 + 200 + 300 + 300 = 1100, cheaper than their 1430. Using 200 for every trick after the first (900) forgets that the fourth and later undertricks cost 300.',
        },
        {
          kind: 'mcq',
          prompt: 'Neither side vulnerable. Their 4♥ would make (420). Your 4♠ doubled goes down 3. Good save?',
          choices: ['Good save: you lose less', 'Bad save: you lose 80 more'],
          answer: 1,
          explain: 'Down 3 doubled not vulnerable = 500, versus 420 for defending. Down 2 (300) would have been a good save.',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u11-rubber',
      title: 'Rubber Bridge and Chicago',
      summary: 'The home-game scoring: above and below the line, rubbers and four-deal Chicago.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Kitchen-table scoring',
          body: 'Clubs play duplicate, but home games often use **rubber bridge** or **Chicago**. The tricks are worth the same; the bookkeeping is different.',
        },
        {
          kind: 'teach',
          title: 'Above and below the line',
          body: 'A rubber score pad has a horizontal line. Trick scores for contracted tricks go **below the line**. Everything else (overtricks, undertricks, slam bonuses, the insult) goes **above the line**.',
        },
        {
          kind: 'teach',
          title: 'Game can be built in pieces',
          body: 'In rubber bridge, a game is 100 or more **below the line**, and it can be built over several deals. Make 2♥ (60), then later 2♦ (40): 100, game.',
        },
        {
          kind: 'teach',
          title: 'A game wipes the slate',
          body: 'When either side completes a game, a line is drawn and both sides start the next game from zero. Any partscore the other side had still counts in their total, but no longer helps toward game.',
        },
        {
          kind: 'teach',
          title: 'The rubber',
          body: 'A **rubber** goes to the first side to win two games. The bonus is **700** if you win two games to none, **500** if two games to one.\nA side that has won one game is vulnerable for the rest of the rubber.',
        },
        {
          kind: 'teach',
          title: 'Honors',
          body: 'Rubber bridge also pays for **honors**: 100 if one hand holds four of the five top trumps (A K Q J 10), 150 for all five, or 150 for all four aces in notrump. Honors count for whoever holds them, even a defender, and even if the contract fails. Duplicate has no honors bonus.',
        },
        {
          kind: 'teach',
          title: 'Chicago',
          body: "**Chicago** is a four-deal game with fixed vulnerability, commonly:\n- Deal 1: nobody vulnerable\n- Deals 2 and 3: dealer's side vulnerable\n- Deal 4: both vulnerable\nGames earn 300 or 500 at once, like duplicate. House rules vary a little (for example on partscores), so agree before you start.",
        },
        {
          kind: 'teach',
          title: 'The luck problem',
          body: 'In rubber and Chicago, whoever gets the good cards usually wins, however well the other pair plays. Duplicate was invented to fix exactly that. Next lesson.',
        },
        {
          kind: 'truefalse',
          statement: 'In rubber bridge, making 2♠ and later 1NT adds up to a game.',
          answer: true,
          explain: '60 + 40 = 100 below the line. In duplicate, each deal stands alone, but rubber bridge lets partscores accumulate.',
        },
        {
          kind: 'mcq',
          prompt: 'You have 60 below the line. The opponents bid and make 4♥. What happens to your 60?',
          choices: [
            'It still counts toward your next game',
            'It stays in your total but no longer counts toward game',
            'It is erased entirely',
          ],
          answer: 1,
          explain: 'Their game ends the current game for everyone. Your 60 remains part of your total points but you start the next game from zero. "Erased" is too harsh; you keep the points.',
        },
        {
          kind: 'number',
          prompt: 'You win the rubber two games to one. What is the rubber bonus?',
          answer: 500,
          explain: 'Two games to one = 500. 700 is for a clean two games to none.',
        },
        {
          kind: 'number',
          prompt: "Chicago. It's deal 2 and your side dealt. You bid 4♠ and make exactly 10 tricks. What do you score?",
          answer: 620,
          explain: "620. On deals 2 and 3 the dealer's side is vulnerable, so you get 120 trick score plus the 500 vulnerable game bonus. 420 would be right on deal 1, when nobody is vulnerable.",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u11-duplicate',
      title: 'Duplicate: Matchpoints and IMPs',
      summary: 'Why duplicate exists, and how the two scoring methods change your strategy.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Taking the luck out',
          body: 'In duplicate, every pair plays the same deals. You are compared only with others who held exactly your cards. A bad hand played well can win; a great hand played badly can lose.',
        },
        {
          kind: 'teach',
          title: 'Boards',
          body: 'Each deal sits in a **board**, a tray with four pockets. After play, each player puts their own 13 cards back in their pocket, and the board moves to the next table. Dealer and vulnerability are printed on it.',
        },
        {
          kind: 'teach',
          title: 'Each board stands alone',
          body: 'There is no carrying a partscore to the next deal. Every board is scored on its own with the bonuses you already know: 50 for a partscore, 300 or 500 for a game, plus slam bonuses.',
        },
        {
          kind: 'teach',
          title: 'Matchpoints',
          body: 'At **matchpoints** (pairs games), your score on a board is compared with every other pair sitting your direction. You get **1** point for each pair you beat and **½** for each tie.',
        },
        {
          kind: 'teach',
          title: 'Matchpoint strategy',
          body: 'Because it counts how often you win, not by how much, every 10 points matters. Overtricks count. 3NT making 10 tricks (430) beats 4♥ making 10 (420). Pairs players take small risks for an extra trick.',
        },
        {
          kind: 'teach',
          title: 'IMPs',
          body: "At **IMPs** (team games), your team has a pair at each of two tables. Your result is compared with your teammates' on the same board, and the point difference is converted to **International Match Points** on a sliding scale.",
        },
        {
          kind: 'teach',
          title: 'The IMP scale squashes big numbers',
          body: '- 20 to 40 points = 1 IMP\n- 220 to 260 = 6 IMPs\n- 430 to 490 = 10 IMPs\n- 1500 to 1740 = 17 IMPs\nAn overtrick (30 points) is worth 1 IMP. A missed vulnerable game is worth about 10.',
        },
        {
          kind: 'teach',
          title: 'IMP strategy',
          body: '- Make your contract first; overtricks are worth almost nothing.\n- Bid vulnerable games aggressively: making gains about 10 IMPs, failing loses about 6.\n- Avoid risky penalty doubles of partscores that could turn into games.',
        },
        {
          kind: 'mcq',
          prompt: 'Duplicate. The last trick has just been played on a board. What do you do with your 13 cards?',
          choices: [
            'Toss them into the middle so they can be shuffled',
            'Hand them to the opponents to check',
            'Keep them in front of you, then put them back in your pocket of the board, unshuffled',
          ],
          answer: 2,
          explain: 'Back in your own pocket, unshuffled. Other tables will play exactly the same deal, so it has to stay intact. Keeping your played cards in front of you (not in the middle) is what makes that possible.',
        },
        {
          kind: 'number',
          prompt: 'A board is played five times. Your N-S score is +420. The other four N-S pairs scored +450, +400, +170 and +140. How many matchpoints do you earn?',
          answer: 3,
          explain: 'You beat +400, +170 and +140: 3 matchpoints (out of a possible 4). The +450 pair beat you. Margins do not matter: beating +400 by 20 counts the same as beating +140 by 280. Had another pair also scored +420, that tie would have earned you ½.',
        },
        {
          kind: 'mcq',
          prompt: 'Matchpoints, not vulnerable. 4♠ and 3NT both look like making exactly 10 tricks. Which scores best?',
          choices: ['3NT (+430)', '4♠ (+420)', 'They score the same'],
          answer: 0,
          explain: '3NT with an overtrick = 100 + 300 + 30 = 430, beating 4♠ = 420. Ten points sounds trivial, but at matchpoints it beats every pair in 4♠. (The major is still often safer; this is a real judgment call.)',
        },
        {
          kind: 'number',
          prompt: 'Not vulnerable. Your teammates bid and make 4♥: +420. At your table, the opponents hold the same cards, stop in 3♥ and take 10 tricks: +170 to them. By how many points does your team come out ahead?',
          answer: 250,
          explain: "+420 at one table, -170 at yours: net 250, which is 6 IMPs. If you said 590, you added the opponents' score instead of subtracting it.",
        },
        {
          kind: 'mcq',
          prompt: 'IMPs. You are in 4♠. A safety play guarantees 10 tricks but gives up the chance of 11. Do you take it?',
          choices: [
            'No, always play for the maximum',
            'Yes, securing the game matters far more than 1 IMP',
            'Only when vulnerable',
          ],
          answer: 1,
          explain: 'At IMPs an overtrick is about 1 IMP; going down in a game costs 10 or more. Take the safety play. "Play for the maximum" is closer to matchpoint thinking.',
        },
        { kind: 'drill', drill: 'score', count: 4 },
      ],
    },
    // ------------------------------------------------------------------
    {
      id: 'u11-strategy',
      title: 'Scoring Strategy',
      summary: 'How vulnerability and the form of scoring change your bidding decisions.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Same cards, different best bid',
          body: "Hold the same hand at a team match and at a pairs game, and the winning call can be different. The scoring decides what you're risking and what you stand to gain. This lesson turns those numbers into simple habits.",
        },
        {
          kind: 'teach',
          title: 'Vulnerable games at IMPs',
          body: "Teams, vulnerable. Bid 4♠ and make it: +620, against +170 if your teammates stopped in 3♠. That's about **10 IMPs** won. Go down one: -100, against +140: about **6 IMPs** lost. Risking 6 to win 10 means a vulnerable game is worth bidding if it makes more than about **3 times in 8**.",
          tip: 'Teams, vulnerable: bid the close games.',
        },
        {
          kind: 'teach',
          title: 'Not vulnerable: closer to even',
          body: "Not vulnerable, making 4♠ gains about 6 IMPs (+420 against +170) and going down one loses about 5 (-50 against +140). Nearly even money, so bid non-vulnerable games that are about 50-50 or better, and don't stretch for the thin ones.",
        },
        {
          kind: 'bid',
          prompt: 'Teams (IMPs), your side vulnerable. Partner opened 1♠, you raised to 2♠, and partner invited with 3♠. Your call?',
          hand: 'Q84.K73.J962.K53',
          auction: { dealer: 'N', calls: ['1S', 'P', '2S', 'P', '3S', 'P', '?'] },
          answer: '4S',
          explain: "4♠. 9 HCP is the upper half of your 6-10 raise, so accept. Vulnerable at IMPs, a game that makes even 40% of the time is worth bidding: you win about 10 IMPs when it makes and lose about 6 when it doesn't. Passing plays for the small plus.",
        },
        {
          kind: 'teach',
          title: 'Matchpoints: how often, not how much',
          body: "At pairs you're ranked against everyone else on each board, so beating the field by 10 points is as good as beating it by 1000. Two habits follow: overtricks matter, and the highest-scoring strain matters (3NT making 10 tricks, 430, beats 4♥ making 10, 420).",
        },
        {
          kind: 'teach',
          title: 'Fight for the partscores',
          body: "Most boards are partscores, and at matchpoints each one counts as much as a slam. Don't sell out cheaply when your side has a fit: -50 or -100 beats letting them score 110. At IMPs those small differences are worth a single IMP or less, so there you can afford to be more cautious.",
        },
        {
          kind: 'bid',
          prompt: 'Matchpoints, neither side vulnerable. LHO opened 1♦, partner overcalled 1♥, and RHO raised to 2♦. Your call?',
          hand: 'Q73.K84.J952.Q63',
          auction: { dealer: 'W', calls: ['1D', '1H', '2D', '?'] },
          answer: '2H',
          explain: "2♥. 8 HCP and three hearts: raise and fight for the partscore. If both sides can make eight tricks, the pair that plays it scores +110. Passing hands the opponents that score without a fight.",
        },
        {
          kind: 'teach',
          title: 'Doubling for 200',
          body: "At matchpoints, say you could make 3♥ for +140 and the opponents, vulnerable, push on to 3♠. Down one undoubled gives you only +100, less than your partscore. **Doubled**, down one vulnerable is +200, which beats it. So pairs players double vulnerable opponents in partscore battles more often. At IMPs that gains very little and risks a lot if they make it doubled.",
        },
        {
          kind: 'teach',
          title: 'Vulnerability sets your nerve',
          body: "- **Favorable** (you not vulnerable, they are): preempt and sacrifice freely. Three down doubled costs 500, less than their vulnerable game.\n- **Unfavorable** (you vulnerable, they not): take care. Two down doubled costs 500, more than their partscore or even their non-vulnerable game (420).",
        },
        {
          kind: 'mcq',
          prompt: 'Teams (IMPs), vulnerable. You judge that a close game will make about 40% of the time. Should you bid it?',
          choices: [
            'No: under 50% is always a losing bet',
            'Yes: you win about 10 IMPs when it makes and lose about 6 when it fails',
            'Only if you would also bid it at matchpoints',
          ],
          answer: 1,
          explain: "Yes. Vulnerable at IMPs, winning about 10 against losing about 6 means a game better than roughly 3 in 8 is worth bidding. 50% is the break-even only when the gain and loss are about equal, which is closer to the non-vulnerable case.",
        },
        {
          kind: 'mcq',
          prompt: 'Matchpoints. You could make 3♥ for +140. The opponents, vulnerable, compete to 3♠, and you are confident it goes down exactly one. What is your best call?',
          choices: ['Pass, for +100', 'Bid 4♥', 'Double, for +200'],
          answer: 2,
          explain: "Double. Down one doubled vulnerable is +200, beating the +140 you'd score in 3♥. Passing takes only +100, less than your own partscore, and 4♥ needs a trick you don't expect to have.",
        },
        {
          kind: 'number',
          prompt: 'You are vulnerable. You compete to 3♦, get doubled and go down two. How many points do you lose?',
          answer: 500,
          explain: "200 for the first undertrick doubled vulnerable, plus 300 for the second: 500. That's more than the 110 or 140 the opponents would have scored, which is why you take care at unfavorable vulnerability. 300 would be the non-vulnerable price.",
        },
        {
          kind: 'truefalse',
          statement: 'At IMPs, an overtrick is worth fighting for even if it puts your contract at some risk.',
          answer: false,
          explain: "False. An overtrick is worth about 1 IMP, while going down in a game can cost 10 or more. At IMPs, make your contract first. At matchpoints the answer can be different, because there every 10 points can change your ranking.",
        },
      ],
    },
  ],
};
