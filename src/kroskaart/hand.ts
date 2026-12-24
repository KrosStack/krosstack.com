// A hand that somebody asks about, as it stands in the code behind the # of a link from KrosKaart. The README tells how the
// code is built. Anybody can change a link, so a code that breaks one of the rules here gives no hand at all.

/** The suits and the cards from two to ace, in the order of the app. A card is 13 times its suit and then its rank. */
export const SUITS = ["spades", "hearts", "clubs", "diamonds"] as const;
export type Card = number;
export const suitOf = (card: Card) => Math.floor(card / 13);
/** 0 is a two and 12 an ace. */
export const rankOf = (card: Card) => card % 13;

/** The numbers of these are in the links that people have sent, so they never change. New ones go at the end. */
export const REASONS = [
  "lead_master", "lead_trump", "lead_low", "lead_high", "win_trick", "go_over", "feed_partner", "leave_to_partner",
  "give_little", "duck", "cannot_duck", "let_them_take", "shed_high", "risk_points", "cheapest", "spare", "no_choice",
  "save_high", "lead_safe", "partner_to_come",
] as const;
export const CONTRACTS = ["together", "alone", "abondance", "miserie", "open_miserie", "solo", "solo_slim", "troel"] as const;
/** How an allowed card does next to the tip: clearly worse or about as well when the app plays the deal out many times, or
 *  just the same, because nobody else has a card between the two. These numbers never change either. */
export const RESULTS = ["worse", "close", "same"] as const;
export type Reason = (typeof REASONS)[number];
export type Result = (typeof RESULTS)[number];
type ContractType = (typeof CONTRACTS)[number];

/** Who sent the hand sits at 0. The others follow clockwise: Jef, Maria and Lowie. */
export type Seat = 0 | 1 | 2 | 3;

export interface Contract {
  type: ContractType;
  declarers: Seat[];
  /** The tricks that the declarers need, 0 for a miserie. */
  target: number;
  /** The tricks that each seat has. */
  tricks: number[];
}

export interface Hand {
  /** The suit, or null without trump. */
  trump: number | null;
  /** What lies on the table, in the order in which it was played. */
  table: { seat: Seat; card: Card }[];
  /** From low to high, by number. */
  cards: Card[];
  /** The allowed cards, with why somebody would play each of them. */
  allowed: Map<Card, { reason: Reason; result: Result }>;
  tip: Card;
  /** Manillen: the card points of this deal, of us and of them. */
  points?: [number, number];
  /** Wiezen. */
  contract?: Contract;
  /** The cards that lie open in an open miserie. */
  open: { seat: Seat; cards: Card[] }[];
}

const VERSION = "1";
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/** The digits of the check, so that a code never ends in a mark that a chat leaves out of the link. */
const CHECK_DIGITS = 32;
const DECK = 52;
const ALL_POINTS = 60;
const ALL_TRICKS = 13;
/** Manillen is played with the seven and higher, eight cards each. */
const LOWEST_IN_MANILLEN = 5;
const MANILLEN_HAND = 8;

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
  const cards = (): Card[] => Array.from({ length: DECK }, (_, card) => card).filter(() => number(1) === 1);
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
  const allowed = cards.filter(() => number(1) === 1);
  const tip = cards[number(4)];
  const hand: Hand = {
    trump: trump === SUITS.length ? null : trump,
    // The sender is next, so whoever played last sits right before them.
    table: played.map((card, i) => ({ seat: (4 - played.length + i) as Seat, card })),
    cards,
    allowed: new Map(allowed.map((card) => [card, { reason: REASONS[number(5)], result: RESULTS[number(2)] }])),
    tip,
    open: [],
  };
  if (isWiezen) {
    const type = CONTRACTS[number(3)];
    const seats = number(4);
    const declarers = ([0, 1, 2, 3] as const).filter((seat) => (seats >> (3 - seat)) & 1);
    hand.contract = { type, declarers, target: number(4), tricks: [number(4), number(4), number(4), number(4)] };
    if (type === "open_miserie") hand.open = declarers.filter((seat) => seat !== 0).map((seat) => ({ seat, cards: cardsIn() }));
  } else {
    hand.points = [number(6), number(6)];
  }
  return trump <= SUITS.length && isDone() && isPossible(hand) ? hand : null;
}

/** How many play a contract. Everybody can say miserie, each for themselves. */
const PLAYERS: Record<ContractType, readonly number[]> = {
  together: [2], alone: [1], abondance: [1], miserie: [1, 2, 3, 4], open_miserie: [1, 2, 3, 4], solo: [1], solo_slim: [1], troel: [2],
};

/** Whether the game can come to this hand. */
function isPossible({ trump, table, cards, allowed, tip, points, contract, open }: Hand): boolean {
  const shown = [...table.map(({ card }) => card), ...cards, ...open.flatMap((each) => each.cards)];
  if (new Set(shown).size !== shown.length || shown.some((card) => !(card < DECK))) return false;
  const plays = [...allowed].map(([card, play]) => ({ card, ...play }));
  if (plays.some(({ reason, result }) => !reason || !result)) return false;
  // Only a card of the same suit can do the same as the tip.
  if (allowed.get(tip)?.result !== "same" || plays.some(({ card, result }) => result === "same" && suitOf(card) !== suitOf(tip))) return false;
  // Whoever has the suit that was led has to follow it, in both games.
  const follows = (card: Card) => table.length > 0 && suitOf(card) === suitOf(table[0].card);
  if (cards.some(follows) && !plays.every(({ card }) => follows(card))) return false;
  // Whoever leads may choose any card, unless the contract asks for one of them.
  if (!table.length && allowed.size !== cards.length && allowed.size !== 1) return false;
  if (points) return cards.length <= MANILLEN_HAND && shown.every((card) => rankOf(card) >= LOWEST_IN_MANILLEN) && points[0] + points[1] <= ALL_POINTS;
  if (!contract) return false;
  const { type, declarers, target, tricks } = contract;
  const isMiserie = type === "miserie" || type === "open_miserie";
  const hasPlayed = (seat: Seat) => table.some((each) => each.seat === seat);
  return (
    PLAYERS[type].includes(declarers.length) &&
    isMiserie === (trump === null) && isMiserie === (target === 0) && target <= ALL_TRICKS &&
    tricks.reduce((sum, each) => sum + each, 0) + cards.length === ALL_TRICKS &&
    open.every((each) => each.cards.length === cards.length - (hasPlayed(each.seat) ? 1 : 0))
  );
}
