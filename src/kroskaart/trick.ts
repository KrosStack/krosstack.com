// What anybody at the table can see of a trick: which card goes over which, what may still come, and which cards are alike.
import { SEATS, TEN, deckOf, mayHave, pointsOf, rankOf, suitOf, type Card, type Contract, type Hand, type Seat } from "./hand.ts";

const QUEEN = 10;

export type Game = Pick<Hand, "contract" | "trump">;
/** In manillen the ten goes over the ace. */
export const strength = (card: Card, { contract }: Game) => (!contract && rankOf(card) === TEN ? TEN + 5 : rankOf(card));
/** A jack or higher in wiezen, as the app has it. In manillen the king, the ace and the ten. */
export const isHigh = (card: Card, game: Game) => strength(card, game) > (game.contract ? TEN : QUEEN);
/** Whether a card goes over another one that lies on the table. */
export const beats = (card: Card, other: Card, game: Game) =>
  suitOf(card) === suitOf(other) ? strength(card, game) > strength(other, game) : suitOf(card) === game.trump;
/** The highest card on the table, and who played it. */
export const highestOf = (hand: Hand) => hand.table.reduce((best, each) => (beats(each.card, best.card, hand) ? each : best));
/** What may still come after the sender in this trick. */
export const toCome = (hand: Hand) => SEATS.slice(1, SEATS.length - hand.table.length).flatMap((seat) => mayHave(seat, hand));
export const canBeBeaten = (card: Card, hand: Hand) => toCome(hand).some((other) => beats(other, card, hand));
/** Whether everybody can see that an open hand has to go over a card, because all that it has of that suit is higher. */
export const isOpenlyBeaten = (card: Card, hand: Hand) =>
  hand.open.some(({ seat, cards }) => {
    const following = cards.filter((other) => suitOf(other) === suitOf(card));
    return seat < SEATS.length - hand.table.length && following.length > 0 && following.every((other) => beats(other, card, hand));
  });

/** The cards of a suit that were not played yet, from low to high. */
export const leftIn = (suit: number, hand: Hand) => {
  const played = [...hand.fallen, ...hand.table.map(({ card }) => card)];
  return deckOf(hand.contract)
    .filter((card) => suitOf(card) === suit && !played.includes(card))
    .sort((a, b) => strength(a, hand) - strength(b, hand));
};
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
