// What the page says after somebody chose a card. It only judges a card with a reason that anybody can see in the cards, as
// readers believed nothing else. About any other card it says what is true of it, and leaves the choice to the players.
import { SEATS, mayHave, pointsOf, stillWith, suitOf, type Card, type Hand, type Reason } from "./hand.ts";
import type { Names } from "./names.ts";
import { capital } from "./texts.ts";
import { beats, canBeTrumped, higherToCome, highestOf, isAsGood, isBetween, isHigh, isOpenlyBeaten, isOurs, leftIn, strength } from "./trick.ts";

export interface Answer {
  title: string;
  /** What is true of the chosen card, and then what the app would play. Only for a card without a verdict. */
  facts?: string;
  wouldPlay?: string;
  why: string;
  more: string;
}

/** With these the points of the card are for the side of whoever plays it, or may well be. */
const GAINS: readonly Reason[] = ["lead_master", "win_trick", "go_over", "feed_partner", "risk_points", "partner_to_come"];
/** With these they are for the other side. */
const GIVES: readonly Reason[] = ["give_little", "cheapest"];
/** With these a miserie is helped when a high card goes. */
const SHEDS: readonly Reason[] = ["shed_high", "spare", "duck"];
/** With these the page names the cards that the app's own sentence is about. */
const NAMED: readonly Reason[] = ["lead_master", "lead_trump", "lead_high", "go_over"];

/** What the page adds to these reasons is about a card that stays in the hand, and this is that card. */
const STAYS: Partial<Record<Reason, (card: Card, hand: Hand) => boolean>> = {
  leave_to_partner: (card, hand) => isHigh(card, hand) && strength(card, hand) > strength(hand.tip, hand),
  give_little: (card, hand) => strength(card, hand) > strength(hand.tip, hand),
  shed_high: () => true,
};
/** More cards than this are counted, not named. */
const NAMED_AT_MOST = 3;

const isTrump = (card: Card, { trump }: Hand) => suitOf(card) === trump;
const isLast = ({ table }: Hand) => table.length === SEATS.length - 1;
/** The cards that the others still have under a card of the same suit, from high to low. */
const lowerWithOthers = (card: Card, hand: Hand) => leftIn(suitOf(card), hand).filter((other) => !hand.cards.includes(other) && beats(card, other, hand)).reverse();

export function answersIn({ words, texts, nameOf, joined, either, suitName, cardName, rankName }: Names) {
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

  /** What is true of a card, whatever the tip is: what it does in this trick, what it counts, or what it can still do later. */
  function factsAbout(card: Card, hand: Hand): string {
    const best = hand.table.length ? highestOf(hand) : undefined;
    const counts = hand.contract ? "" : texts.counts(cardName(card), pointsOf(card));
    if (!best) return isTrump(card, hand) ? aboutTrumpLed(card, hand) : sentences(counts, reach(card, hand, !counts));
    if (!beats(card, best.card, hand)) return sentences(counts, later(card, hand, !counts));
    const isPartner = isOurs(best.seat, hand.contract);
    const over = texts.goesOver(cardName(card), cardName(best.card), nameOf(best.seat), isPartner);
    if (!isLast(hand)) return sentences(over, reach(card, hand, false));
    const isKept = beats(hand.tip, best.card, hand) && lowerWithOthers(card, hand).length > 0;
    return sentences(isPartner ? over : texts.takesTrick(cardName(card)), isKept ? later(card, hand, false) : "");
  }

  function aboutTrumpLed(card: Card, hand: Hand): string {
    const isSure = !higherToCome(card, hand).length;
    const isAlone = SEATS.slice(1).every((seat) => !mayHave(seat, hand).some((other) => isTrump(other, hand)));
    return sentences(isAlone ? texts.onlyYouHaveTrump : texts.drawsTrump(cardName(card)), isSure ? texts.sureLater : reach(card, hand, false));
  }

  /** What a card that stays in the hand can still do, or what the hand can do without it. */
  function later(card: Card, hand: Hand, isNamed: boolean): string {
    const name = isNamed ? cardName(card) : undefined;
    const suit = suitOf(card);
    const others = hand.cards.filter((each) => each !== card);
    // When the others have none either, it is the highest one left, and `whyNot` speaks of that.
    const isLastOfSuit = !others.some((each) => suitOf(each) === suit);
    if (isLastOfSuit && others.some((each) => isTrump(each, hand))) return texts.lastOfSuit(cardName(card), suitName(suit));
    const lower = lowerWithOthers(card, hand);
    if (!lower.length) return texts.nothingBelow(cardName(card));
    return texts.keeps(lower.length > NAMED_AT_MOST ? texts.many(lower.length, suitName(suit)) : joined(lower.map(rankName)), name);
  }

  /** The app's reason for the tip. Where that is about other cards, the page says which. */
  function whyTip(hand: Hand): string {
    const { reason, table } = hand;
    const best = table.length ? highestOf(hand) : undefined;
    if (reason === "go_over" && best) return texts.goingOver(cardName(best.card), nameOf(best.seat));
    if (reason === "leave_to_partner" && best) return isLast(hand) ? texts.partnerTakes(nameOf(best.seat)) : texts.partnerLeads(nameOf(best.seat), cardName(best.card));
    const drawn = reason === "lead_high" ? drawnOut(hand) : [];
    return drawn.length ? texts.drawsOut(drawn.length === 1 ? cardName(drawn[0]) : either(drawn.map(rankName))) : words[`why_${reason}`];
  }

  /** The higher cards that the other side may have. */
  function drawnOut(hand: Hand): Card[] {
    const theirs = SEATS.filter((seat) => !isOurs(seat, hand.contract)).flatMap((seat) => mayHave(seat, hand));
    return higherToCome(hand.tip, hand).filter((card) => theirs.includes(card));
  }

  /** What the page adds to that reason, when it is true for this hand. */
  function moreAbout(hand: Hand, chosen = hand.tip): string {
    const { reason, tip } = hand;
    if (reason === "lead_master" || reason === "go_over") return reach(tip, hand, false);
    if (reason === "lead_high") return aboutDrawn(hand);
    if (reason === "lead_trump") {
      const safest = safestFrom(hand, chosen);
      return safest === undefined ? "" : texts.noLongerTrumped(cardName(safest));
    }
    const stays = STAYS[reason];
    return !stays || hand.cards.some((card) => card !== tip && stays(card, hand)) ? (texts.more[reason] ?? "") : "";
  }

  /** Who has the card that a lead is to draw out, and what that is good for. */
  function aboutDrawn(hand: Hand): string {
    const [drawn, another] = drawnOut(hand);
    if (drawn === undefined || another !== undefined) return "";
    const holder = SEATS.slice(1).find((seat) => stillWith(seat, hand).includes(drawn));
    const [highest, next] = leftIn(suitOf(drawn), hand).filter((card) => card !== hand.tip).reverse();
    const isNextMine = highest === drawn && hand.cards.includes(next);
    return sentences(holder ? texts.heldBy(nameOf(holder)) : "", isNextMine ? texts.thenHighest(cardName(next), suitName(suitOf(next))) : "");
  }

  /** The high card that has most to gain when the others run out of trump, or the chosen one when that is a high card too. */
  function safestFrom(hand: Hand, chosen: Card): Card | undefined {
    const high = hand.cards.filter((card) => !isTrump(card, hand) && isHigh(card, hand));
    const above = (card: Card) => leftIn(suitOf(card), hand).filter((other) => !hand.cards.includes(other) && beats(other, card, hand)).length;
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
      return takes && above > aboveCard && !isOpenlyBeaten(card, hand) ? texts.winsLess(...names) : "";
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
    if (wouldTake && reason !== "leave_to_partner") return "";
    if (suitOf(card) === trump && suitOf(tip) !== trump) return texts.trumpKept(...names);
    // When the next one is in the same hand too, not much is lost.
    const [highest, next] = leftIn(suitOf(card), hand).reverse();
    return card === highest && !hand.cards.includes(next) ? texts.highestKept(...names, suitName(suitOf(card))) : "";
  }

  function answerTo(card: Card, hand: Hand): Answer {
    const tip = cardName(hand.tip);
    const why = whyTip(hand);
    // A sentence that would fit any hand says nothing next to a card that is not the tip.
    const named = NAMED.includes(hand.reason) ? sentences(why, moreAbout(hand, card)) : why;
    if (card === hand.tip) return { title: texts.sameTip, why, more: sentences(moreAbout(hand), equalsOf(hand)) };
    if (isAsGood(card, hand.tip, hand)) return { title: texts.asGood, why: texts.noDifference(tip), more: named };
    // What does not hold for a card that is just as good, or further from the tip, says nothing about this one either.
    const isClear = hand.allowed.every((each) => whyNot(each, hand) || !(isAsGood(each, card, hand) || isBetween(card, hand.tip, each, hand)));
    if (isClear) return { title: texts.otherTip(tip), why, more: whyNot(card, hand) };
    return { title: texts.alsoFine, facts: factsAbout(card, hand), wouldPlay: texts.wouldPlay(tip), why: named, more: "" };
  }

  function equalsOf(hand: Hand): string {
    const equals = hand.allowed.filter((card) => card !== hand.tip && isAsGood(card, hand.tip, hand)).map(cardName);
    return equals.length ? texts.equals(capital(joined(equals)), equals.length === 1) : "";
  }

  return { answerTo };
}
