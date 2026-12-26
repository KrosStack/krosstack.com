// The cards of Te Gjyshi, laid in rows as in the app. A card is 100 wide. The faces in faces/ come from the app, whose deck
// is drawn after the English pattern of Dmitry Fomin, who put it in the public domain (CC0 1.0,
// https://commons.wikimedia.org/wiki/File:English_pattern_playing_cards_deck.svg).

const CARD = { width: 100, height: 100 / 0.7, corner: 6.6 };
/** The colour of a card before its face has arrived. */
const PAPER = "#fcf7eb";

const SUITS = ["s", "h", "c", "d"] as const;
export type Suit = (typeof SUITS)[number];

const isSuit = (suit: string): suit is Suit => SUITS.some((each) => each === suit);

/** "10d" is the 10 of diamonds; the jokers "bj" and "rj" have no suit. */
export function read(card: string): { rank: string; suit: Suit | null; isRed: boolean } {
  if (card === "bj" || card === "rj") return { rank: "joker", suit: null, isRed: card === "rj" };
  const suit = card.slice(-1);
  const rank = card.slice(0, -1);
  if (!isSuit(suit) || !/^(?:[2-9]|10|[JQKA])$/.test(rank)) throw new Error(`There is no card ${card}`);
  return { rank, suit, isRed: suit === "h" || suit === "d" };
}

/** A hand with more cards than this lies in two rows. */
const ONE_ROW = 7;
/** From one card to the next without covering anything, for a card of 100 wide, and between two rows. */
const APART = 106;
const ROW_GAP = 9;
/** The cloth in front of the rug on a page, and the cards on it, in the measures of the app. */
const CLOTH = { width: 332, small: 80, large: 66 };

/** Gives the address of the face of a card. */
type Face = (card: string) => string;

export interface Laid {
  svg: string;
  width: number;
  height: number;
}

/** Rows of cards in the middle of `width`, all with the same `step` from one card to the next. */
function laid(rows: readonly (readonly string[])[], face: Face, width: number, size: number, step: number): Laid {
  const scale = size / CARD.width;
  const tall = CARD.height * scale;
  const next = tall + ROW_GAP * scale;
  const drawn = rows.map((row, i) => {
    const left = (width - size - step * (row.length - 1)) / 2;
    return row.map((card, j) => {
      const shadow = `<rect x="-0.6" y="-0.2" width="101.2" height="${CARD.height + 1.8}" rx="7.1" fill="#000" opacity="0.3"/>`;
      const paper = `<rect width="100" height="${CARD.height}" rx="${CARD.corner}" fill="${PAPER}"/>`;
      const printed = `<image width="100" height="${CARD.height}" preserveAspectRatio="none" href="${face(card)}"/>`;
      return `<g transform="translate(${left + step * j} ${next * i}) scale(${scale})">${shadow}${paper}${printed}</g>`;
    }).join("");
  });
  return { svg: drawn.join(""), width, height: tall + next * (rows.length - 1) + 2 * scale };
}

const inRows = (cards: readonly string[], rows: number) => {
  const inRow = Math.ceil(cards.length / rows);
  return Array.from({ length: rows }, (_, i) => cards.slice(i * inRow, (i + 1) * inRow));
};

/** A whole hand on the cloth of a page. No row covers another one: half a card looks like a mistake. */
export function onCloth(cards: readonly string[], face: Face): Laid {
  const isLarge = cards.length > ONE_ROW;
  const rows = inRows(cards, isLarge ? 2 : 1);
  const size = isLarge ? CLOTH.large : CLOTH.small;
  const step = Math.min((CLOTH.width - size) / Math.max(1, rows[0].length - 1), (size * APART) / 100);
  return laid(rows, face, CLOTH.width, size, step);
}

/** A whole hand with every card in full, in one row or two: whichever gives the largest cards on this cloth. */
export function inFull(cards: readonly string[], face: Face, width: number, height: number): Laid {
  const sizeIn = (rows: number) => Math.min((100 * width) / (100 + (Math.ceil(cards.length / rows) - 1) * APART), (100 * height) / (rows * (CARD.height + ROW_GAP)));
  const rows = sizeIn(1) >= sizeIn(2) ? 1 : 2;
  const size = sizeIn(rows);
  return laid(inRows(cards, rows), face, width, size, (size * APART) / 100);
}
