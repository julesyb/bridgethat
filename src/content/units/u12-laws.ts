import type { Unit } from '../types';

export const unit: Unit = {
  id: 'u12',
  number: 12,
  title: 'Laws and Etiquette',
  subtitle: 'Playing fair, playing friendly',
  color: '#566573',
  lessons: [
    // ------------------------------------------------------------------
    {
      id: 'u12-table-manners',
      title: 'Table Manners',
      summary: 'Bidding boxes, steady tempo, the Stop card and calling the director.',
      core: true,
      steps: [
        {
          kind: 'teach',
          title: 'A rulebook and a culture',
          body: "Bridge has an official rulebook, the **Laws of Duplicate Bridge**, and a table culture. You don't need to memorize either to enjoy a club game. A few habits will make you a welcome opponent and partner anywhere.",
        },
        {
          kind: 'teach',
          title: 'The bidding box',
          body: "In most clubs you don't say your bids out loud. You take a card from a **bidding box** and place it on the table in front of you. The cards stay out until the auction ends, so anyone can review the bidding.",
        },
        {
          kind: 'teach',
          title: 'A placed call is made',
          body: "Once you've placed a bid card on the table and let go, the call is made. A genuine slip of the hand (you meant to pull 1♥ and grabbed 1♠) is different from a change of mind: say so at once and call the director.",
        },
        {
          kind: 'teach',
          title: 'Steady tempo',
          body: 'Try to call at an even pace. A long think followed by a pass tells partner you had a close decision, and partner is not allowed to use that. A steady rhythm protects you both.',
        },
        {
          kind: 'teach',
          title: 'The Stop card',
          body: "Many clubs expect you to show the **Stop** card from the bidding box before a jump bid (one that skips a level). The next player then waits about 10 seconds before calling, whether or not they have a problem. That way nobody's pause gives anything away. Local practice varies, so follow your club.",
        },
        {
          kind: 'teach',
          title: 'The director',
          body: 'Every club game has a **director** who knows the Laws. When something irregular happens (a bid out of turn, a lead from the wrong hand), anyone at the table may say "Director, please." It is not an accusation; it is how the game is meant to work.',
        },
        {
          kind: 'teach',
          title: 'Let the director fix it',
          body: "Players should not make up their own rulings, even friendly ones. \"Oh, just take it back\" can cost either side rights they didn't know they had. The director knows the options and explains them.",
        },
        {
          kind: 'teach',
          title: 'Everyday courtesy',
          body: "- Greet the opponents; keep chat light during play.\n- Never criticize partner at the table. Save the discussion for later, and make it kind.\n- Don't pull a card from your hand before it's your turn; it can tell everyone something.\n- Don't discuss a hand where players at other tables might hear.",
        },
        {
          kind: 'mcq',
          prompt: 'You place the 2♥ card on the table and let go. A second later you decide 3♥ would have been better. Nobody has called yet. What now?',
          choices: [
            'Swap it for 3♥: nobody has called yet',
            'Ask the opponents if they mind',
            'Leave it: 2♥ is your call',
          ],
          answer: 2,
          explain: "2♥ stands. A change of mind is not allowed once the card is placed. Only a genuine slip of the hand (you meant to pull a different card) can be fixed, and then you call the director at once. \"Nobody has called yet\" sounds fair, but it isn't the test.",
        },
        {
          kind: 'mcq',
          prompt: 'Your right-hand opponent shows the Stop card and jumps to 3♠. You have an obvious pass. What should you do?',
          choices: ['Wait about 10 seconds, then pass', 'Pass at once to save time', 'Tell everyone you have nothing'],
          answer: 0,
          explain: 'Wait about 10 seconds even with an easy hand. If you only wait when you have a problem, your pause becomes a signal to partner. Passing at once is the tempting shortcut, and it gives information away.',
        },
        {
          kind: 'mcq',
          prompt: 'Partner misdefended and it cost you a top. Best move?',
          choices: [
            'Explain the error right now so they learn',
            'Say nothing now; talk it over kindly after the session',
            'Sigh loudly, then play on',
          ],
          answer: 1,
          explain: 'A post-mortem mid-session rattles partner and makes the next board worse. Discuss it later, kindly. Explaining "right now" feels helpful but rarely is.',
        },
        {
          kind: 'mcq',
          prompt: 'An opponent leads when it was not their turn. What do you do?',
          choices: ['Tell them to pick it up', 'Call the director', 'Ignore it and play on'],
          answer: 1,
          explain: 'Call the director, who will explain your options (you may have a choice that helps your side). "Pick it up" is friendly but gives away those options, and may not be what the Laws allow.',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u12-alerts',
      title: 'Alerts and Full Disclosure',
      summary: 'Alerts, announcements, explaining agreements and convention cards.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'No secret codes',
          body: 'Bridge has no secret codes. The opponents are entitled to know what your bids mean by agreement. Alerts, announcements and convention cards are how you tell them.',
        },
        {
          kind: 'teach',
          title: 'Full disclosure',
          body: "**Full disclosure** means your partnership agreements belong to everyone at the table. If partner's bid has an unusual meaning, the opponents must be able to find out.",
        },
        {
          kind: 'teach',
          title: 'Alerting',
          body: 'When partner makes a call with a special meaning (often an artificial one), you **alert**: say "Alert" and tap the Alert card in the bidding box. The opponents can then ask what it means at their turn.',
          tip: "At the club, you alert partner's calls, not your own.",
        },
        {
          kind: 'teach',
          title: 'Announcements',
          body: "Some very common treatments are **announced** instead of alerted. In ACBL clubs, for example, partner says \"Transfer\" after a Jacoby transfer, and states the range after a 1NT opening (\"15 to 17\"). Each country's regulations set the exact list.",
        },
        {
          kind: 'teach',
          title: 'How to ask',
          body: "Ask about calls at your own turn, and only when it matters to you. \"Please explain the auction\" is better than pointing at a single bid: asking about one bid can hint to partner what you're interested in.",
        },
        {
          kind: 'teach',
          title: 'Explain the agreement, not the hand',
          body: 'When asked, describe your **agreement** ("it shows hearts and a minor"), not what you guess partner holds. If you have no agreement, say so. Never invent one on the spot.',
        },
        {
          kind: 'teach',
          title: "When partner's explanation was wrong",
          body: "If partner misexplains YOUR call, you can't fix it with a look or a comment during the auction.\n- If your side will declare: call the director at the end of the auction, before the opening lead.\n- If your side will defend: wait until the play is over, then call the director.",
        },
        {
          kind: 'teach',
          title: 'The convention card',
          body: 'Each pair should have a filled-out **convention card** listing your methods: notrump range, conventions, leads and signals. Opponents may look at it at their turn. Fill it out together and keep it current.',
        },
        {
          kind: 'mcq',
          prompt: 'You open 1♠ and partner bids 2NT, Jacoby (an artificial forcing raise). Who alerts it?',
          choices: [
            'You do: say "Alert" and tap the Alert card',
            'Partner does, as the bid is made',
            'Nobody: it is a well-known convention',
          ],
          answer: 0,
          explain: "You do. At the club, the partner of the bidder alerts, which also shows that you understood the bid. Alerting your own bid is the online habit, and \"well known\" doesn't excuse it: the opponents may not play it.",
        },
        {
          kind: 'mcq',
          prompt: 'In an ACBL club, partner opens 1NT and you bid 2♥, a Jacoby transfer to spades. What does partner say?',
          choices: ['Nothing', '"Transfer"', '"Alert, spades"'],
          answer: 1,
          explain: 'Jacoby transfers are announced with the word "Transfer". Saying nothing would leave the opponents thinking 2♥ is natural; "Alert" is used for other special calls.',
        },
        {
          kind: 'mcq',
          prompt: "The opponents ask about partner's 3♦. You're not sure you have an agreement. Best answer?",
          choices: ['Guess what partner probably means', 'Refuse to answer', '"We have no agreement about this"'],
          answer: 2,
          explain: 'If there is no agreement, say so. A confident guess can mislead the opponents, which is exactly what full disclosure forbids. Refusing to answer is never allowed.',
        },
        {
          kind: 'mcq',
          prompt: 'Partner told the opponents your 2♦ showed diamonds, but your agreement is that it was a transfer to hearts. The auction ends and your side will defend. When do you put it right?',
          choices: [
            'Right away, during the auction',
            'After the auction, before the opening lead',
            'After the play ends: then call the director',
          ],
          answer: 2,
          explain: "A defender waits until the play is over, then calls the director. Correcting it earlier would tell partner about your hand while you're defending. Before the opening lead is the timing when your side will declare.",
        },
        {
          kind: 'mcq',
          prompt: "Which of these is a legitimate source of information about the opponents' methods?",
          choices: ["Partner's raised eyebrow", 'Their convention card', 'How long their bid took'],
          answer: 1,
          explain: "The convention card is there to be read. Partner's eyebrow and the opponents' tempo are not things you may base decisions on (more in the lesson on unauthorized information).",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u12-irregular-calls',
      title: 'Insufficient Bids and Calls Out of Turn',
      summary: 'What happens when someone bids too low or bids at the wrong time.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Everyone slips',
          body: 'Everyone pulls the wrong card or calls at the wrong moment eventually. The Laws (the 2017 Laws of Duplicate Bridge) have a remedy for each slip, aimed at restoring fairness rather than punishing honest mistakes.',
        },
        {
          kind: 'teach',
          title: 'Insufficient bids',
          body: 'An **insufficient bid** is one that is not higher than the last bid. Here East opened 1♠ and South, not noticing, bid 1♥.',
          auction: { dealer: 'E', calls: ['1S', '1H'] },
        },
        {
          kind: 'teach',
          title: 'Option 1: accept it',
          body: "First, the director asks the player on the offender's left whether they want to **accept** the insufficient bid. If they do, it stands and the auction simply continues.",
        },
        {
          kind: 'teach',
          title: 'Option 2: correct it',
          body: 'If it is not accepted, the offender replaces it. If they can bid the same suit at the lowest legal level (1♥ becomes 2♥) and neither bid was artificial, or can make another call with the same meaning, the auction usually continues with no further rectification.',
        },
        {
          kind: 'teach',
          title: 'Otherwise, partner is silenced',
          body: "If the replacement doesn't meet those conditions, the offender's partner usually has to pass for the rest of the auction, and there may be lead restrictions later. The details depend on the calls involved, so the director will rule.",
        },
        {
          kind: 'teach',
          title: 'Calls out of turn',
          body: "A **call out of turn** is bidding, passing or doubling when it is someone else's turn. Again, the player on the offender's left may usually accept it, and then the auction continues from there.",
        },
        {
          kind: 'teach',
          title: 'Typical outcomes',
          body: '- A pass out of turn usually means the offender must pass at their next turn.\n- A bid out of turn can cost more: unless the offender can repeat it or make a comparable call, partner may have to pass, for one turn or for the whole auction.\nThe director explains which applies.',
        },
        {
          kind: 'teach',
          title: 'Comparable calls',
          body: 'The 2017 Laws try to keep the auction normal where possible. If the replacement call has the same meaning as the cancelled one (or a more precise subset of it), it is a **comparable call** and partner is not barred. The director can still adjust the score if the other side was damaged.',
        },
        {
          kind: 'mcq',
          prompt: "You bid 1♥ over East's 1♠ without noticing. The director is called and West declines to accept it. You replace it with a natural 2♥. What usually happens?",
          choices: [
            'Partner must pass for the rest of the auction',
            'The auction continues normally',
            'The board is thrown out',
          ],
          answer: 1,
          explain: 'Same suit, lowest legal level, both natural: the auction continues with no further rectification (though the director can adjust the score later if the other side was damaged). Barring partner applies when the correction changes the meaning.',
        },
        {
          kind: 'mcq',
          prompt: 'East opened 1♠ and you bid 1♥. A moment later you realize the bid is insufficient. What do you do?',
          choices: ['Call the director', 'Quietly change it to 2♥', 'Say nothing and hope it is accepted'],
          answer: 0,
          explain: "Call the director, even though it was your slip. The director explains everyone's options, including West's right to accept 1♥. Changing it yourself can limit your own choices, and staying quiet just leaves the problem for later.",
        },
        {
          kind: 'mcq',
          prompt: "Before anyone has called, your left-hand opponent passes out of turn. You don't accept it. What usually happens?",
          choices: [
            'They are removed from the auction for good',
            'Nothing at all',
            'They must pass at their next turn',
          ],
          answer: 2,
          explain: 'A pass out of turn before anyone has bid usually costs the offender their next turn: they must pass when it comes round. Being barred for the whole auction is a bigger remedy, used in other situations.',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u12-lead-out-of-turn',
      title: 'Leads Out of Turn and Penalty Cards',
      summary: "Wrong leader, exposed cards, and declarer's options.",
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'The wrong hand leads',
          body: "The opening lead comes from declarer's left. Leading from the wrong seat, or dropping a card face up, happens in every club. Here's what follows.",
        },
        {
          kind: 'teach',
          title: 'Lead face down',
          body: "In most clubs the opening lead is placed face down first. That gives partner a moment to say \"It's not your lead\" before any card is seen, and gives everyone a chance to ask questions about the auction.",
        },
        {
          kind: 'teach',
          title: "Declarer's choice",
          body: 'If a defender leads out of turn, declarer chooses: **accept** the lead and play on, or require the correct defender to lead.',
        },
        {
          kind: 'teach',
          title: 'A twist on the opening lead',
          body: 'If the opening lead is faced out of turn, declarer may accept it and even spread their own hand as dummy, so that partner becomes declarer. That can help when the lead comes through the hand you would rather have play second.',
        },
        {
          kind: 'teach',
          title: 'Penalty cards',
          body: 'If declarer asks for the lead from the correct defender, the card wrongly led stays face up on the table as a **penalty card**. The same applies when a defender exposes a card in other ways during play.',
        },
        {
          kind: 'teach',
          title: 'Major and minor',
          body: "- A **major penalty card**: any honour (A, K, Q, J, 10), or any card exposed deliberately (like a lead out of turn). It must be played at the first legal opportunity, and declarer may restrict partner's lead.\n- A **minor penalty card**: a single small card exposed by accident, such as one dropped. Gentler restrictions apply.",
        },
        {
          kind: 'teach',
          title: 'Lead restrictions',
          body: "When the offender's partner next gets the lead, declarer may be allowed to require or forbid a lead of the penalty card's suit. The exact choices depend on the case, so the director will spell them out.",
        },
        {
          kind: 'teach',
          title: 'Always call the director',
          body: 'Lead restrictions and possible score adjustments depend on exactly what happened. Call the director, listen to your options, then choose.',
        },
        {
          kind: 'mcq',
          prompt: "You're declarer. East, not West, faces the ♠K as the opening lead. What can you do?",
          choices: [
            'Make East pick it up and let West lead anything',
            'Accept the lead (you may even put your hand down as dummy), or have West lead, leaving the ♠K face up as a penalty card',
            'Insist the board is redealt',
          ],
          answer: 1,
          explain: 'Those are your choices: accept it, or require the correct lead with the ♠K left as a penalty card. Simply picking it up throws away your options, and nobody redeals. Call the director so you hear them all.',
        },
        {
          kind: 'truefalse',
          statement: "A defender drops the ♠Q face up by accident. Because it was an accident, it's a minor penalty card.",
          answer: false,
          explain: 'Any honour is a major penalty card, accident or not. Only a small card (9 or lower) exposed accidentally is minor.',
        },
        {
          kind: 'truefalse',
          statement: 'If declarer drops a card face up, it becomes a penalty card.',
          answer: false,
          explain: "Declarer's exposed cards are never penalty cards. Declarer just picks it up and carries on.",
        },
        {
          kind: 'mcq',
          prompt: 'You are defending and accidentally drop the ♦K face up. What happens?',
          choices: ['Pick it up, no harm done', 'The board is redealt', 'It becomes a major penalty card'],
          answer: 2,
          explain: "A king is an honour, so it is a major penalty card even though it was dropped by accident. You will have to play it at your first legal opportunity, and declarer may get lead options. \"No harm done\" applies only to declarer's cards.",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u12-revokes',
      title: 'Revokes',
      summary: 'Failing to follow suit: when it becomes established and how tricks are adjusted.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'The famous irregularity',
          body: 'You must follow suit if you can. Failing to do so is a **revoke**. Nearly always it is an innocent mistake (a card hiding behind another), and the Laws mainly give the tricks back.',
        },
        {
          kind: 'teach',
          title: 'What counts as a revoke',
          body: 'If a heart is led and you have a heart, you must play one. Playing a spade or a club instead, while holding a heart, is a revoke.',
        },
        {
          kind: 'teach',
          title: 'The safety-net question',
          body: 'When a player shows out (plays a different suit), their partner may ask "No hearts, partner?" Declarer may ask a defender, and dummy may ask declarer. These questions exist to prevent revokes, so ask freely.',
        },
        {
          kind: 'teach',
          title: 'Caught in time',
          body: 'If a revoke is noticed before it is **established**, it must be corrected: the player replaces the card with one of the right suit. If a defender revoked, the withdrawn card becomes a penalty card. Players who played after the revoke may change their cards.',
        },
        {
          kind: 'teach',
          title: 'Established',
          body: 'A revoke becomes **established** once the offender or their partner plays to the next trick (or makes a claim or concession). From then on it stands, and any trick adjustment is made after play ends.',
        },
        {
          kind: 'teach',
          title: 'The usual adjustment',
          body: '- If the revoker won the revoke trick: that trick, plus one more trick the revoking side won later, go to the other side.\n- If the revoker did not win the revoke trick, but their side won that trick or a later one: one trick goes to the other side.',
        },
        {
          kind: 'teach',
          title: 'Equity comes first',
          body: "If the standard transfer doesn't make the other side whole (the revoke cost them more tricks than were transferred), the director adjusts the score to what would likely have happened without the revoke.",
        },
        {
          kind: 'teach',
          title: 'Keep your tricks in order',
          body: 'Turn your played cards face down in front of you in order, pointing toward the side that won each trick. If a revoke is claimed, the director can then reconstruct the play.',
        },
        {
          kind: 'mcq',
          prompt: 'Declarer leads a heart and partner throws a club. Before partner plays to the next trick, he notices he had a heart after all. What happens?',
          choices: [
            'Nothing can be done: the card is played',
            'The revoke is established, so two tricks are transferred',
            "It isn't established yet: partner must play a heart, and the club becomes a penalty card",
          ],
          answer: 2,
          explain: "Not established yet, so it must be corrected: partner follows with a heart, and because he's a defender the club stays face up as a penalty card. It only becomes established once partner (or you) plays to the next trick. Call the director to sort out the details.",
        },
        {
          kind: 'number',
          prompt: "Declarer in 4♠ revokes, winning that trick by ruffing, and declarer's side wins other tricks later. Declarer finishes with 11 tricks. After the usual adjustment, how many tricks does declarer have?",
          answer: 9,
          explain: 'Declarer won the revoke trick, so two tricks transfer: 11 - 2 = 9, down one. The tempting 10 transfers only one trick, which applies when the revoker did not win the revoke trick.',
        },
        {
          kind: 'mcq',
          prompt: "An opponent's revoke is noticed only after the last trick, with the cards still on the table. What do you do?",
          choices: ['Agree a trick between yourselves', 'Call the director', 'Nothing; it is too late'],
          answer: 1,
          explain: 'Call the director, who will check the facts and apply the adjustment. Settling it yourselves often gets it wrong, and it is not too late: established revokes are dealt with after play.',
        },
        {
          kind: 'mcq',
          prompt: "You're declarer. A heart is led and East plays a spade. What can you say?",
          choices: [
            '"No hearts?" It is allowed and helps prevent revokes',
            "Nothing: only East's partner may ask",
            'Call the director at once',
          ],
          answer: 0,
          explain: "Ask \"No hearts?\". Declarer may ask a defender, and the question exists to stop revokes before they happen. There's nothing for the director to do yet.",
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u12-claims',
      title: 'Claims and Concessions',
      summary: 'Saving time without starting arguments.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Why play out the obvious?',
          body: "When the rest of the tricks are clear, you don't have to play them out. You can **claim**. Done well, it saves time. Done sloppily, it starts arguments.",
        },
        {
          kind: 'teach',
          title: 'How to claim',
          body: "Face your cards and state how many tricks you will take and how: \"I'll draw the last trump, then all my clubs are good.\" Play stops.",
        },
        {
          kind: 'teach',
          title: 'Concessions',
          body: 'A **concession** is the reverse: agreeing to lose tricks ("You get one more trick"). Defenders can claim and concede too.',
        },
        {
          kind: 'teach',
          title: 'If an opponent disagrees',
          body: "If anyone disputes a claim, play stops and you call the director. Don't play it out to see who is right; the director rules.",
        },
        {
          kind: 'teach',
          title: 'Doubts go against the claimer',
          body: "The director settles doubtful points against the claimer. If you didn't mention an outstanding trump, the director may decide you could carelessly lose a trick to it, as long as that line would be careless rather than irrational.",
        },
        {
          kind: 'teach',
          title: 'Mistaken concessions',
          body: 'A concession can be cancelled in some cases: if you conceded a trick your side had already won, or one that could not be lost by any normal play, the director gives it back.',
        },
        {
          kind: 'teach',
          title: 'Claiming well',
          body: "- Claim when it's genuinely clear.\n- State your line, and mention any trump still out.\n- If you're not sure, play on.",
        },
        {
          kind: 'mcq',
          prompt: 'Spades are trumps. You have four cards left: the ♠A and three winning clubs. East still has one trump. How do you claim?',
          choices: [
            "Face your cards and say: \"I'll draw the last trump with the ♠A, then my clubs are good.\"",
            'Say "The rest are mine" and face your cards',
            'Just face your cards',
          ],
          answer: 0,
          explain: "State the line, and mention the trump that's still out. Then nobody can argue that you might have cashed a club first and been ruffed. \"The rest are mine\" is the usual habit, and the usual cause of disputes.",
        },
        {
          kind: 'truefalse',
          statement: 'If you claim and forget to mention an outstanding trump, the director must assume you would have drawn it.',
          answer: false,
          explain: 'Doubts go against the claimer. If losing a trick to that trump would be a normal (even careless) line, the director can award that trick to the defenders.',
        },
        {
          kind: 'truefalse',
          statement: 'A defender who concedes a trick that could not be lost by any normal play will usually get it back.',
          answer: true,
          explain: 'The director cancels concessions of tricks that could not be lost by normal play. The Laws want results decided by the cards, not by a slip of the tongue.',
        },
        {
          kind: 'mcq',
          prompt: "Declarer claims and you think it's wrong. What do you do?",
          choices: ['Play it out to prove your point', 'Accept it to be polite', 'Call the director'],
          answer: 2,
          explain: 'Disputed claims go to the director. Playing it out can change what happened (declarer may now find the right line), and accepting a claim you think is wrong costs your side.',
        },
        {
          kind: 'mcq',
          prompt: 'Declarer says "The rest are mine" without mentioning that a defender still holds the ♥J, a trump. Declarer holds one more trump plus winners in other suits. How is the director likely to rule?',
          choices: [
            'The claim stands automatically',
            'The defenders may get a trick if declarer could carelessly lose one to the ♥J',
            'The board is replayed',
          ],
          answer: 1,
          explain: 'Because declarer did not mention the trump, the director considers normal (even careless) lines, such as cashing a side winner that the ♥J ruffs. If such a line loses a trick, the defenders get it.',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u12-ui',
      title: 'Unauthorized Information',
      summary: 'Hesitations, mannerisms and what you may and may not use.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Only bids and plays talk',
          body: 'Bridge is a game of communicating through calls and cards. Anything else partner gives you (a pause, a sigh, a question) is **unauthorized information** (UI), and the Laws restrict how you may use it.',
        },
        {
          kind: 'teach',
          title: 'Authorized vs unauthorized',
          body: "- Authorized: the calls and plays, your own hand, the opponents' explanations and mannerisms.\n- Unauthorized (from partner): tempo, remarks, gestures, partner's questions, and partner's alerts and explanations of your calls.",
        },
        {
          kind: 'teach',
          title: 'Hesitating is not illegal',
          body: 'Everyone needs to think sometimes. A pause is not an offense. The problem only arises if partner then uses it.',
        },
        {
          kind: 'teach',
          title: 'Logical alternatives',
          body: "After partner's hesitation, you must not choose an action the hesitation suggests if there's a **logical alternative**: another action that a fair share of players like you would seriously consider.",
        },
        {
          kind: 'teach',
          title: 'An example',
          body: 'Partner thinks for a long time, then passes 4♥. You have a borderline hand for 4♠. The slow pass suggests partner had extra values, which makes bidding on more attractive. If passing is a logical alternative, you must pass.',
          auction: { dealer: 'N', calls: ['1S', '2H', '2S', '4H', 'P', 'P', '?'] },
        },
        {
          kind: 'teach',
          title: 'Protecting yourself',
          body: "If an opponent hesitates and their partner then takes a surprising action, you may call the director (it's fine to first check that everyone agrees there was a pause). The director decides whether the UI could have helped and adjusts the score if so.",
        },
        {
          kind: 'teach',
          title: 'Alerts as UI',
          body: 'If partner alerts your natural bid and explains it as something else, you now know there has been a misunderstanding. You must carry on as if partner had understood you, even if you can see it heading for disaster.',
        },
        {
          kind: 'teach',
          title: 'Tempo in the play',
          body: 'The same applies to defense and declarer play. And you may never hesitate deliberately to mislead: pausing with a singleton to suggest you had a choice is not allowed.',
        },
        {
          kind: 'mcq',
          prompt: 'Which of these is unauthorized information for you?',
          choices: ["Partner's 2♥ bid", "Partner's long pause before passing", 'Your own 12 HCP'],
          answer: 1,
          explain: "Partner's tempo is UI. The 2♥ bid and your own hand are exactly what you're supposed to use.",
        },
        {
          kind: 'mcq',
          prompt: 'Partner opened 1♠, you raised to 2♠ over their 2♥, and they jumped to 4♥. Partner thought for a long time, then passed. You hold a borderline 4♠ bid. What do you do?',
          choices: [
            'Bid 4♠: you might have bid it anyway',
            'Ask partner what they were thinking about',
            'Pass: it is a logical alternative, and the hesitation suggests bidding',
          ],
          answer: 2,
          explain: 'When UI suggests one action and a logical alternative exists, choose the alternative. "I might have bid it anyway" is exactly the argument the Laws reject; if you bid and it works, the director can roll the result back.',
          auction: { dealer: 'N', calls: ['1S', '2H', '2S', '4H', 'P', 'P', '?'] },
        },
        {
          kind: 'truefalse',
          statement: "You're thinking of leading a diamond, so at your turn you ask about the opponents' 2♦ bid, and only that bid. That's the best way to ask.",
          answer: false,
          explain: 'Asking about one bid points partner at it. Ask about the whole auction instead, and only when the answer matters to your own decision.',
        },
        {
          kind: 'truefalse',
          statement: "If partner's alert shows they misunderstood your bid, you may use that knowledge to steer the auction back.",
          answer: false,
          explain: "Partner's alert is UI for you. You have to bid as though partner understood you correctly. Using it to rescue the auction is exactly what the rule forbids.",
        },
        {
          kind: 'truefalse',
          statement: 'Pausing with a singleton to make declarer think you have a choice is clever, legal deception.',
          answer: false,
          explain: 'Deceiving through tempo or mannerisms is prohibited. False cards are fine (they are part of the game); a fake hesitation is not.',
        },
      ],
    },

    // ------------------------------------------------------------------
    {
      id: 'u12-online',
      title: 'Online and Club Play',
      summary: 'What changes when the software runs the table.',
      core: false,
      steps: [
        {
          kind: 'teach',
          title: 'Same game, new table',
          body: 'Lots of bridge is played online now. The Laws are the same in spirit, but the software handles some things for you and changes others.',
        },
        {
          kind: 'teach',
          title: 'The software does the mechanics',
          body: "Online there are no insufficient bids, no calls or leads out of turn, and no revokes: the software simply won't let you.",
        },
        {
          kind: 'teach',
          title: 'Self-alerts',
          body: "Online you usually alert your **own** calls and type an explanation that only the opponents see. That's the reverse of the club, where partner alerts. Because partner can't see your alert, no unauthorized information passes.",
        },
        {
          kind: 'teach',
          title: 'Misclicks and undos',
          body: "Many sites let you request an undo after a misclick, and the opponents may accept or decline. Some events don't allow undos at all. Be gracious either way.",
        },
        {
          kind: 'teach',
          title: 'Tempo still matters',
          body: "You can still see partner taking a long time. Hesitations are still UI online, even if lag makes them murkier. Don't draw inferences from partner's timing.",
        },
        {
          kind: 'teach',
          title: 'No outside help',
          body: 'Using a second window or device to see other hands, or talking to partner during play, is cheating. Many online events are monitored for this.',
        },
        {
          kind: 'teach',
          title: 'Claims online',
          body: "Online, a claim is offered as a number of tricks and the opponents accept or reject it. If rejected, play continues. Don't accept a claim you think is wrong just to move on.",
        },
        {
          kind: 'teach',
          title: 'Chat etiquette',
          body: 'Greet the table, thank partner, skip the post-mortems during the session, and never blame. Leaving in the middle of a game is the online version of walking out of the club.',
        },
        {
          kind: 'mcq',
          prompt: 'Online, who usually alerts your artificial bid?',
          choices: ['Partner does', 'Nobody', 'You do'],
          answer: 2,
          explain: 'Online, you self-alert. "Partner does" is the club procedure.',
        },
        {
          kind: 'mcq',
          prompt: 'In a casual online game, an opponent requests an undo after an obvious misclick. You:',
          choices: [
            'Must accept',
            'May accept or decline; accepting obvious misclicks is friendly',
            'Should report them',
          ],
          answer: 1,
          explain: "It's your choice. In casual games, accepting an obvious misclick is good manners. There's nothing to report: requesting an undo is an ordinary feature.",
        },
        {
          kind: 'truefalse',
          statement: "Chatting with partner by phone during an online game is fine as long as you don't mention the cards.",
          answer: false,
          explain: 'Any private channel with partner during play is off-limits: even tone and timing can pass information. Communicate only through calls and plays.',
        },
        {
          kind: 'mcq',
          prompt: 'Online, declarer offers a claim of the rest of the tricks. You think your ♥Q is still going to win one. What do you do?',
          choices: [
            'Reject the claim and play on',
            'Accept it to keep the game moving',
            'Message declarer to explain why',
          ],
          answer: 0,
          explain: "Reject it, and play continues. Accepting a claim you think is wrong just to move on gives away a trick. There's no need to explain: the play will show it.",
        },
      ],
    },
  ],
};
