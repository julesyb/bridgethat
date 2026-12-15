/**
 * The first page of Review this hand: what you scored, what best play would have scored, how the best score
 * moved trick by trick, and the cards that moved it. Tap a trick to see it on the table.
 *
 * The work is done by a HandStudy in the background (engine/handStudy.ts); this screen shows what is known so far.
 */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, size, useTheme } from '../ui/theme';
import { AuctionView, CardFace } from '../ui/bridge';
import { Progress as Bar, Rich } from '../ui/kit';
import { Pill } from '../ui/Tiles';
import { isRed, sideOf, SUIT_SYMBOL, tricksNeeded, type Seat, type Strain } from '../engine/cards';
import type { PlayState } from '../engine/play';
import type { PlaySetup } from '../engine/setup';
import { bestTotal, seatsOf, studyHand, type HandStudy, type ScoreChange } from '../engine/handStudy';
import { bestContract, STRAINS, studyContracts, type ContractStudy } from '../engine/contracts';
import { guideFor, tierOf, TIERS } from '../engine/guideline';
import { signed } from '../ui/ScoreCard';
import { cardText, seatName, strainText, t } from '../i18n';

/** Another contract to score instead of the one played. A contract that is not the one played is undoubled unless `doubled` says so. */
export interface AltContract {
  level?: number;
  strain?: Strain;
  declarer?: Seat;
  doubled?: 0 | 1 | 2;
}
/** Your side's points for a declarer trick total, in the contract played or in `alt`. */
export type PointsFor = (declarerTricks: number, alt?: AltContract) => number;

/** The study of a finished hand, kept up to date as the background work goes on. */
export function useStudy(setup: PlaySetup, final: PlayState, you: Seat = 'S'): HandStudy {
  const s = useMemo(() => studyHand(setup, final, you), [setup, final, you]);
  const [, tick] = useState(0);
  useEffect(() => s.subscribe(() => tick((x) => x + 1)), [s]);
  return s;
}

/** What declarer's side could make in each denomination, worked out in the background once the play is studied. */
function useContracts(setup: PlaySetup, on: boolean, declarer: Seat, known: number | null): ContractStudy | null {
  const s = useMemo(() => (on ? studyContracts(setup.deal, declarer, known === null ? {} : { [setup.strain]: known }) : null), [setup, on, declarer, known]);
  const [, tick] = useState(0);
  useEffect(() => s?.subscribe(() => tick((x) => x + 1)), [s]);
  return s;
}

const contractText = (level: number, strain: Strain) => `${level}${strain === 'NT' ? strainText('NT') : SUIT_SYMBOL[strain]}`;

export function ScoreStory({
  setup,
  final,
  you = 'S',
  pointsFor,
  onSteps,
  onTrick,
  onBack,
  onHome,
}: {
  setup: PlaySetup;
  final: PlayState;
  you?: Seat;
  pointsFor: PointsFor;
  onSteps: () => void;
  onTrick: (k: number) => void;
  onBack: () => void;
  onHome?: () => void;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const study = useStudy(setup, final, you);
  const { best, changes, done } = study;
  const declarer = setup.declarer ?? 'S';
  const need = tricksNeeded(setup.level);
  const got = final.declarerTricks;
  const ours = sideOf(declarer) === sideOf(you);
  const mine = seatsOf(you, declarer);

  const total = bestTotal(study);
  const earlyKnown = typeof best[0] === 'number';
  const earlyNote = earlyKnown ? null : best[0] === null || best[1] === null ? t('pts.earlySlow') : typeof best[2] === 'number' ? t('pts.earlyWorking') : null;
  const actual = pointsFor(got);
  const bestPts = total === null ? null : pointsFor(total);
  const red = setup.strain !== 'NT' && isRed(setup.strain);
  const res = got >= need ? (got === need ? t('play.made') : `${t('play.made')} +${got - need}`) : t('play.down', { n: need - got });
  const tooSlow = done && total === null;

  // one row per trick where the score moved: every card that moved it, and the net change
  const rows = changes
    .map((ch, k) => (ch && ch.length ? { k, ch, before: ch[0].before, after: ch[ch.length - 1].after } : null))
    .filter((x): x is { k: number; ch: ScoreChange[]; before: number; after: number } => !!x);

  const cardSentence = (ch: ScoreChange) => {
    const d = Math.abs(ch.after - ch.before);
    const goodForUs = ours ? ch.after > ch.before : ch.after < ch.before;
    const who = mine(ch.seat)
      ? ch.seat !== you && ch.seat !== declarer
        ? t('pts.youPlayedDummy', { card: cardText(ch.card) })
        : t('pts.youPlayed', { card: cardText(ch.card) })
      : t('pts.theyPlayed', {
          seat: seatName(ch.seat),
          card: cardText(ch.card),
        });
    const what = goodForUs ? (d === 1 ? t('pts.gaveOne') : t('pts.gaveMany', { n: d })) : d === 1 ? t('pts.costOne') : t('pts.costMany', { n: d });
    if (mine(ch.seat) && !goodForUs && ch.better) return `${who} ${t(ch.guess ? 'pts.betterGuess' : 'pts.better', { card: cardText(ch.better) })}`;
    return `${who} ${what}`;
  };

  // the bidding: what your side could make in every denomination, and so which contract was worth most.
  // Started once the play is studied, so the two do not fight for the phone.
  // When they declared, the contracts are your side's own, with you as declarer.
  const bidder = ours ? declarer : you;
  const contracts = useContracts(setup, done, bidder, ours && earlyKnown ? (best[0] as number) : null);
  const makes = contracts?.tricks ?? {};
  const top = contracts?.done ? bestContract(makes, (n, level, strain) => pointsFor(n, { level, strain, declarer: bidder }), ours ? undefined : { level: setup.level, strain: setup.strain }) : null;
  // the contract that was played, at its best for your side, to set beside the best contract
  const mineTricks = earlyKnown ? (best[0] as number) : ours ? makes[setup.strain] : null;
  const mineBest = typeof mineTricks === 'number' ? pointsFor(mineTricks) : null;
  const sameContract = ours && !!top && top.strain === setup.strain && top.level === setup.level;
  // defending: a double pays when perfect defence beats them and nobody doubled
  const doubledPts = !ours && typeof mineTricks === 'number' && mineTricks < need && !setup.doubled ? pointsFor(mineTricks, { doubled: 1 }) : null;
  const options = [top?.points, doubledPts].filter((x): x is number => typeof x === 'number');
  const bidCost = options.length && mineBest !== null ? Math.max(0, Math.max(...options) - mineBest) : 0;
  // what seeing all four hands says about the contract
  const seen = (() => {
    if (!contracts || !contracts.done) return t('pts.bidWorking');
    const yours = contractText(setup.level, setup.strain);
    const mine = mineBest === null ? '?' : signed(mineBest);
    if (ours) {
      if (!top) return t('pts.bidNothing');
      if (sameContract || !bidCost) return t('pts.bidBest', { contract: yours });
      return t('pts.bidOther', { contract: contractText(top.level, top.strain), pts: signed(top.points), yours, mine });
    }
    if (!bidCost) return t('pts.bidDefend', { theirs: yours });
    if (doubledPts !== null && doubledPts >= (top?.points ?? -Infinity)) return t('pts.bidDouble', { theirs: yours, pts: signed(doubledPts), mine });
    return t('pts.bidOver', { contract: contractText(top!.level, top!.strain), pts: signed(top!.points), mine });
  })();
  // the taught guideline: your side's points and trump fit, what they call for, and how the contract compares
  const guide = useMemo(() => guideFor(setup.deal, you), [setup, you]);
  const bidRows: [string, string][] = (() => {
    const yours = contractText(setup.level, setup.strain);
    const side = guide.fit ? t('guide.sideFit', { points: guide.points, cards: guide.fit.cards, suit: SUIT_SYMBOL[guide.fit.suit] }) : t('guide.sideNoFit', { points: guide.points });
    const rule = guide.contract ? t(`guide.${guide.tier}`, { contract: contractText(guide.contract.level, guide.contract.strain) }) : t('guide.none');
    const gap = TIERS.indexOf(tierOf(setup.level, setup.strain)) - TIERS.indexOf(guide.tier);
    const verdict = ours ? t(gap === 0 ? 'guide.right' : gap < 0 ? 'guide.low' : 'guide.high', { contract: yours }) : t(guide.tier === 'none' ? 'guide.passRight' : 'guide.shouldBid', { contract: yours });
    return [
      [t('guide.side'), side],
      [t('guide.rule'), rule],
      [t(ours ? 'guide.youBid' : 'guide.theyBid'), verdict],
      [t('guide.seen'), seen],
    ];
  })();

  const label = (text: string) => (
    <Text
      style={{
        fontFamily: font.medium,
        fontSize: size.small,
        color: c.inkSoft,
        marginTop: 22,
        marginBottom: 8,
      }}
    >
      {text}
    </Text>
  );
  const box = {
    backgroundColor: c.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.line,
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 18,
          paddingBottom: insets.bottom + 24,
          maxWidth: 560,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 44,
          }}
        >
          <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8}>
            <Text
              style={{
                fontFamily: font.regular,
                fontSize: size.body,
                color: c.inkSoft,
              }}
            >
              {'‹ '}
              {t('common.back')}
            </Text>
          </Pressable>
          {setup.board ? (
            <Text
              style={{
                fontFamily: font.regular,
                fontSize: size.body,
                color: c.inkSoft,
              }}
            >
              {t('bid.explainBoard', { n: setup.board })}
            </Text>
          ) : null}
          {onHome ? (
            <Pressable onPress={onHome} accessibilityRole="button" hitSlop={8} style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.ink }}>{t('common.home')}</Text>
            </Pressable>
          ) : null}
        </View>

        <Text
          style={{
            fontFamily: font.display,
            fontSize: size.title,
            letterSpacing: -0.3,
            color: c.ink,
            marginTop: 12,
          }}
        >
          {setup.level}
          <Text style={{ color: red ? c.heart : c.ink }}>{setup.strain === 'NT' ? strainText('NT') : SUIT_SYMBOL[setup.strain]}</Text>
          {setup.doubled === 2 ? 'XX' : setup.doubled === 1 ? 'X' : ''} {declarer === you ? t('bid.byYou') : t('bid.by', { seat: seatName(declarer) })}, {res.toLowerCase()}
        </Text>
        <Text
          style={{
            fontFamily: font.regular,
            fontSize: size.body,
            color: c.inkSoft,
            marginTop: 4,
            marginBottom: 18,
          }}
        >
          {t('pts.needed', { got, need })}
        </Text>

        {/* the hand in the order it happened: first the bidding, then the play */}
        {label(t('pts.bidding'))}
        {setup.auction ? <AuctionView written a={setup.auction} you={you} /> : null}
        <View style={{ ...box, padding: 16, gap: 14 }}>
          {/* the same four rows every time: what your side held, what the guideline says, what was bid, what the cards really make */}
          <View>
            {bidRows.map(([k, v], i) => (
              <View key={i} style={{ paddingTop: i ? 10 : 0, paddingBottom: i === bidRows.length - 1 ? 0 : 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, marginBottom: 2 }}>{k}</Text>
                <Rich text={v} style={{ fontSize: size.body, lineHeight: size.body * 1.35 }} />
              </View>
            ))}
          </View>
            <View>
              <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, marginBottom: 8 }}>{t('pts.makes')}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[...STRAINS].reverse().map((st) => {
                  const n = makes[st];
                  const isTop = !!top && top.strain === st;
                  const redSuit = st !== 'NT' && isRed(st);
                  return (
                    <View key={st} accessible accessibilityLabel={`${strainText(st)}: ${typeof n === 'number' ? n : ''}`} style={{ flex: 1, alignItems: 'center', paddingVertical: isTop ? 7 : 8, borderRadius: 10, borderWidth: isTop ? 2 : 1, borderColor: isTop ? c.good : c.line }}>
                      <Text style={{ fontFamily: font.semibold, fontSize: size.body, lineHeight: 24, height: 24, textAlign: 'center', color: redSuit ? c.heart : c.ink }}>{st === 'NT' ? strainText('NT') : SUIT_SYMBOL[st]}</Text>
                      <Text style={{ fontFamily: font.display, fontSize: size.heading, lineHeight: 30, height: 30, textAlign: 'center', color: c.ink, fontVariant: ['tabular-nums'] }}>{typeof n === 'number' ? n : n === null ? '?' : '\u00b7'}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          {bidCost ? <Text style={{ fontFamily: font.medium, fontSize: size.small, color: c.bad }}>{t('pts.bidCost', { n: bidCost })}</Text> : null}
        </View>

        {label(t('pts.play'))}
        {/* the two figures side by side, each on its own tile, and one line saying how they compare */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ ...box, flex: 1, padding: 16 }}>
            <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('pts.youScored')}</Text>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: actual >= 0 ? c.good : c.bad, fontVariant: ['tabular-nums'], marginTop: 2 }}>{signed(actual)}</Text>
          </View>
          <View style={{ ...box, flex: 1, padding: 16 }}>
            <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft }}>{t('pts.bestPlay')}</Text>
            <Text style={{ fontFamily: font.display, fontSize: size.title, color: c.ink, fontVariant: ['tabular-nums'], marginTop: 2 }}>{bestPts === null ? '–' : signed(bestPts)}</Text>
          </View>
        </View>
        {bestPts !== null ? (
          <Text style={{ fontFamily: font.medium, fontSize: size.small, color: actual < bestPts ? c.bad : actual > bestPts ? c.good : c.inkSoft, marginTop: 10 }}>
            {actual === bestPts ? t('pts.allGot') : actual < bestPts ? t('pts.left', { n: bestPts - actual }) : t('pts.more', { n: actual - bestPts })}
          </Text>
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 10 }}>{tooSlow ? t('pts.tooBig') : t('pts.working')}</Text>
        )}
        {earlyNote ? <Text style={{ fontFamily: font.regular, fontSize: size.small, color: c.inkSoft, marginTop: 4 }}>{earlyNote}</Text> : null}
        {!done ? (
          <View style={{ marginTop: 12 }}>
            <Bar value={study.progress} />
          </View>
        ) : null}

        {/* the thirteen tricks in a row: the ones that moved the score are coloured, and any of them opens at a tap */}
        {label(t('pts.changed'))}
        <View style={{ flexDirection: 'row', gap: 4, marginBottom: 12 }}>
          {Array.from({ length: 13 }, (_, k) => {
            const r = rows.find((x) => x.k === k);
            const net = r ? (ours ? r.after - r.before : r.before - r.after) : 0;
            return (
              <Pressable key={k} onPress={() => onTrick(k)} accessibilityRole="button" accessibilityLabel={t('debrief.trickN', { n: k + 1 })} hitSlop={4} style={({ pressed }) => ({ flex: 1, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: net > 0 ? c.good : net < 0 ? c.bad : c.surfaceAlt, opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ fontFamily: font.semibold, fontSize: size.tiny, color: net ? '#FFFFFF' : c.inkSoft, fontVariant: ['tabular-nums'] }}>{k + 1}</Text>
              </Pressable>
            );
          })}
        </View>
        {rows.length ? (
          <View style={{ gap: 10 }}>
            {rows.map((r) => {
              const net = ours ? r.after - r.before : r.before - r.after;
              const tone = net > 0 ? c.good : net < 0 ? c.bad : c.inkSoft;
              const n = Math.abs(net);
              return (
                <Pressable key={r.k} onPress={() => onTrick(r.k)} accessibilityRole="button" style={({ pressed }) => ({ ...box, flexDirection: 'row', overflow: 'hidden', opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ width: 5, backgroundColor: tone }} />
                  <View style={{ flex: 1, padding: 14, gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: c.inkSoft }}>{t('debrief.trickN', { n: r.k + 1 })}</Text>
                      {n ? <Text style={{ fontFamily: font.semibold, fontSize: size.small, color: tone }}>{t(n === 1 ? 'pts.dOne' : 'pts.dMany', { s: net > 0 ? '+' : '\u2212', n })}</Text> : null}
                    </View>
                    {r.ch.map((ch, j) => (
                      <View key={j} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <CardFace small card={ch.card} />
                          {ch.better && mine(ch.seat) ? (
                            <>
                              <Text style={{ fontFamily: font.semibold, fontSize: size.body, color: c.inkSoft }}>{'\u2192'}</Text>
                              <CardFace small card={ch.better} ring={c.good} />
                            </>
                          ) : null}
                        </View>
                        <View style={{ flex: 1 }}><Rich text={cardSentence(ch)} style={{ fontSize: size.small, lineHeight: size.small * 1.4 }} /></View>
                      </View>
                    ))}
                    <Text style={{ fontFamily: font.medium, fontSize: size.tiny, color: c.inkSoft, fontVariant: ['tabular-nums'] }}>
                      {signed(pointsFor(r.before))} {'\u2192'} {signed(pointsFor(r.after))}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: size.body, color: c.inkSoft }}>{done ? (tooSlow ? t('pts.tooBig') : t('pts.noChange')) : t('pts.working')}</Text>
        )}

        <View style={{ marginTop: 18 }}>
          <Pill big title={t('pts.steps')} onPress={onSteps} />
        </View>
        <Text
          style={{
            fontFamily: font.regular,
            fontSize: size.small,
            color: c.inkSoft,
            marginTop: 14,
            lineHeight: size.small * 1.5,
          }}
        >
          {t('pts.note')}
        </Text>
      </ScrollView>
    </View>
  );
}
