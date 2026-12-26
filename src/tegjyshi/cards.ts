// The cards of Te Gjyshi, drawn as in the app (ui/Cards.kt in its repository). A card is 100 wide. The jacks, queens and
// kings and the shapes of the suits come from the playing cards of Adrian Kennard, who put them in the public domain
// (CC0 1.0, https://www.me.uk/cards/).
import { line } from "./letters";

export const CARD = { width: 100, height: 100 / 0.7 };
const PAPER = "#fefefa";
const INK = "#17181a";
const RED = "#c4161c";
const BRASS = "#e3ad4b";
/** The size of the pictures in courts/. */
const COURT = { width: 66, height: (66 * 471) / 300, right: 95.5 };
/** The middle of the column with the index. */
const COLUMN = 14.8;

const SUITS = {
  s: "M0-500c100 250 355 400 355 685a150 150 0 0 1-300 0 10 10 0 0 0-20 0c0 200 50 215 95 315h-260c45-100 95-115 95-315a10 10 0 0 0-20 0 150 150 0 0 1-300 0c0-285 255-435 355-685Z",
  h: "M0-300c0-100 100-200 200-200s200 100 200 250C400 0 0 400 0 500 0 400-400 0-400-250c0-150 100-250 200-250S0-400 0-300Z",
  c: "M30 150c5 235 55 250 100 350h-260c45-100 95-115 100-350a10 10 0 0 0-20 0 210 210 0 1 1-74-201 10 10 0 0 0 14-14 230 230 0 1 1 220 0 10 10 0 0 0 14 14 210 210 0 1 1-74 201 10 10 0 0 0-20 0Z",
  d: "M-400 0C-350 0 0-450 0-500 0-450 350 0 400 0 350 0 0 450 0 500 0 450-350 0-400 0Z",
};
export type Suit = keyof typeof SUITS;

const isSuit = (suit: string): suit is Suit => suit in SUITS;

/** "10d" is the 10 of diamonds; the jokers "bj" and "rj" have no suit. */
export function read(card: string): { rank: string; suit: Suit | null; isRed: boolean } {
  if (card === "bj" || card === "rj") return { rank: "joker", suit: null, isRed: card === "rj" };
  const suit = card.slice(-1);
  const rank = card.slice(0, -1);
  if (!isSuit(suit) || !/^(?:[2-9]|10|[JQKA])$/.test(rank)) throw new Error(`There is no card ${card}`);
  return { rank, suit, isRed: suit === "h" || suit === "d" };
}

/** The picture of a jack, queen or king, by its name in courts/. */
export const courtOf = (card: string) => (/^[JQK]/.test(card) ? `court_${card.slice(-1)}${card[0].toLowerCase()}` : null);

const pip = (suit: Suit, ink: string, x: number, y: number, side: number, isTurned = false) =>
  `<path transform="translate(${x} ${y}) scale(${(isTurned ? -side : side) / 1000})" fill="${ink}" d="${SUITS[suit]}"/>`;

const corners = (...heights: number[]) => heights.flatMap((y) => [[0, y], [1, y]]);
const middle = (...heights: number[]) => heights.map((y) => [0.5, y]);
const THIRDS = [0, 0.333, 0.667, 1];

/** Where the suits of a two to a ten stand, from 0 to 1 in both directions. */
const PIPS: Record<string, number[][]> = {
  2: middle(0, 1),
  3: middle(0, 0.5, 1),
  4: corners(0, 1),
  5: [...corners(0, 1), ...middle(0.5)],
  6: corners(0, 0.5, 1),
  7: [...corners(0, 0.5, 1), ...middle(0.25)],
  8: [...corners(0, 0.5, 1), ...middle(0.25, 0.75)],
  9: [...corners(...THIRDS), ...middle(0.5)],
  10: [...corners(...THIRDS), ...middle(0.167, 0.833)],
};

/** The ace of spades wears the pattern of a woven rug. */
function aceOfSpades(): string {
  const knot = (x: number, y: number, wide: number, high: number, fill: string) =>
    `<path fill="${fill}" d="M${x} ${y - high}L${x + wide} ${y}L${x} ${y + high}L${x - wide} ${y}Z"/>`;
  return `<g transform="translate(61 ${CARD.height * 0.54}) scale(0.078)"><path fill="${INK}" d="${SUITS.s}"/>
    <path transform="translate(0 14) scale(0.82)" fill="none" stroke="${PAPER}" stroke-width="22" d="${SUITS.s}"/>
    ${knot(0, 50, 140, 180, PAPER)}${knot(0, 50, 104, 134, INK)}${knot(0, 50, 68, 88, PAPER)}${knot(0, 50, 34, 44, RED)}
    ${knot(-178, 118, 32, 42, PAPER)}${knot(178, 118, 32, 42, PAPER)}${knot(0, -186, 27, 38, PAPER)}</g>`;
}

/** The cap and the collar of a jester; the black joker is not coloured in. */
function joker(isRed: boolean): string {
  const ink = isRed ? RED : INK;
  const fill = isRed ? BRASS : PAPER;
  const outlined = (path: string, inside: string) => `<path fill="${inside}" stroke="${ink}" stroke-width="4" stroke-linejoin="round" d="${path}"/>`;
  const bells = [[-72, -22], [72, -22], [34, -88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${fill}" stroke="${ink}" stroke-width="4"/>`);
  const letters = [..."JOKER"].map((text, i) => line({ text, x: 12.5, baseline: 22 + 17 * i, size: 20, fill: ink, isCentred: true }));
  return `${letters.join("")}<g transform="translate(60.5 74) scale(0.45)">
    <path fill="${ink}" d="M-46 24C-58-2-52-30-28-44C-46-52-62-44-72-28C-74-58-44-78-16-62C-12-84 8-96 30-86C22-82 16-74 16-62C44-74 74-56 72-28C62-44 46-52 30-44C52-30 58-2 46 24Z"/>
    ${outlined("M-16-62C-20-30-14 0-14 24H14C14 0 20-30 16-62C8-68-8-68-16-62Z", fill)}${outlined("M-52 46L-40 78-28 50-14 84 0 52 14 84 28 50 40 78 52 46Z", fill)}
    ${outlined("M-52 22H52V38H-52Z", PAPER)}${bells.join("")}</g>`;
}

/** What is printed on a card. `picture` gives the address of a picture in courts/. */
function printed(card: string, picture: (name: string) => string): string {
  const { rank, suit, isRed } = read(card);
  if (!suit) return joker(isRed);
  const ink = isRed ? RED : INK;
  const index = line({ text: rank, x: COLUMN, baseline: 35, size: 43, fill: ink, isCentred: true, widest: 1.68 * COLUMN }) + pip(suit, ink, COLUMN, 52, 19);
  const court = courtOf(card);
  if (court) {
    const box = `x="${COURT.right - COURT.width}" y="${(CARD.height - COURT.height) / 2}" width="${COURT.width}" height="${COURT.height}"`;
    return `${index}<image ${box} preserveAspectRatio="none" href="${picture(court)}"/><rect ${box} fill="none" stroke="${INK}" stroke-width="0.8"/>`;
  }
  if (card === "As") return index + aceOfSpades();
  if (rank === "A") return index + pip(suit, ink, 61, CARD.height * 0.56, 50);
  return index + PIPS[rank].map(([x, y]) => pip(suit, ink, 43 + 36 * x, 24 + (CARD.height - 48) * y, 22, y > 0.5)).join("");
}

/** A hand with more cards than this lies in two rows. */
const ONE_ROW = 7;
/** From one card to the next without covering anything, for a card of 100 wide, and between two rows. */
const APART = 106;
const ROW_GAP = 9;
/** The cloth in front of the rug on a page, and the cards on it, in the measures of the app. */
const CLOTH = { width: 332, small: 80, large: 66 };

type Picture = (name: string) => string;

export interface Laid {
  svg: string;
  width: number;
  height: number;
}

/** Rows of cards in the middle of `width`, all with the same `step` from one card to the next. */
function laid(rows: readonly (readonly string[])[], picture: Picture, width: number, size: number, step: number): Laid {
  const scale = size / CARD.width;
  const tall = CARD.height * scale;
  const next = tall + ROW_GAP * scale;
  const drawn = rows.map((row, i) => {
    const left = (width - size - step * (row.length - 1)) / 2;
    return row.map((card, j) => {
      const paper = `<rect x="-0.6" y="-0.2" width="101.2" height="${CARD.height + 1.8}" rx="8" fill="#000" opacity="0.3"/><rect width="100" height="${CARD.height}" rx="7.5" fill="${PAPER}"/>`;
      return `<g transform="translate(${left + step * j} ${next * i}) scale(${scale})">${paper}${printed(card, picture)}</g>`;
    }).join("");
  });
  return { svg: drawn.join(""), width, height: tall + next * (rows.length - 1) + 2 * scale };
}

const inRows = (cards: readonly string[], rows: number) => {
  const inRow = Math.ceil(cards.length / rows);
  return Array.from({ length: rows }, (_, i) => cards.slice(i * inRow, (i + 1) * inRow));
};

/** A whole hand on the cloth of a page. No row covers another one: half a card looks like a mistake. */
export function onCloth(cards: readonly string[], picture: Picture): Laid {
  const isLarge = cards.length > ONE_ROW;
  const rows = inRows(cards, isLarge ? 2 : 1);
  const size = isLarge ? CLOTH.large : CLOTH.small;
  const step = Math.min((CLOTH.width - size) / Math.max(1, rows[0].length - 1), (size * APART) / 100);
  return laid(rows, picture, CLOTH.width, size, step);
}

/** A whole hand with every card in full, in one row or two: whichever gives the largest cards on this cloth. */
export function inFull(cards: readonly string[], picture: Picture, width: number, height: number): Laid {
  const sizeIn = (rows: number) => Math.min((100 * width) / (100 + (Math.ceil(cards.length / rows) - 1) * APART), (100 * height) / (rows * (CARD.height + ROW_GAP)));
  const rows = sizeIn(1) >= sizeIn(2) ? 1 : 2;
  const size = sizeIn(rows);
  return laid(inRows(cards, rows), picture, width, size, (size * APART) / 100);
}
