// A hand that somebody asks about, as it stands in the code behind the # of a link from KrosKaart. The README tells how the
// code is built. Anybody can change a link, so a code that breaks one of the rules here gives no hand at all.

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
  "save_high", "lead_safe", "partner_to_come", "lead_strong",
] as const;
export const CONTRACTS = ["together", "alone", "abondance", "miserie", "open_miserie", "solo", "solo_slim", "troel"] as const;
export type Reason = (typeof REASONS)[number];
type ContractType = (typeof CONTRACTS)[number];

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

const VERSION = "1";
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/** The digits of the check, so that a code never ends in a mark that a chat leaves out of the link. */
const CHECK_DIGITS = 32;
const DECK = 52;
const ALL_TRICKS = 13;
/** Manillen is played with the seven and higher, eight cards each. */
const LOWEST_IN_MANILLEN = 5;
const MANILLEN_HAND = 8;
const ALL_CARDS: Card[] = Array.from({ length: DECK }, (_, card) => card);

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

/** The cards that the game is played with. */
export const deckOf = (contract?: Contract) => (contract ? ALL_CARDS : ALL_CARDS.filter((card) => rankOf(card) >= LOWEST_IN_MANILLEN));
/** The cards that lie on the table, in the hand or open. */
const shownIn = ({ table, cards, open }: Hand) => [...table.map(({ card }) => card), ...cards, ...open.flatMap((each) => each.cards)];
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
const misses = ({ missing }: Hand, seat: Seat, card: Card) => missing.some((each) => each.seat === seat && each.suits.includes(suitOf(card)));

/** Who got which card, as far as everybody saw: the dealer the turned one, and the two of a troel their aces. */
function dealtTo({ trump, dealer, turned, contract }: Hand): { card: Card; seat: Seat }[] {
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

/** The reasons for a lead, and those that only fit whoever leads or follows. The others go with both. */
const LEADS: readonly Reason[] = ["lead_master", "lead_trump", "lead_low", "lead_high", "lead_safe", "lead_strong"];
const EITHER: readonly Reason[] = ["no_choice", "spare", "shed_high", "let_them_take"];
/** Whether a reason belongs to this moment of the trick. Whether the tip is a good one is for the app to say. */
function isReasonInPlace({ reason, table, allowed }: Hand): boolean {
  if ((reason === "no_choice") !== (allowed.length === 1)) return false;
  if (reason === "win_trick") return table.length === SEATS.length - 1;
  return EITHER.includes(reason) || LEADS.includes(reason) === !table.length;
}

/**
 * Whether what stands in the code agrees with itself and with the rules, so that the page says nothing untrue. The app decides
 * which cards manillen allows, and nobody can tell from a code who won which trick.
 */
function isPossible(hand: Hand): boolean {
  const { table, cards, allowed, tip, reason, fallen, points, contract } = hand;
  const shown = shownIn(hand);
  if (new Set(shown).size !== shown.length || shown.some((card) => !(card < DECK))) return false;
  if (fallen.length !== 4 * tricksBefore(hand) || !canBeMissing(hand) || !canLead(hand)) return false;
  if (!reason || !isReasonInPlace(hand) || !allowed.includes(tip)) return false;
  // Whoever has the suit that was led has to follow it, in both games.
  const following = cards.filter((card) => table.length > 0 && suitOf(card) === suitOf(table[0].card));
  // The partner in a troel opens with the ace or the heart that made them partner, which is their highest trump.
  const opensTroel = contract?.type === "troel" && !table.length && !tricksBefore(hand);
  const playable = opensTroel ? cards.filter((card) => suitOf(card) === hand.trump).slice(-1) : following.length ? following : cards;
  if (!allowed.every((card) => playable.includes(card))) return false;
  // Only whoever follows in manillen can be asked for more.
  if ((contract || !table.length) && allowed.length !== playable.length) return false;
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
    turned! < DECK && dealtTo(hand).every(({ card, seat }) => (holderOf(card) ?? seat) === seat) &&
    // Trump is the turned suit in the two lowest contracts. A solo slim of an old version of the app could name another.
    (!["together", "alone"].includes(type) || suitOf(turned!) === trump) &&
    // Four aces in one hand make hearts trump.
    (type !== "troel" || target === 8 || trump === SUITS.indexOf("hearts"))
  );
}
