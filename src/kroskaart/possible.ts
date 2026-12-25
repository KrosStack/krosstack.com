// Whether a hand can come up in the game, and whether what the app says of it is true.
import {
  ALL_CARDS, ALL_TRICKS, LOWEST_IN_MANILLEN, SEATS, SUITS, TEN, dealtTo, mayHave, misses, pointsOf, rankOf, shownIn, suitOf, tricksBefore,
  type Card, type Contract, type ContractType, type Hand, type Seat,
} from "./hand.ts";
import { beats, bestLeft, canMakeMiserie, higherWithOthers, highestOf, isHigh, isOurs, isSurelyBeaten, mayGoOver, mayHaveToGoOver, strength, surelyGoesOver, toPlay } from "./trick.ts";

/** What a card counts at most in manillen when the app calls it little. */
const LITTLE = 1;
/** With nothing higher than this on the table, the app says that somebody in a miserie may have to go over it. */
const SIX = TEN - 4;
/** In manillen the partner sits across. */
const PARTNER: Seat = 2;

/** How many play a contract and how many tricks they need. Everybody can say miserie, each for themselves. */
const RULES: Record<ContractType, { players: readonly number[]; targets: readonly number[] }> = {
  together: { players: [2], targets: [8] },
  alone: { players: [1], targets: [5] },
  abondance: { players: [1], targets: [9, 10, 11, 12] },
  miserie: { players: [1, 2, 3, 4], targets: [0] },
  open_miserie: { players: [1, 2, 3, 4], targets: [0] },
  solo: { players: [1], targets: [ALL_TRICKS] },
  solo_slim: { players: [1], targets: [ALL_TRICKS] },
  // With four aces in one hand they need a trick more.
  troel: { players: [2], targets: [8, 9] },
};

/**
 * Whether what stands in the code agrees with itself and with the rules, so that the page says nothing untrue. The app decides
 * which cards manillen allows and which one is the tip, and nobody can tell from a code who won which trick.
 */
export function isPossible(hand: Hand): boolean {
  const { table, cards, allowed, tip, reason, fallen, points, contract } = hand;
  const shown = shownIn(hand);
  if (new Set(shown).size !== shown.length || shown.some((card) => !ALL_CARDS.includes(card))) return false;
  if (fallen.length !== 4 * tricksBefore(hand) || !canBeMissing(hand) || !canLead(hand)) return false;
  if (!reason || !allowed.includes(tip)) return false;
  // Whoever has the suit that was led has to follow it, in both games.
  const following = cards.filter((card) => table.length > 0 && suitOf(card) === suitOf(table[0].card));
  // The partner in a troel opens with the ace or the heart that made them partner, which is their highest trump.
  const opensTroel = contract?.type === "troel" && !table.length && !tricksBefore(hand);
  const playable = opensTroel ? cards.filter((card) => suitOf(card) === hand.trump).slice(-1) : following.length ? following : cards;
  if (!allowed.every((card) => playable.includes(card))) return false;
  // Only whoever follows in manillen can be asked for more.
  if ((contract || !table.length) && allowed.length !== playable.length) return false;
  if (!isReasonTrue(hand)) return false;
  if (contract) return isPossibleInWiezen(hand, contract);
  return shown.every((card) => rankOf(card) >= LOWEST_IN_MANILLEN) && points?.[0]! + points?.[1]! === fallen.reduce((sum, card) => sum + pointsOf(card), 0);
}

const OTHERS: Seat[][] = [[1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]];
/** How many cards a player still has. The sender has not played in this trick. */
const countOf = (seat: Seat, { cards, table }: Hand) => cards.length - (table.some((each) => each.seat === seat) ? 1 : 0);

/** Whether nobody shows a card of a suit that they are said to miss, and whoever did not follow in this trick misses that suit. */
function canBeMissing(hand: Hand): boolean {
  const { table, open } = hand;
  return (
    !open.some(({ seat, cards }) => cards.some((card) => misses(hand, seat, card))) &&
    table.every(({ seat, card }) => !misses(hand, seat, card) && (suitOf(card) === suitOf(table[0].card) || misses(hand, seat, table[0].card))) &&
    // Any one, two or three of the others can have enough cards between them, so everybody has the right number.
    OTHERS.every((seats) => new Set(seats.flatMap((seat) => mayHave(seat, hand))).size >= seats.reduce<number>((sum, seat) => sum + countOf(seat, hand), 0))
  );
}

/** Whether this trick can start where it did. After the first one somebody leads who has won a trick, which only wiezen tells. */
function canLead(hand: Hand): boolean {
  const { table, dealer, contract } = hand;
  const leader = ((SEATS.length - table.length) % SEATS.length) as Seat;
  if (tricksBefore(hand)) return !contract || contract.tricks[leader] > 0;
  if (contract?.type === "troel") return contract.declarers.includes(leader) && leader !== contract.caller;
  if (contract && ["abondance", "solo", "solo_slim"].includes(contract.type)) return leader === contract.declarers[0];
  return leader === (dealer + 1) % SEATS.length;
}

function isPossibleInWiezen(hand: Hand, { type, declarers, target, tricks, caller }: Contract): boolean {
  const { trump, table, cards, open, turned } = hand;
  const isMiserie = type === "miserie" || type === "open_miserie";
  const holders = [{ seat: 0, cards }, ...open, ...table.map(({ seat, card }) => ({ seat, cards: [card] }))];
  const holderOf = (card: Card) => holders.find((each) => each.cards.includes(card))?.seat;
  return (
    RULES[type].players.includes(declarers.length) && RULES[type].targets.includes(target) && isMiserie === (trump === null) &&
    (caller === undefined || declarers.includes(caller)) &&
    // A miserie stops when everybody who plays it has a trick.
    (!isMiserie || declarers.some((seat) => !tricks[seat])) &&
    tricks.reduce((sum, each) => sum + each, 0) + cards.length === ALL_TRICKS &&
    ALL_CARDS.includes(turned!) && dealtTo(hand).every(({ card, seat }) => (holderOf(card) ?? seat) === seat) &&
    // Trump is the turned suit in the two lowest contracts. A solo slim of an old version of the app could name another.
    (!["together", "alone"].includes(type) || suitOf(turned!) === trump) &&
    // Four aces in one hand make hearts trump.
    (type !== "troel" || target === 8 || trump === SUITS.indexOf("hearts"))
  );
}

/** Whether what the page says with the reason of the tip is true of these cards. */
export function isReasonTrue(hand: Hand): boolean {
  const { reason, table, allowed, contract } = hand;
  if (reason === "no_choice" || allowed.length === 1) return reason === "no_choice" && allowed.length === 1;
  // Which card is missed least is for the app to say.
  if (reason === "spare") return true;
  if (contract?.target === 0) return isTrueInMiserie(hand, contract);
  return table.length ? isTrueOnTrick(hand) : isTrueForLead(hand);
}

function isTrueInMiserie(hand: Hand, contract: Contract): boolean {
  const { reason, tip, table, allowed } = hand;
  const best = table.length ? highestOf(hand) : undefined;
  const takes = (card: Card) => best !== undefined && beats(card, best.card, hand);
  const plays = (seat: Seat) => canMakeMiserie(seat, contract);
  const isUnder = best !== undefined && !takes(tip) && suitOf(tip) === suitOf(best.card);
  const highest = best?.card ?? tip;
  const isTheirs = isUnder && plays(best.seat) && !isSurelyBeaten(best.card, hand);
  switch (reason) {
    case "lead_safe": return plays(0) && !best && !isHigh(tip, hand);
    case "duck": return plays(0) && !!best && !takes(tip);
    case "cannot_duck": return plays(0) && allowed.every(takes);
    case "let_them_take": return isTheirs;
    case "miserie_to_come": return (isUnder ? !isTheirs : !best) && rankOf(highest) <= SIX && mayHaveToGoOver(highest, hand).length > 0;
    case "miserie_has_to": return (isUnder || !best) && surelyGoesOver(highest, hand) !== undefined;
    // With this the app only shows its card, because nothing on the table says why.
    case "unexplained": return !plays(0);
    default: return reason === "shed_high" && isHigh(tip, hand);
  }
}

/** Whether the hand has no lower card of the same suit as the tip. */
const isLowest = (hand: Hand) => !hand.cards.some((card) => suitOf(card) === suitOf(hand.tip) && beats(hand.tip, card, hand));

function isTrueOnTrick(hand: Hand): boolean {
  const { reason, tip, table, allowed, contract } = hand;
  const best = highestOf(hand);
  const isOver = beats(tip, best.card, hand);
  const isPartner = isOurs(best.seat, contract);
  const points = contract ? 0 : pointsOf(tip);
  const mayLose = (card: Card) => SEATS.slice(1).some((seat) => mayGoOver(seat, card, hand));
  switch (reason) {
    case "go_over": return isOver && !isPartner;
    case "win_trick": return isOver && !isPartner && table.length === SEATS.length - 1;
    case "lowest_over_partner": return isOver && isPartner && isLowest(hand);
    case "harder_to_beat": return isOver && isPartner && isHarderToBeat(hand, best.card);
    case "take_lead": return isOver && isPartner && !mayLose(tip);
    case "leave_to_partner": return !isOver && isPartner;
    // Points can also go along on a card that goes over the partner's.
    case "risk_points": return isPartner && points > 0 && mayLose(isOver ? tip : best.card);
    case "feed_partner": return isPartner && points > 0 && !mayLose(best.card);
    case "give_little": return !isOver && !isPartner && !contract && points <= LITTLE;
    case "cheapest": return !isOver && !isPartner && !contract && allowed.every((card) => pointsOf(card) >= points);
    case "partner_to_come": return !isOver && !isPartner && points > 0 && mayGoOver(PARTNER, best.card, hand);
    case "cannot_win": return !isPartner && !!contract && isLowest(hand) && !allowed.some((card) => beats(card, best.card, hand));
    default: return reason === "save_high" && !isOver && !!contract && !isHigh(tip, hand) && allowed.some((card) => isHigh(card, hand));
  }
}

/** Whether somebody of the other side who still has to play may go over the partner's card and not over the tip. */
const isHarderToBeat = (hand: Hand, partners: Card) =>
  toPlay(hand).some(
    (seat) => !isOurs(seat, hand.contract) && mayHave(seat, hand).some((other) => beats(other, partners, hand) && !beats(other, hand.tip, hand)),
  );

function isTrueForLead(hand: Hand): boolean {
  const { reason, tip, cards, trump, contract } = hand;
  const higher = higherWithOthers(tip, hand);
  const isHighest = cards.every((card) => strength(card, hand) <= strength(tip, hand));
  const kept = bestLeft(tip, hand);
  switch (reason) {
    case "lead_master": return !higher.length;
    case "lead_trump": return suitOf(tip) === trump;
    // The page names that one card, which somebody of the other side may have, and the card in the hand that is the highest after it.
    case "lead_high":
      return higher.length === 1 && kept !== undefined && higherWithOthers(kept, hand).length === 1 &&
        SEATS.some((seat) => !isOurs(seat, contract) && mayHave(seat, hand).includes(higher[0]));
    case "lead_low": return !isHighest;
    case "lead_lone": return kept === undefined && !cards.some((card) => suitOf(card) === trump);
    // The highest card of the hand. With the first the others have one over it, and with the last more.
    case "lead_strong": return isHighest && higher.length === 1;
    default: return reason === "nothing_better" && isHighest && higher.length > 1;
  }
}
