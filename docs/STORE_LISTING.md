# BridgeThat: store listing

Copy for the App Store and Google Play. Character counts are in brackets. Last checked against the app on December 15, 2026.

The first release is iPhone and iPad only. The Google Play sections are kept for later and have not been rechecked.

- Support URL: https://bridgethat.app/support
- Privacy policy URL: https://bridgethat.app/privacy
- Marketing URL: https://bridgethat.app/about
- Copyright: 2026 JBI
- Price: Free. No in-app purchases. No ads.

## App Store

**App name** (27, max 30)

```
BridgeThat: Learn and Play
```

**Subtitle** (30, max 30)

```
Contract bridge lessons & play
```

**Promotional text** (147, max 170)

```
14 modules taught at the table, games against the computer at four levels, and games with friends by Game PIN. No account, no ads, no subscription.
```

**Keywords** (100, max 100; comma-separated, no spaces; words already in the name and subtitle are left out)

```
duplicate,sayc,card game,bidding,auction,declarer,trumps,cards,partner,hints,conventions,teach,tutor
```

**Description** (1,706 characters, max 4,000)

```
BridgeThat teaches contract bridge at the table and lets you play it, free. No account, no ads, no subscription.

LEARN
14 modules, from the first trick to slam bidding, conventions and advanced card play. Each lesson is taught at the table and ends with a short test. Essential lessons are marked, and every module is open from the start, so you can go straight to the one you need. The bidding taught is Standard American (SAYC), with an optional Conventions Toolbox.

PLAY WITH COMPUTER
Play Chicago (four deals) or a full rubber, at Easy, Medium, Hard or Expert. Every hand has a real auction and play, scored on a score pad the way you would write it at the table. Turn on Hints when you want them: the recommended call with the reason, your point count and play tips. Take back a call or a card with Undo, or ask for a new hand with Redeal.

LEARN FROM EVERY HAND
Each hand you play is reviewed from the bidding on: the contract you reached next to the guideline for your side's points, then the play trick by trick with the cards that would have done better. Tap Explain on any score to see how it adds up.

PLAY WITH FRIENDS
Start a game and send the link or the 6-digit Game PIN to 1 to 3 friends. The computer fills any empty seats.

BUILT FOR BRIDGE PLAYERS
- Chicago and rubber scoring, with dealer, vulnerability and honors
- Standard bridge terminology and compass seats
- Text size settings, light and dark mode, sound on or off
- Works on phones, tablets and foldables

PRIVATE BY DESIGN
Your progress stays on your device. Games with friends pass through a live relay that stores nothing. No analytics and no tracking.

Questions or a bridge answer you think is wrong: support@knowthat.com
```

**Category**

- Primary: Games, subcategory Card
- Secondary: Education

## Google Play

**App name** (27, max 30)

```
BridgeThat: Learn and Play
```

**Short description** (76, max 80)

```
Learn bridge at the table. Play the computer or friends. No ads, no account.
```

**Full description** (max 4,000)

Use the App Store description above. It contains no App Store-only wording.

**Category**: Game, Card. Tags to choose in Play Console: Card, Bridge (if offered), Single player, Multiplayer, Offline.

## Age rating

The app has no violence, no sexual content, no profanity, no drugs or alcohol, no gambling and no simulated gambling (bridge is scored with points; nothing is wagered or bought). No web browser, no chat, no ads, no purchases, no location.

The only content one person can show another is the display name and built-in avatar chosen for a game with friends. These are shown only to the people at that table, who joined with a Game PIN shared by a player. There is no chat, no free text beyond the display name, no public profiles and no matchmaking with strangers.

### App Store (age rating questionnaire)

| Question | Answer |
| --- | --- |
| Violence (cartoon, realistic, graphic) | None |
| Sexual content or nudity | None |
| Profanity or crude humour | None |
| Alcohol, tobacco or drug use | None |
| Mature or suggestive themes | None |
| Horror or fear themes | None |
| Medical or treatment information | None |
| Simulated gambling | None |
| Contests | None |
| Real gambling | No |
| Unrestricted web access | No |
| User-generated content | No (display names only, seen only by the people at the table) |
| Messaging and chat | No |
| Advertising | No |
| Parental controls / age assurance | No |

Expected rating: 4+.

### Google Play (IARC questionnaire)

- Category: Game.
- Violence, fear, sexuality, language, controlled substances, crude humour: No to all.
- Gambling or simulated gambling: No.
- Do users interact or exchange content? Yes: players in a game with friends see each other's display names and moves. There is no chat, and no sharing of location or personal information.
- Purchases of digital goods: No.
- Ads: No (also answer "No, my app does not contain ads" on the Ads declaration).

Expected rating: Everyone / PEGI 3, with the interactive element "Users Interact".

**Target audience** (Play Console): 18 and over. The app is suitable for all ages but is designed for adult players; choosing 18+ keeps it outside the Families programme, which it does not need.

## Privacy answers

These match https://bridgethat.app/privacy and the iOS privacy manifest in app.json (no tracking, no collected data types).

### App Store (App Privacy)

- Do you or your third-party partners collect data from this app? **No. Data Not Collected.**
- Reasoning: progress is stored only on the device. For games with friends, the display name, avatar, a random session ID, the PIN and the moves pass through the Supabase real-time relay only to deliver them live to the other players; nothing is stored. Apple does not count data processed only in real time to service a request as collected.
- Tracking: No. No advertising identifier, no analytics or advertising SDKs.

### Google Play (Data safety)

- Does your app collect or share any of the required user data types? **No.**
- Reasoning: as above. Data sent only to deliver a live game and not kept is processed ephemerally, which Google Play does not count as collection.
- Is all user data encrypted in transit? Yes (the relay uses HTTPS / secure WebSockets).
- Account creation: The app does not have accounts.
- Data deletion: Not applicable (no data is collected). On the device, You > Reset all progress, or deleting the app, removes everything.

If the relay is ever changed to store games, or analytics are added, these answers and the privacy policy must be updated together.

## Screenshots

Marketing frames: the app's green as a top-to-bottom gradient (#2A8A58 to #0F3D25), a white headline with a line below, and the screen in a dark bezel running off the bottom edge. Upload in this order.

| # | File | Headline | Line below |
| --- | --- | --- | --- |
| 1 | `01-home.png` | From beginner to expert | The only bridge app you'll need. |
| 2 | `02-learn.png` | Learn at the table | 14 modules, from your first trick to slam bidding. |
| 3 | `03-hints.png` | Stuck on a bid? Ask for a hint | The recommended call, and the reason for it. |
| 4 | `04-play.png` | Play real hands, any time | Chicago or rubber against the computer, at four levels. |
| 5 | `05-review.png` | See what you could have done better | Every hand reviewed, from the bidding to the last trick. |
| 6 | `06-friends.png` | Play with friends | Send a link or a PIN. The computer fills empty seats. |

Folders, one per App Store Connect screenshot slot:

| Folder | Size | Slot |
| --- | --- | --- |
| `docs/store/iphone-6.9/` | 1320 x 2868 | iPhone 6.9" (the one Apple requires; smaller iPhones scale from it) |
| `docs/store/iphone-6.7/` | 1290 x 2796 | iPhone 6.7" (also accepted in the 6.9" slot) |
| `docs/store/iphone-6.5/` | 1284 x 2778 | iPhone 6.5" |
| `docs/store/ipad-13/` | 2064 x 2752 | iPad 13" (the one Apple requires for iPad) |
| `docs/store/ipad-12.9/` | 2048 x 2732 | iPad 12.9" |
| `docs/store/google-play-phone/` | 1080 x 1920 | Google Play, phone. Not rebuilt: still the older blue frames and older screens. |

### Regenerating

The screens come from the web build. The deals are random, so each run shows different hands. One iPhone capture and one iPad capture serve every frame size of their kind.

```
npx expo export -p web --output-dir <build>
npx serve -s <build> -l 4190                                  # leave running
node docs/store/capture.js http://localhost:4190 <raw> iphone67,ipad129
node docs/store/compose.js <raw> docs/store <fontDir>         # fontDir: InterTight_700Bold.ttf, Inter_500Medium.ttf
```

The fonts are in `node_modules/@expo-google-fonts/inter-tight/700Bold/` and `node_modules/@expo-google-fonts/inter/500Medium/`.
