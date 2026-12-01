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
      id: 'u11-trick-score',
      title: 'Trick Score',
      summary: 'What each trick is worth, and why majors and notrump are prized.',
      core: true,
      steps: [
        {
          kind: 'teach',
          title: 'Every bid is a scoring decision',
          body: 'Why stretch to 4♥ instead of stopping in 3♥? Why prefer hearts to diamonds when both fit? The answers live on the scoresheet.\nOnce the numbers make sense, a lot of bidding advice stops being rules to memorize and starts being common sense.',
        },
        {
          kind: 'teach',
          title: 'Only tricks over book count',
          body: "Declarer's first six tricks are the **book** and score nothing. Points come from the tricks you contracted for beyond those six.\nSo 4♥ promises 10 tricks, and its trick score counts 4 of them.",
        },
        {
          kind: 'teach',
          title: 'Minors 20, majors 30',
          body: "Each contracted trick in ♣ or ♦ scores **20**. Each one in ♥ or ♠ scores **30**.\nThat's the real reason hearts and spades are called the majors: they are simply worth more per trick.",
        },
        {
          kind: 'teach',
          title: 'Notrump: 40, then 30',
          body: 'Notrump is the odd one. The first trick over book is worth **40**, and every trick after that is worth 30.\nSo 1NT = 40, 2NT = 70, 3NT = 100.',
          tip: 'Notrump = a major, plus a 10-point head start.',
        },
        {
          kind: 'teach',
          title: 'The magic number: 100',
          body: 'A contract whose trick score reaches **100** or more is a **game**. Anything less is a **partscore**.\n- 3NT = 100\n- 4♥ or 4♠ = 120\n- 5♣ or 5♦ = 100',
          tip: 'The five game contracts to know cold: 3NT, 4♥, 4♠, 5♣, 5♦.',
        },
        {
          kind: 'teach',
          title: 'Overtricks',
          body: "Tricks beyond your contract are **overtricks**. Each scores at the strain's rate: 20 in a minor, 30 in a major or notrump.\nBut overtricks never count toward game. Only the tricks you bid do.",
        },
        {
          kind: 'number',
          prompt: 'You bid 3♦ and make exactly 9 tricks. What is the trick score (before any bonus)?',
          answer: 60,
          explain: 'Three contracted tricks in diamonds at 20 each: 3 x 20 = 60. If you said 90, you priced diamonds like a major (30 a trick).',
        },
        {
          kind: 'number',
          prompt: 'What is the trick score for 3NT bid and made?',
          answer: 100,
          explain: '40 for the first trick plus 30 + 30 for the next two = 100. The tempting 90 (3 x 30) forgets the extra 10 on the first notrump trick, and that 10 is exactly what lifts 3NT to game.',
        },
        {
          kind: 'truefalse',
          statement: '4♦ is a game contract.',
          answer: false,
          explain: '4♦ scores 4 x 20 = 80, short of 100. A minor needs the five level (5♦ = 100). It is tempting to think "four of anything" is game because 4♥ and 4♠ are, but minors are worth less per trick.',
        },
        {
          kind: 'number',
          prompt: 'You bid 2♥ and take 10 tricks. What is the trick score for the contract itself, not counting the overtricks?',
          answer: 60,
          explain: '2♥ contracts for 2 tricks: 2 x 30 = 60. The two extra tricks are overtricks worth another 60, but they do not turn 2♥ into a game. 120 is what you would get for bidding 4♥.',
        },
        {
          kind: 'mcq',
          prompt: 'Both 4♥ and 5♦ look makeable. Why do players usually prefer 4♥?',
          choices: [
            'Diamonds can never score a game',
            '4♥ needs one fewer trick and is still a game',
            'Five of a minor scores less than a partscore',
          ],
          answer: 1,
          explain: '4♥ (120) and 5♦ (100) are both games, but 4♥ needs 10 tricks while 5♦ needs 11. Diamonds can make game, so the first choice is wrong; it just costs an extra trick.',
        },
        { kind: 'drill', drill: 'tricksNeeded', count: 3 },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u11-bonuses',
      title: 'Bonuses and Vulnerability',
      summary: 'Partscore and game bonuses, and how vulnerability raises the stakes.',
      core: true,
      steps: [
        {
          kind: 'teach',
          title: 'The other half of the score',
          body: 'Trick score is only half the story. In duplicate, every contract you make earns a **bonus** on top, and the size of that bonus is why players fight so hard to bid games.',
        },
        {
          kind: 'teach',
          title: 'Partscore bonus: 50',
          body: 'Make a contract that is not a game and you get a flat **50** bonus.\n2♠ bid and made: 60 + 50 = 110.',
        },
        {
          kind: 'teach',
          title: 'Vulnerability',
          body: 'On each deal, each side is either **vulnerable** or **not vulnerable**. In duplicate the board tells you: the vulnerable side is marked in red.\nVulnerability raises both the rewards (game and slam bonuses) and the cost of going down.',
        },
        {
          kind: 'teach',
          title: 'Game bonus: 300 or 500',
          body: 'Make a game and the bonus is **300** not vulnerable, **500** vulnerable. It replaces the 50 partscore bonus.\n4♠ not vulnerable: 120 + 300 = 420.',
        },
        {
          kind: 'teach',
          title: 'Why games matter so much',
          body: 'Vulnerable, 4♠ making 10 tricks scores 620. Stop in 3♠ and take the same 10 tricks: 90 + 50 + 30 = 170.\nSame cards, same tricks, 450 points apart. That gap is why you push to game when the values are there.',
        },
        {
          kind: 'teach',
          title: 'Nine tricks beat eleven',
          body: '5♣ and 3NT both score 400 not vulnerable (600 vulnerable). But 3NT needs only 9 tricks and 5♣ needs 11.\nThat is why, with a minor-suit fit, good players look for 3NT first.',
        },
        {
          kind: 'number',
          prompt: '1NT bid and made exactly. What is the total score?',
          answer: 90,
          explain: 'Trick score 40 plus the partscore bonus 50 = 90. If you said 40, you forgot the bonus that every made partscore earns.',
        },
        {
          kind: 'number',
          prompt: '4♥ not vulnerable, made exactly. What is the score?',
          answer: 420,
          explain: 'Trick score 4 x 30 = 120, plus the non-vulnerable game bonus 300 = 420. Adding 500 (the vulnerable bonus) would give 620, the right answer only when vulnerable.',
        },
        {
          kind: 'number',
          prompt: '3NT vulnerable, made exactly. What is the score?',
          answer: 600,
          explain: 'Trick score 100 (40 + 30 + 30), plus the vulnerable game bonus 500 = 600. If you got 400, you used the non-vulnerable bonus.',
        },
        {
          kind: 'mcq',
          prompt: 'Not vulnerable, you play in 2♠ and take 10 tricks. What is your score?',
          choices: ['+170', '+420', '+120', '+110'],
          answer: 0,
          explain: 'Trick score 60 + partscore bonus 50 + two overtricks at 30 = 170. +420 is tempting because you took 10 tricks, but you only bid 2♠, so no game bonus.',
        },
        {
          kind: 'truefalse',
          statement: 'Vulnerable, you bid 3♦ and make an overtrick (10 tricks). You earn the 500 game bonus.',
          answer: false,
          explain: '3♦ is a partscore (60). The overtrick adds 20 but never counts toward game. Score: 60 + 50 + 20 = 130. Ten tricks feels like a lot, but bonuses depend on what you bid.',
        },
        {
          kind: 'number',
          prompt: '4♠ vulnerable, making 11 tricks. What is the score?',
          answer: 650,
          explain: '120 trick score + 500 vulnerable game bonus + one overtrick at 30 = 650. 620 forgets the overtrick; 450 uses the non-vulnerable bonus.',
        },
      ],
    },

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
          body: 'Bid 12 or 13 tricks and make them, and you collect the biggest bonuses in the game. This is why the slam unit worked so hard on finding them.',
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
      id: 'u11-going-down',
      title: 'Going Down',
      summary: 'What undertricks cost, and why competing for partscores is cheap.',
      core: true,
      steps: [
        {
          kind: 'teach',
          title: 'Nobody makes everything',
          body: "You won't make every contract. The good news: undoubled undertricks are cheap. Knowing exactly how cheap tells you when it pays to compete instead of letting the opponents play.",
        },
        {
          kind: 'teach',
          title: 'Undertricks',
          body: 'Each trick declarer falls short is an **undertrick**. Declarer scores nothing for the contract; instead the defenders score for every undertrick.',
        },
        {
          kind: 'teach',
          title: '50 or 100 each',
          body: 'Undoubled, each undertrick costs **50** not vulnerable or **100** vulnerable.\nThe size of the contract does not matter: 7NT down one costs the same as 1♣ down one.',
        },
        {
          kind: 'teach',
          title: 'Plus and minus',
          body: 'Scores are written from your side: plus for you, minus for them. If you go down one vulnerable, you write -100 and the defenders write +100.',
        },
        {
          kind: 'teach',
          title: 'Why competing is cheap',
          body: 'Suppose the opponents can make 2♥: +110 to them. You bid 3♣ and go down one not vulnerable: -50. Down two: -100. Both are better than letting them score 110.\nThat arithmetic is why good players fight for partscores.',
        },
        {
          kind: 'teach',
          title: 'The catch: doubles',
          body: 'All of this assumes nobody doubles. Opponents who sense a bad contract can double, and then undertricks get expensive fast. The Doubled and Redoubled lesson covers that.',
        },
        {
          kind: 'number',
          prompt: '4♠ not vulnerable, down 2, undoubled. How many points do the defenders score?',
          answer: 100,
          explain: '2 undertricks x 50 = 100. 200 would be right if declarer were vulnerable.',
        },
        {
          kind: 'number',
          prompt: '3NT vulnerable, down 3, undoubled. How many points do the defenders score?',
          answer: 300,
          explain: '3 undertricks x 100 = 300. 150 would be the non-vulnerable price.',
        },
        {
          kind: 'mcq',
          prompt: 'The opponents would make 2♠ (+110 to them). You are vulnerable, bid 3♦, and go down one undoubled. Did competing pay?',
          choices: [
            'No, going down is always worse than defending',
            'It makes no difference',
            'Yes: -100 is better than -110',
          ],
          answer: 2,
          explain: 'You lost 100 instead of 110, a small win. "Going down is always worse" ignores what the opponents would have scored. (At duplicate pairs even 10 points can decide a board.)',
        },
        {
          kind: 'number',
          prompt: '6♥ vulnerable, down 1, undoubled. How many points do the defenders score?',
          answer: 100,
          explain: 'One undertrick vulnerable = 100. There is no extra penalty for failing in a slam; the cost is losing the big bonus you would have earned in game.',
        },
        {
          kind: 'mcq',
          prompt: '4♥ not vulnerable, down 3, undoubled. Declarer scores:',
          choices: ['-300', '-150', '-450', '-50'],
          answer: 1,
          explain: '3 x 50 = 150, written -150 for declarer. -300 is the vulnerable price.',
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
          body: "When the opponents reach a contract you expect to beat, a double can say: \"I'll take the money.\" This is a **penalty double**. (Low-level doubles of an opening bid are takeout doubles, as you saw in the competitive unit. Here we mean doubles of a final contract.)",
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
  ],
};
