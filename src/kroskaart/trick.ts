// What anybody at the table can see of a trick: which card goes over which, what may still come, and which cards are alike.
import { SEATS, TEN, deckOf, mayHave, pointsOf, rankOf, stillWith, suitOf, type Card, type Contract, type Hand, type Seat } from "./hand.ts";

const QUEEN = 10;

export type Game = Pick<Hand, "contract" | "trump">;
/** In manillen the ten goes over the ace. */
export const strength = (card: Card, { contract }: Game) => (!contract && rankOf(card) === TEN ? TEN + 5 : rankOf(card));
/** A jack or higher in wiezen, as the app has it. In manillen the king, the ace and the ten. */
export const isHigh = (card: Card, game: Game) => strength(card, game) > (game.contract ? TEN : QUEEN);
/** What the app calls high when it tells why a low card is led: a jack or higher, and so the ten of manillen too. */
export const isJackOrHigher = (card: Card, game: Game) => strength(card, game) > TEN;
/** Whether a card goes over another one that lies on the table. */
export const beats = (card: Card, other: Card, game: Game) =>
  suitOf(card) === suitOf(other) ? strength(card, game) > strength(other, game) : suitOf(card) === game.trump;
/** The highest card on the table, and who played it. */
export const highestOf = (hand: Hand) => hand.table.reduce((best, each) => (beats(each.card, best.card, hand) ? each : best));

/** Whether somebody still has to play in this trick, and may go over a card then. */
export const mayGoOver = (seat: Seat, card: Card, hand: Hand) => seat < SEATS.length - hand.table.length && mayHave(seat, hand).some((other) => beats(other, card, hand));

/** Whether somebody plays a miserie and has no trick yet. */
export const canMakeMiserie = (seat: Seat, contract?: Contract) => contract?.target === 0 && contract.declarers.includes(seat) && !contract.tricks[seat];

/** The cards that everybody can see that another player has. */
const seenWith = (seat: Seat, hand: Hand) => hand.open.find((each) => each.seat === seat)?.cards ?? stillWith(seat, hand);

/** Who still has to play in this trick, in their turn. */
export const toPlay = ({ table }: Hand) => SEATS.slice(1, SEATS.length - table.length);

const isOpen = (seat: Seat, { open }: Hand) => open.some((each) => each.seat === seat);
const isUnder = (card: Card, other: Card, hand: Hand) => suitOf(card) === suitOf(other) && beats(other, card, hand);
/** The cards that these players certainly have between them, because nobody else can have them. */
const surelyWith = (seats: Seat[], hand: Hand) => {
  const elsewhere = SEATS.slice(1).filter((seat) => !seats.includes(seat)).flatMap((seat) => mayHave(seat, hand));
  return seats.flatMap((seat) => mayHave(seat, hand)).filter((card) => !elsewhere.includes(card));
};
/** Whether at least one of these players certainly follows the suit of a card, and none of them can stay under it. */
const oneHasToGoOver = (seats: Seat[], card: Card, hand: Hand) =>
  surelyWith(seats, hand).some((other) => suitOf(other) === suitOf(card)) && !seats.some((seat) => mayHave(seat, hand).some((other) => isUnder(other, card, hand)));
/** The lowest card over another one that these players can have. */
const lowestOver = (seats: Seat[], card: Card, hand: Hand) =>
  seats.flatMap((seat) => mayHave(seat, hand)).filter((other) => beats(other, card, hand)).reduce((lowest, other) => (isUnder(other, lowest, hand) ? other : lowest));

/**
 * The lowest card that can be the highest once these players have played on a card. It is another one as soon as one of them has
 * nothing under it, also when nobody can tell which one: a card that is in no other hand lies with either of them.
 */
function lowestAfter(seats: Seat[], card: Card, hand: Hand): Card {
  const after = (some: Seat[], lowest: Card) => (oneHasToGoOver(some, lowest, hand) ? lowestOver(some, lowest, hand) : lowest);
  const oneByOne = seats.reduce((lowest, seat) => after([seat], lowest), card);
  return oneByOne === card ? after(seats, card) : oneByOne;
}

/** Whether everybody can see that somebody who still has to play goes over a card. */
export const isSurelyBeaten = (card: Card, hand: Hand) => lowestAfter(toPlay(hand), card, hand) !== card;

/** Who still has to play before somebody in this trick. */
const before = (seat: Seat, hand: Hand) => toPlay(hand).filter((each) => each < seat);
/** Whether one of these players goes over a card whatever the others do: nobody who plays in between can have a card that their lowest one stays under. */
const oneIsSureToGoOver = (seats: Seat[], card: Card, hand: Hand) =>
  oneHasToGoOver(seats, card, hand) &&
  !before(Math.max(...seats) as Seat, hand).some((between) => !seats.includes(between) && mayGoOver(between, lowestOver(seats, card, hand), hand));
const miseriesToCome = (hand: Hand) => toPlay(hand).filter((seat) => canMakeMiserie(seat, hand.contract));

/** The last miserie player whose open hand shows that they go over a card. That a hidden hand has to takes counting, and is not said. */
export const surelyGoesOver = (card: Card, hand: Hand) => miseriesToCome(hand).findLast((seat) => isOpen(seat, hand) && oneIsSureToGoOver([seat], card, hand));

/**
 * The miserie players with a hidden hand for whom the cards in sight leave it open whether they go over a card. Whoever surely has
 * a lower one does not have to. Nobody says "may" of an open hand: players read that as untrue when all its cards are higher. The
 * same goes for several of them of whom one surely goes over it, when only which one is unknown. And "they" can only be all of them
 * who still have to play, because nobody can tell which two of three are meant.
 */
export function mayHaveToGoOver(card: Card, hand: Hand): Seat[] {
  const toCome = miseriesToCome(hand);
  const seats = toCome.filter((seat) => {
    const lowest = lowestAfter(before(seat, hand), card, hand);
    return !isOpen(seat, hand) && mayGoOver(seat, lowest, hand) && !surelyWith([seat], hand).some((other) => isUnder(other, lowest, hand)) && !oneIsSureToGoOver([seat], card, hand);
  });
  return seats.length > 1 && (seats.length < toCome.length || oneIsSureToGoOver(seats, card, hand)) ? [] : seats;
}

/** What may still come on a card in this trick. Whoever is known to have the suit that was led has to follow it. */
function toComeOn(card: Card, hand: Hand): Card[] {
  const isLed = (other: Card) => suitOf(other) === suitOf(hand.table.length ? hand.table[0].card : card);
  const cards = toPlay(hand).flatMap((seat) => {
    const may = mayHave(seat, hand);
    return seenWith(seat, hand).some(isLed) ? may.filter(isLed) : may;
  });
  return [...new Set(cards)];
}
/** The cards of its suit that may still go over a card in this trick, from high to low. */
export const higherToCome = (card: Card, hand: Hand) =>
  toComeOn(card, hand).filter((other) => suitOf(other) === suitOf(card) && beats(other, card, hand)).sort((a, b) => strength(b, hand) - strength(a, hand));
/** Whether somebody may still trump a card in this trick. */
export const canBeTrumped = (card: Card, hand: Hand) => toComeOn(card, hand).some((other) => suitOf(other) !== suitOf(card) && beats(other, card, hand));

/** What an open hand has to play in this trick, as everybody can see: its only card of the suit that was led. */
const mustFall = ({ table, open }: Hand) =>
  open.flatMap(({ seat, cards }) => {
    const following = cards.filter((card) => table.length && suitOf(card) === suitOf(table[0].card));
    return seat < SEATS.length - table.length && following.length === 1 ? following : [];
  });
/** The cards that the others still have over a card of the same suit, from low to high. */
export const higherWithOthers = (card: Card, hand: Hand) => leftIn(suitOf(card), hand).filter((other) => !hand.cards.includes(other) && beats(other, card, hand));
/** The cards that the others still have under a card of the same suit, from high to low. */
export const lowerWithOthers = (card: Card, hand: Hand) => leftIn(suitOf(card), hand).filter((other) => !hand.cards.includes(other) && beats(card, other, hand)).reverse();
/** Those of them that the card can still go over in a later trick. */
export const lowerLater = (card: Card, hand: Hand) => lowerWithOthers(card, hand).filter((other) => !mustFall(hand).includes(other));

/** The cards of a suit that were not played yet, from low to high. */
export const leftIn = (suit: number, hand: Hand) => {
  const played = [...hand.fallen, ...hand.table.map(({ card }) => card)];
  return deckOf(hand.contract)
    .filter((card) => suitOf(card) === suit && !played.includes(card))
    .sort((a, b) => strength(a, hand) - strength(b, hand));
};
/** The best card of its suit that stays in the hand when a card is played. */
export const bestLeft = (card: Card, hand: Hand): Card | undefined => leftIn(suitOf(card), hand).filter((other) => other !== card && hand.cards.includes(other)).at(-1);
const isWorthTheSame = (card: Card, other: Card, { contract }: Hand) => !!contract || pointsOf(card) === pointsOf(other);

/** Whether a card lies between two others of its suit, in the order of the game. */
export function isBetween(card: Card, one: Card, other: Card, game: Game): boolean {
  if ([one, other].some((each) => suitOf(each) !== suitOf(card))) return false;
  return (strength(card, game) - strength(one, game)) * (strength(other, game) - strength(card, game)) > 0;
}

/** Whether two cards of one suit do the same, because nobody else has a card between them. */
function areNeighbours(card: Card, other: Card, hand: Hand): boolean {
  const left = leftIn(suitOf(card), hand);
  const [from, to] = [left.indexOf(card), left.indexOf(other)].sort((a, b) => a - b);
  return isWorthTheSame(card, other, hand) && left.slice(from, to + 1).every((each) => hand.cards.includes(each));
}

/** Whether a card does just the same as another one in the hand, now and later, for all that anybody can see. */
export function isAsGood(card: Card, other: Card, hand: Hand): boolean {
  const best = hand.table.length ? highestOf(hand).card : undefined;
  if (best !== undefined && beats(card, best, hand) !== beats(other, best, hand)) return false;
  if (suitOf(card) === suitOf(other)) return areNeighbours(card, other, hand);
  // Two suits are alike when the same players have, or may have, the first, the second and every other card of both.
  if ([card, other].some((each) => suitOf(each) === hand.trump)) return false;
  const [suit, otherSuit] = [card, other].map((each) => leftIn(suitOf(each), hand));
  const ownersOf = (each: Card) => SEATS.filter((seat) => (seat ? mayHave(seat, hand) : hand.cards).includes(each)).join();
  const isAlike = suit.length === otherSuit.length && suit.every((each, i) => ownersOf(each) === ownersOf(otherSuit[i]) && isWorthTheSame(each, otherSuit[i], hand));
  return isAlike && areNeighbours(otherSuit[suit.indexOf(card)], other, hand);
}

/** Whether a seat is on the side of whoever sent the hand. */
export function isOurs(seat: Seat, contract?: Contract): boolean {
  if (!contract) return seat % 2 === 0;
  // In a miserie everybody who says it plays for themselves.
  if (contract.target === 0 && contract.declarers.includes(0)) return seat === 0;
  return contract.declarers.includes(seat) === contract.declarers.includes(0);
}

/** The cards from left to right as the app holds them: trump first in wiezen, and the ten on top in manillen. */
export function inHandOrder(cards: readonly Card[], game: Game): Card[] {
  const place = (card: Card) => (game.contract && suitOf(card) === game.trump ? -1 : suitOf(card));
  return [...cards].sort((a, b) => place(a) - place(b) || strength(b, game) - strength(a, game));
}
