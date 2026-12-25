// Reads a hand from the code behind the # of a link from KrosKaart. The README tells how the code is built. Anybody can change
// a link, so a code that does not hold together gives no hand at all.
import { ALL_CARDS, CONTRACTS, REASONS, SEATS, SUITS, deckOf, shownIn, tricksBefore, type Card, type Hand, type Seat } from "./hand.ts";
import { isPossible } from "./possible.ts";

const VERSION = "1";
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/** The digits of the check, so that a code never ends in a mark that a chat leaves out of the link. */
const CHECK_DIGITS = 32;

/** The two last characters of a code: they change with every other character. */
export function checkOf(text: string): string {
  let sum = 7;
  for (const character of text) sum = (sum * 31 + character.charCodeAt(0)) % (CHECK_DIGITS * CHECK_DIGITS);
  return DIGITS[Math.floor(sum / CHECK_DIGITS)] + DIGITS[sum % CHECK_DIGITS];
}

/** Reads numbers of a given size from a text of six bits per character. Past the end it only gives NaN. */
function reader(text: string) {
  let at = 0;
  const bit = () => (DIGITS.indexOf(text[Math.floor(at / 6)] ?? "") >> (5 - (at++ % 6))) & 1;
  const number = (bits: number) => {
    let value = 0;
    for (let i = 0; i < bits; i++) value = value * 2 + bit();
    return at > text.length * 6 ? NaN : value;
  };
  const cards = (from: Card[] = ALL_CARDS): Card[] => from.filter(() => number(1) === 1);
  /** Whether only the empty bits that fill the last character are left. */
  const isDone = () => at <= text.length * 6 && text.length * 6 - at < 6 && number(text.length * 6 - at) === 0;
  return { number, cards, isDone };
}

/** The hand behind the #, or null when the code is broken, too new or not possible in the game. */
export function handIn(hash: string): Hand | null {
  const code = /^#(1[\w-]+)$/.exec(hash)?.[1];
  if (!code || code.length < 4 || !code.startsWith(VERSION) || checkOf(code.slice(0, -2)) !== code.slice(-2)) return null;
  const { number, cards: cardsIn, isDone } = reader(code.slice(1, -2));
  const isWiezen = number(1) === 1;
  const trump = number(3);
  const played = Array.from({ length: number(2) }, () => number(6));
  const cards = cardsIn();
  const hand: Hand = {
    trump: trump === SUITS.length ? null : trump,
    // The sender is next, so whoever played last sits right before them.
    table: played.map((card, i) => ({ seat: (4 - played.length + i) as Seat, card })),
    cards,
    allowed: cards.filter(() => number(1) === 1),
    tip: cards[number(4)],
    reason: REASONS[number(5)],
    missing: SEATS.slice(1).map((seat) => ({ seat, suits: SUITS.map((_, suit) => suit).filter(() => number(1) === 1) })).filter(({ suits }) => suits.length),
    dealer: 0,
    fallen: [],
    open: [],
  };
  if (isWiezen) {
    const type = CONTRACTS[number(3)];
    const seats = number(4);
    const declarers = SEATS.filter((seat) => (seats >> (3 - seat)) & 1);
    hand.contract = { type, declarers, target: number(4), tricks: [number(4), number(4), number(4), number(4)] };
    if (type === "open_miserie") hand.open = declarers.filter((seat) => seat !== 0).map((seat) => ({ seat, cards: cardsIn() }));
    hand.dealer = number(2) as Seat;
    hand.turned = number(6);
    if (type === "troel") hand.contract.caller = number(2) as Seat;
  } else {
    hand.dealer = number(2) as Seat;
    hand.points = [number(6), number(6)];
  }
  if (tricksBefore(hand)) hand.fallen = cardsIn(deckOf(hand.contract).filter((card) => !shownIn(hand).includes(card)));
  return trump <= SUITS.length && isDone() && isPossible(hand) ? hand : null;
}
