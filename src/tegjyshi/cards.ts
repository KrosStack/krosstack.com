// The cards of Te Gjyshi, printed and laid in rows as in the app. A card is 100 wide. The signs and the jokers in faces/ come
// from the app. Its jokers are those of the Atlas deck of Dmitry Fomin, who put them in the public domain (CC0 1.0,
// https://commons.wikimedia.org/wiki/File:Atlas_deck_joker_red.svg).
import { line } from "./letters";

const CARD = { width: 100, height: 100 / 0.7, corner: 6.6 };
export const PAPER = "#fbf7ec";
export const INK = "#17161a";
export const RED = "#cb1520";
/** Where the value and the signs are and how large, as in the app's Print.kt. A ten is narrower, or the next card would lie on it. */
const PRINT = { edge: 5.5, value: 52, wideValue: 46, ten: 0.6, capital: 0.67, sign: 24, signTop: 50.5, large: 53, largeEdge: 8 };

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

/** Gives the address of the picture of a suit or of a joker. */
type Face = (name: Suit | "bj" | "rj") => string;

export interface Laid {
  svg: string;
  width: number;
  height: number;
}

/** What is printed on a card: in the corner the value over the suit, and the suit once more as large as it fits. A sign that the next card cuts in two only disturbs, so a covered card has none. */
function printed(card: string, face: Face, isCovered: boolean): string {
  const { rank, suit, isRed } = read(card);
  if (!suit) return `<image width="100" height="${CARD.height}" preserveAspectRatio="none" href="${face(isRed ? "rj" : "bj")}"/>`;
  const size = rank === "Q" || rank === "J" ? PRINT.wideValue : PRINT.value;
  const value = line({ text: rank, x: 0, baseline: size * PRINT.capital, size, fill: isRed ? RED : INK });
  const sign = (x: number, y: number, side: number) => `<image x="${x}" y="${y}" width="${side}" height="${side}" href="${face(suit)}"/>`;
  const large = sign(CARD.width - PRINT.large - PRINT.largeEdge, CARD.height - PRINT.large - PRINT.largeEdge, PRINT.large);
  return `<g transform="translate(${PRINT.edge} ${PRINT.edge}) scale(${rank === "10" ? PRINT.ten : 1} 1)">${value}</g>${sign(PRINT.edge, PRINT.signTop, PRINT.sign)}${isCovered ? "" : large}`;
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
      // Two cards that lie on each other still end somewhere.
      const rim = `<rect x="0.75" y="0.75" width="98.5" height="${CARD.height - 1.5}" rx="${CARD.corner - 0.75}" fill="none" stroke="#000" stroke-opacity="0.16" stroke-width="1.5"/>`;
      return `<g transform="translate(${left + step * j} ${next * i}) scale(${scale})">${shadow}${paper}${printed(card, face, step < size && j < row.length - 1)}${rim}</g>`;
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
