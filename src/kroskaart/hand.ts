// A hand that somebody asks about, and what everybody at the table can know of it.

/** The suits and the cards from two to ace, in the order of the app. A card is 13 times its suit and then its rank. */
export const SUITS = ["spades", "hearts", "clubs", "diamonds"] as const;
export type Card = number;
export const suitOf = (card: Card) => Math.floor(card / 13);
/** 0 is a two and 12 an ace. */
export const rankOf = (card: Card) => card % 13;

export const TEN = 8;
export const ACE = 12;
/** What a card counts for in manillen: the ten 5, and from the ace down 4, 3, 2 and 1. */
export const pointsOf = (card: Card) => (rankOf(card) === TEN ? 5 : Math.max(0, rankOf(card) - TEN));

/** The numbers of these are in the links that people have sent, so they never change. New ones go at the end. */
export const REASONS = [
  "lead_master", "lead_trump", "lead_low", "lead_high", "win_trick", "go_over", "feed_partner", "leave_to_partner",
  "give_little", "duck", "cannot_duck", "let_them_take", "shed_high", "risk_points", "cheapest", "spare", "no_choice",
  "save_high", "lead_safe", "partner_to_come", "lead_strong", "nothing_better", "lowest_over_partner", "harder_to_beat",
  "take_lead", "cannot_win", "lead_lone", "miserie_to_come", "miserie_has_to", "unexplained",
] as const;
export const CONTRACTS = ["together", "alone", "abondance", "miserie", "open_miserie", "solo", "solo_slim", "troel"] as const;
export type Reason = (typeof REASONS)[number];
export type ContractType = (typeof CONTRACTS)[number];

/** Who sent the hand sits at 0. The others follow clockwise: Jef, Maria and Lowie. */
export type Seat = 0 | 1 | 2 | 3;
export const SEATS: readonly Seat[] = [0, 1, 2, 3];

export interface Contract {
  type: ContractType;
  declarers: Seat[];
  /** The tricks that the declarers need, 0 for a miserie. */
  target: number;
  /** The tricks that each seat has. */
  tricks: number[];
  /** In a troel: who has the three aces, or all four. */
  caller?: Seat;
}

export interface Hand {
  /** The suit, or null without trump. */
  trump: number | null;
  /** What lies on the table, in the order in which it was played. */
  table: { seat: Seat; card: Card }[];
  /** From low to high, by number. */
  cards: Card[];
  /** The cards that the rules allow here, in the same order. */
  allowed: Card[];
  /** What the app would play, and why. */
  tip: Card;
  reason: Reason;
  /** What everybody at the table knows by now. */
  dealer: Seat;
  /** The cards of the tricks before this one, from low to high by number. */
  fallen: Card[];
  /** The suits that a player no longer has, because they did not follow or trump when they had to. */
  missing: { seat: Seat; suits: number[] }[];
  /** Manillen: the card points of this deal, of us and of them. */
  points?: [number, number];
  /** Wiezen. */
  contract?: Contract;
  /** Wiezen: the last card that was dealt, which everybody saw. Its suit is trump in the lower contracts. */
  turned?: Card;
  /** The cards that lie open in an open miserie. */
  open: { seat: Seat; cards: Card[] }[];
}

const DECK = 52;
export const ALL_TRICKS = 13;
/** Manillen is played with the seven and higher, eight cards each. */
export const LOWEST_IN_MANILLEN = 5;
const MANILLEN_HAND = 8;
export const ALL_CARDS: Card[] = Array.from({ length: DECK }, (_, card) => card);

/** The cards that the game is played with. */
export const deckOf = (contract?: Contract) => (contract ? ALL_CARDS : ALL_CARDS.filter((card) => rankOf(card) >= LOWEST_IN_MANILLEN));
/** The cards that lie on the table, in the hand or open. */
export const shownIn = ({ table, cards, open }: Hand) => [...table.map(({ card }) => card), ...cards, ...open.flatMap((each) => each.cards)];
/** How many tricks were played before this one. The sender has not played yet. */
export const tricksBefore = ({ contract, cards }: Pick<Hand, "contract" | "cards">) => (contract ? ALL_TRICKS : MANILLEN_HAND) - cards.length;

/** The cards that a player may still have, as far as everybody at the table can know. */
export function mayHave(seat: Seat, hand: Hand): Card[] {
  const lies = hand.open.find((each) => each.seat === seat);
  if (lies) return lies.cards;
  const known = dealtTo(hand);
  return unseenIn(hand).filter((card) => !misses(hand, seat, card) && known.every((each) => each.card !== card || each.seat === seat));
}
const unseenIn = (hand: Hand) => deckOf(hand.contract).filter((card) => !shownIn(hand).includes(card) && !hand.fallen.includes(card));
/** Whether a player showed that they have no card of this suit any more. */
export const misses = ({ missing }: Hand, seat: Seat, card: Card) => missing.some((each) => each.seat === seat && each.suits.includes(suitOf(card)));

/** Who got which card, as far as everybody saw: the dealer the turned one, and the two of a troel their aces. */
export function dealtTo({ trump, dealer, turned, contract }: Hand): { card: Card; seat: Seat }[] {
  if (!contract) return [];
  const { caller, declarers, target } = contract;
  const partner = declarers.find((seat) => seat !== caller)!;
  const aces = SUITS.map((_, suit) => ({ card: suit * 13 + ACE, seat: suit === trump && target === 8 ? partner : caller! }));
  return [{ card: turned!, seat: dealer }, ...(caller === undefined ? [] : aces)];
}
/** The cards that everybody knows another player still has. An open hand speaks for itself. */
export function stillWith(seat: Seat, hand: Hand): Card[] {
  const unseen = unseenIn(hand);
  return [...new Set(dealtTo(hand).filter((each) => each.seat === seat && unseen.includes(each.card)).map(({ card }) => card))];
}
