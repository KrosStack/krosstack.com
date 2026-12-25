// What the page says after somebody chose a card. It only judges a card with a reason that anybody can see in the cards, as
// readers believed nothing else. About any other card it says what is true of it, and leaves the choice to the players.
import { SEATS, mayHave, pointsOf, stillWith, suitOf, type Card, type Hand, type Reason } from "./hand.ts";
import { fill, type Names } from "./names.ts";
import { isReasonTrue } from "./possible.ts";
import { capital } from "./texts.ts";
import {
  beats, bestLeft, canBeTrumped, higherToCome, higherWithOthers, highestOf, isAsGood, isBetween, isHigh, isJackOrHigher, isOpenlyBeaten, isOurs, leftIn, lowerLater,
  lowerWithOthers, strength,
} from "./trick.ts";

export interface Answer {
  title: string;
  /** What is true of the chosen card, and then what the app would play. Only for a card without a verdict. */
  facts?: string;
  wouldPlay?: string;
  why: string;
  more: string;
}

/** With these the points of the card are for the side of whoever plays it, or may well be. */
const GAINS: readonly Reason[] = ["lead_master", "win_trick", "go_over", "feed_partner", "risk_points", "partner_to_come", "harder_to_beat"];
/** With these they are for the other side. */
const GIVES: readonly Reason[] = ["give_little", "cheapest"];
/** With these a miserie is helped when a high card goes. */
const SHEDS: readonly Reason[] = ["shed_high", "spare", "duck"];
/** With these the page adds more to the reason, also next to a card that is not the tip. */
const WITH_MORE: readonly Reason[] = ["lead_master", "lead_trump", "lead_high", "go_over", "harder_to_beat"];

/** What the page adds to these reasons is about a card that stays in the hand, and this is that card. */
const STAYS: Partial<Record<Reason, (card: Card, hand: Hand) => boolean>> = {
  leave_to_partner: (card, hand) => isHigh(card, hand) && strength(card, hand) > strength(hand.tip, hand),
  give_little: (card, hand) => strength(card, hand) > strength(hand.tip, hand),
  shed_high: () => true,
};
/** More cards than this are counted, not named. */
const NAMED_AT_MOST = 3;

const isTrump = (card: Card, { trump }: Hand) => suitOf(card) === trump;
/** Whether a trump stays in the hand after a tip that is none. */
const keepsTrump = (hand: Hand) => !isTrump(hand.tip, hand) && hand.cards.some((card) => isTrump(card, hand));
const isOnlyOneOfSuit = (hand: Hand) => bestLeft(hand.tip, hand) === undefined;
/** Whether the app says of the tip that it saves a trump: one that could have gone on this trick, or been led instead of the highest card. */
const savesTrump = (hand: Hand) =>
  hand.reason === "nothing_better" || (hand.reason === "lead_strong" && !isOnlyOneOfSuit(hand)) ? keepsTrump(hand)
  : hand.reason === "spare" && hand.table.length > 0 && !isTrump(hand.tip, hand) && hand.allowed.some((card) => isTrump(card, hand));
const isLast = ({ table }: Hand) => table.length === SEATS.length - 1;

export function answersIn({ words, texts, nameOf, joined, either, suitName, cardName, rankName, rankWord }: Names) {
  const sentences = (...parts: string[]) => parts.filter(Boolean).join(" ");

  /** What may still go over a card in this trick. The name is left out when the sentence before has it. */
  function reach(card: Card, hand: Hand, isNamed: boolean): string {
    const name = isNamed ? cardName(card) : undefined;
    const higher = higherToCome(card, hand);
    if (higher.length > NAMED_AT_MOST) return texts.beatenByMany(higher.length, suitName(suitOf(card)), name);
    const others = [...higher.map(rankName), ...(canBeTrumped(card, hand) ? [texts.aTrump] : [])];
    if (others.length) return texts.onlyBeatenBy(either(others), name);
    return sentences(isNamed || hand.table.length ? texts.unbeaten(name) : "", hand.table.length ? "" : texts.sureTrick);
  }

  /** What is true of a card, whatever the tip is: what it does in this trick, what it counts, or what the others still have under it. */
  function factsAbout(card: Card, hand: Hand): string {
    const best = hand.table.length ? highestOf(hand) : undefined;
    const counts = hand.contract ? "" : texts.counts(cardName(card), pointsOf(card));
    if (!best) return isTrump(card, hand) ? aboutTrumpLed(card, hand) : sentences(counts, reach(card, hand, !counts));
    if (!beats(card, best.card, hand)) return sentences(counts, below(card, hand));
    const isPartner = isOurs(best.seat, hand.contract);
    const over = texts.goesOver(cardName(card), cardName(best.card), nameOf(best.seat), isPartner);
    if (!isLast(hand)) return sentences(over, reach(card, hand, false));
    return isPartner ? over : texts.takesTrick(cardName(card));
  }

  function aboutTrumpLed(card: Card, hand: Hand): string {
    const isSure = !higherToCome(card, hand).length;
    const isAlone = SEATS.slice(1).every((seat) => !mayHave(seat, hand).some((other) => isTrump(other, hand)));
    return sentences(isAlone ? texts.onlyYouHaveTrump : texts.drawsTrump(cardName(card)), isSure ? texts.sureLater : reach(card, hand, false));
  }

  /** Some cards of one suit by name, or how many when they are many. */
  const listed = (cards: Card[]) => (cards.length > NAMED_AT_MOST ? texts.many(cards.length, suitName(suitOf(cards[0]))) : joined(cards.map(rankName)));

  /** What the others still have under a card that does not take the trick, or what the hand can do without it. */
  function below(card: Card, hand: Hand): string {
    const suit = suitOf(card);
    const others = hand.cards.filter((each) => each !== card);
    // When the others have none either, it is the highest one left, and `whyNot` speaks of that.
    const isLastOfSuit = !others.some((each) => suitOf(each) === suit);
    if (isLastOfSuit && others.some((each) => isTrump(each, hand))) return texts.lastOfSuit(cardName(card), suitName(suit));
    const lower = lowerWithOthers(card, hand);
    return lower.length ? texts.somethingBelow(cardName(card), listed(lower)) : texts.nothingBelow(cardName(card));
  }

  /** The app's reason for the tip, with the cards it is about. For some reasons the app has several sentences, and picks one as is done here. */
  function whyTip(hand: Hand): string {
    const { reason, tip, table } = hand;
    const best = table.length ? highestOf(hand) : undefined;
    const suit = suitName(suitOf(tip));
    if (savesTrump(hand)) return words.why_keep_trump;
    if (reason === "go_over" && best) return texts.goingOver(cardName(best.card), nameOf(best.seat));
    if (reason === "leave_to_partner" && best) return isLast(hand) ? texts.partnerTakes(nameOf(best.seat)) : texts.partnerLeads(nameOf(best.seat), cardName(best.card));
    if (reason === "lead_low") return whyLow(hand);
    if (reason === "lead_high") return fill(words.why_lead_high, rankName(higherWithOthers(tip, hand)[0]), rankWord(bestLeft(tip, hand)!));
    if (reason === "lead_strong") return keepsTrump(hand) ? fill(words.why_lone, suit) : words.why_nothing_better;
    if (reason === "let_them_take" || reason === "miserie_to_come") return whyLet(hand);
    if (reason === "cannot_win" && isOnlyOneOfSuit(hand)) return fill(words.why_cannot_win_lone, suit);
    // Some of these name the suit of the tip.
    return fill(words[`why_${reason}`], suit);
  }

  /** Who has the trick in a miserie or may have to take it, by name when only one player can still make the miserie. */
  function whyLet({ contract, reason }: Hand): string {
    const playing = contract?.declarers.filter((seat) => !contract.tricks[seat]) ?? [];
    const [forOne, forMore] = reason === "let_them_take" ? [words.why_let_take, words.why_let_them_take] : [words.why_let_go_over, words.why_let_them_go_over];
    return playing.length === 1 ? fill(forOne, nameOf(playing[0])) : forMore;
  }

  /** Why a low card is led: for a high one of its suit, to trump that suit later, or because there is nothing high in it to lose. */
  function whyLow(hand: Hand): string {
    const { tip } = hand;
    const kept = bestLeft(tip, hand);
    if (kept !== undefined && isJackOrHigher(kept, hand) && beats(kept, tip, hand)) return fill(words.why_keep, rankWord(kept));
    if (kept === undefined && keepsTrump(hand)) return fill(words.why_lone, suitName(suitOf(tip)));
    return isJackOrHigher(tip, hand) ? words.why_lead_low : fill(words.why_bare, suitName(suitOf(tip)));
  }

  /** What the page adds to that reason, when it is true for this hand. */
  function moreAbout(hand: Hand, chosen = hand.tip): string {
    const { reason, tip } = hand;
    if (["lead_master", "go_over", "harder_to_beat"].includes(reason)) return reach(tip, hand, false);
    // The points are at risk either way, but a tip that goes over the partner's card has to hold the trick itself.
    if (reason === "risk_points" && hand.table.length && beats(tip, highestOf(hand).card, hand)) return reach(tip, hand, false);
    if (reason === "lead_high") return whoHas(higherWithOthers(tip, hand)[0], hand);
    if (reason === "lead_trump") {
      const safest = safestFrom(hand, chosen);
      return safest === undefined ? "" : texts.noLongerTrumped(cardName(safest));
    }
    // A low lead can be the highest that is left, and then nobody else takes the trick.
    if (reason === "lead_safe" && !higherToCome(tip, hand).length) return "";
    const stays = STAYS[reason];
    return !stays || hand.cards.some((card) => card !== tip && stays(card, hand)) ? (texts.more[reason] ?? "") : "";
  }

  /** Who has a card, when everybody knows that. */
  function whoHas(card: Card, hand: Hand): string {
    const holder = SEATS.slice(1).find((seat) => stillWith(seat, hand).includes(card));
    return holder ? texts.still(nameOf(holder), cardName(card)) : "";
  }

  /** The high card that has most to gain when the others run out of trump, or the chosen one when that is a high card too. */
  function safestFrom(hand: Hand, chosen: Card): Card | undefined {
    const high = hand.cards.filter((card) => !isTrump(card, hand) && isHigh(card, hand));
    const above = (card: Card) => higherWithOthers(card, hand).length;
    return high.includes(chosen) ? chosen : high.sort((a, b) => above(a) - above(b) || strength(b, hand) - strength(a, hand))[0];
  }

  /** What anybody can see in the cards that speaks for the tip and against another card, or nothing when that is not clear. */
  function whyNot(card: Card, hand: Hand): string {
    const { tip, reason, trump, contract, table } = hand;
    const names = [cardName(tip), cardName(card)] as const;
    // Whoever leads has the trick until somebody goes over it.
    const best = table.length ? highestOf(hand) : undefined;
    const [takes, wouldTake] = [tip, card].map((each) => !best || beats(each, best.card, hand));
    const [above, aboveCard] = [tip, card].map((each) => higherToCome(each, hand).length);
    const isSameSuit = suitOf(tip) === suitOf(card);
    if (contract?.target === 0) {
      const isMine = contract.declarers.includes(0);
      const isHigher = strength(tip, hand) > strength(card, hand);
      // Whoever plays the miserie wants no trick, and the others want them to have it.
      if (best && wouldTake && !takes) return isMine || contract.declarers.includes(best.seat) ? texts.highest(names[1], names[0], nameOf(best.seat)) : "";
      if (isHigher && isSameSuit) return isMine && takes === wouldTake ? texts.saferLater(...names) : "";
      if (isHigher) return SHEDS.includes(reason) ? texts.betterGone(...names) : "";
      // Somebody with an open hand may have to go over both.
      if (!takes || above <= aboveCard || isOpenlyBeaten(card, hand)) return "";
      if (isSameSuit) return texts.winsLess(...names);
      // When nobody has a lower one, whoever follows goes over it, however few can.
      return lowerWithOthers(card, hand).length ? sentences(reach(tip, hand, true), reach(card, hand, true)) : "";
    }
    // Taking a trick from a partner says nothing by itself.
    if (best && takes && !wouldTake && !isOurs(best.seat, contract)) return table.length === 3 ? texts.wins(...names) : texts.highest(...names, nameOf(best.seat));
    if (wouldTake && isSameSuit && above < aboveCard) return texts.harderToBeat(...names);
    if (!best && !above && aboveCard) return texts.master(...names);
    const more = contract ? 0 : pointsOf(tip) - pointsOf(card);
    const isGain = GAINS.includes(reason);
    const isGift = GIVES.includes(reason) && (takes || !wouldTake);
    if ((isGain && more > 0) || (isGift && more < 0)) return texts.points(names[0], pointsOf(tip), names[1], pointsOf(card));
    // A card is spent for nothing when it does not take the trick, or takes it from a partner.
    if (wouldTake && reason !== "leave_to_partner") return takes && isLast(hand) && more >= 0 ? spent(card, hand) : "";
    if (suitOf(card) === trump && suitOf(tip) !== trump) return texts.trumpKept(names[1], savesTrump(hand) ? undefined : names[0]);
    // When the next one is in the same hand too, not much is lost.
    const [highest, next] = leftIn(suitOf(card), hand).reverse();
    if (card === highest && !hand.cards.includes(next)) return texts.highestKept(...names, suitName(suitOf(card)));
    // Taking the trick from a partner can make it safer, as long as somebody still has to play. Points for a partner, or
    // fewer for the others, speak for the card too.
    const isUseful = best && ((wouldTake && !isLast(hand)) || (isOurs(best.seat, contract) ? more < 0 : more > 0));
    return !takes && !isUseful ? spent(card, hand) : "";
  }

  /** What a card could still go over in a later trick, when the tip can do less. Of two suits, that is only clear when it can do nothing. */
  function spent(card: Card, hand: Hand): string {
    const [lower, others] = [hand.tip, card].map((each) => lowerLater(each, hand));
    const isLess = suitOf(card) === suitOf(hand.tip) ? lower.length < others.length : !lower.length && others.length > 0;
    return isLess ? texts.savedFor(cardName(hand.tip), cardName(card), listed(others)) : "";
  }

  function answerTo(card: Card, hand: Hand): Answer {
    const tip = cardName(hand.tip);
    const why = whyTip(hand);
    // A sentence that would fit any hand says nothing next to a card that is not the tip.
    const reasonFor = (each: Hand) => (WITH_MORE.includes(each.reason) ? sentences(whyTip(each), moreAbout(each, card)) : whyTip(each));
    if (card === hand.tip) return { title: texts.sameTip, why, more: sentences(moreAbout(hand), equalsOf(hand)) };
    if (isAsGood(card, hand.tip, hand)) {
      // The reason can name the very card that was chosen, so here it is about that card, when it holds for it.
      const own = { ...hand, tip: card };
      return { title: texts.asGood, why: texts.noDifference(tip), more: isReasonTrue(own) ? reasonFor(own) : "" };
    }
    // What does not hold for a card that is just as good, or further from the tip, says nothing about this one either.
    const isClear = hand.allowed.every((each) => whyNot(each, hand) || !(isAsGood(each, card, hand) || isBetween(card, hand.tip, each, hand)));
    if (isClear) return { title: texts.otherTip(tip), why, more: whyNot(card, hand) };
    return { title: texts.alsoFine, facts: factsAbout(card, hand), wouldPlay: texts.wouldPlay(tip), why: reasonFor(hand), more: "" };
  }

  function equalsOf(hand: Hand): string {
    const equals = hand.allowed.filter((card) => card !== hand.tip && isAsGood(card, hand.tip, hand)).map(cardName);
    return equals.length ? texts.equals(capital(joined(equals)), equals.length === 1) : "";
  }

  return { answerTo };
}
