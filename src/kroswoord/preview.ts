// The picture that a chat shows with a shared link: the house of that day with its first windows still dark, and the
// loose letters in front of it. A chat may cut out the middle square, so everything that matters stands there.
import sharp from "sharp";
import type { Day } from "./days";
import { weekdayOf } from "./days";
import { WINDOW, capital, house, town, viewAt } from "./house";
import { byDay, type Paint } from "./palette";

export const PREVIEW = { width: 1200, height: 630 };

const STREET_TOP = 372;
const HOUSE_TOP = 22;
const TILE_WIDTH = 132;
const TILE_GAP = 14;
const TILE_TOP = 424;
const TILE_EDGE = 9;
const KERB = 14;
const PAVING = { width: 150, height: 75, joint: 3 };
const BLOCKS_OF_TOWN = 1;
/** The street in the picture of /kroswoord/, where nothing lies in front of the house. */
const SIGN_STREET_TOP = 540;

/** The house of /kroswoord/, which is no puzzle: the app's name in the red of its icon. */
export const SIGN = ["kros", "woord"];
export const SIGN_NUMBER = 1;
export const SIGN_WEEKDAY = 2;

function pavement({ street, joint }: Paint, streetTop: number): string {
  const { width, height, joint: line } = PAVING;
  const top = streetTop + KERB;
  let path = "";
  for (let row = 0; top + row * height < PREVIEW.height; row++) {
    const y = top + row * height;
    path += `M0 ${y + height}H${PREVIEW.width}`;
    for (let x = row % 2 === 0 ? width / 2 : 0; x < PREVIEW.width; x += width) path += `M${x} ${y}v${height}`;
  }
  return (
    `<rect y="${streetTop}" width="100%" height="100%" fill="${street}"/>` +
    `<rect y="${streetTop}" width="100%" height="${KERB}" fill="${joint}"/>` +
    `<path d="${path}" stroke="${joint}" stroke-width="${line}" fill="none"/>`
  );
}

interface Scene {
  paint: Paint;
  words: readonly number[];
  number: number;
  found: readonly string[];
  streetTop: number;
  inFront: string;
}

/** The town, the house down to the street, and what lies in front of it. */
function picture({ paint, words, number, found, streetTop, inFront }: Scene): Promise<Uint8Array> {
  const [, top, , height] = viewAt(words, found.length);
  const unit = (streetTop - HOUSE_TOP) / height;
  const middle = PREVIEW.width / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PREVIEW.width}" height="${PREVIEW.height}">
    <rect width="100%" height="100%" fill="${paint.sky}"/>
    <g transform="translate(${middle} ${streetTop}) scale(${unit})">${town(paint, BLOCKS_OF_TOWN)}</g>
    <g transform="translate(${middle} ${HOUSE_TOP - top * unit}) scale(${unit})">${house(paint, words, number, found)}</g>
    ${pavement(paint, streetTop)}${inFront}</svg>`;
  return sharp(new TextEncoder().encode(svg)).png({ palette: true, colours: 32 }).toBuffer();
}

/** The puzzle of one day. */
export function preview(day: Day, number: number): Promise<Uint8Array> {
  const paint = byDay(weekdayOf(day.date));
  const letters = [...day.steps[0].letters];
  const row = letters.length * TILE_WIDTH + (letters.length - 1) * TILE_GAP;
  const scale = TILE_WIDTH / WINDOW.width;
  const tileHeight = WINDOW.height * scale;
  const tiles = letters.map((letter, i) => {
    const x = (PREVIEW.width - row) / 2 + i * (TILE_WIDTH + TILE_GAP);
    return (
      `<rect x="${x}" y="${TILE_TOP + TILE_EDGE}" width="${TILE_WIDTH}" height="${tileHeight}" fill="${paint.tileEdge}"/>` +
      `<rect x="${x}" y="${TILE_TOP}" width="${TILE_WIDTH}" height="${tileHeight}" fill="${paint.pane}"/>` +
      `<g transform="translate(${x} ${TILE_TOP}) scale(${scale})">${capital(letter, paint.onPane)}</g>`
    );
  });
  const words = day.steps.map((step) => step.letters.length);
  return picture({ paint, words, number, found: [], streetTop: STREET_TOP, inFront: tiles.join("") });
}

/** The app's name on a house. */
export function signPreview(): Promise<Uint8Array> {
  const words = SIGN.map((word) => word.length);
  return picture({ paint: byDay(SIGN_WEEKDAY), words, number: SIGN_NUMBER, found: SIGN, streetTop: SIGN_STREET_TOP, inFront: "" });
}
