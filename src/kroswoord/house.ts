// Draws KrosWoord's stepped-gable house as SVG, with the measures of the app (HouseGeometry.kt and DrawHouse.kt in its
// repository). One unit is the width of one letter window with its wall. The middle of the house is x = 0 and the first
// word starts at y = 0, so the roof is above zero and every next word is a floor lower.
import capitals from "./capitals.json";
import type { Paint } from "./palette";

const FLOOR = 1.32;
const ATTIC = 1.02;
const ATTIC_WIDTH = 2.7;
const CROWN = 0.6;
const CROWN_WIDTH = 1.25;
const BASE = 1.9;
/** Room above the crown for a flag or a chimney. */
const ORNAMENT = 0.75;
const PIER = 0.07;
const LINTEL = 0.17;
const SILL = 0.09;
/** Wall beside the first and the last window. */
const SIDE = 0.12;
const STONE = 0.13;
const OVERHANG = 0.08;
const BAND = 0.05;
/** The part of a step that the floor above does not cover. */
const STEP_STONE = 0.5;
/** Hides the hairline between two blocks of the same colour. */
const SEAM = 0.02;
/** Sky beside the widest word on both sides together. */
const MARGIN = 0.8;

export const WINDOW = { width: 1 - 2 * PIER, height: FLOOR - LINTEL - SILL };

/** Size of a letter compared to the width of its window, and the widest it may get: only the W is wider. */
const LETTER_SHARE = 1.28;
const WIDEST = 0.94;
const CAPITAL_HEIGHT = 0.64;
const UNITS_PER_EM = 1000;

/** Size of the town in the distance compared to the house in front. */
const FAR = 0.42;

type Box = [x: number, y: number, width: number, height: number];
type Letter = keyof typeof capitals;

const round = (value: number) => Number(value.toFixed(3));
const block = (fill: string, [x, y, width, height]: Box, attributes = "") =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" fill="${fill}"${attributes}/>`;
const shape = (fill: string, path: string) => `<path fill="${fill}" d="${path}"/>`;

/** An opening with a half-round top. */
function arch(fill: string, [x, y, width, height]: Box): string {
  const radius = round(width / 2);
  return shape(fill, `M${round(x)} ${round(y + height)}V${round(y + width / 2)}a${radius} ${radius} 0 0 1 ${round(width)} 0V${round(y + height)}Z`);
}

const inflate = ([x, y, width, height]: Box, by: number): Box => [x - by, y - by, width + 2 * by, height + 2 * by];

const ROOFS = ["chimney", "ball", "flag", "vane", "pinnacle"] as const;
const DOORS = [0.125, 0.625, 0.375];

/** The small differences between houses: the same puzzle number has the same house for everybody. */
function styleOf(number: number) {
  return {
    roof: ROOFS[(number * 7 + Math.floor(number / 5)) % ROOFS.length],
    doorAt: DOORS[(number * 5 + Math.floor(number / 3)) % DOORS.length],
    hasArchedDoor: number % 2 === 0,
  };
}

function step(paint: Paint, width: number, y: number, height: number): string {
  const left = -width / 2;
  const stone: Box = [left - OVERHANG, y - STONE / 2, OVERHANG + STEP_STONE, STONE];
  return [
    block(paint.wall, [left, y, width, height + SEAM]),
    block(paint.stone, [left, y, width, BAND]),
    block(paint.stone, stone),
    block(paint.stone, [-stone[0] - stone[2], stone[1], stone[2], stone[3]]),
  ].join("");
}

function roofOrnament(paint: Paint, roof: (typeof ROOFS)[number]): string {
  const y = -ATTIC - CROWN;
  const box = (left: number, top: number, right: number, bottom: number): Box => [left, y - top, right - left, top - bottom];
  const pennant = (fill: string, [x, top, width, height]: Box) =>
    shape(fill, `M${round(x)} ${round(top)}l${round(width)} ${round(height / 2)}l${round(-width)} ${round(height / 2)}Z`);
  switch (roof) {
    case "chimney":
      return block(paint.wall, box(-0.3, 0.45, 0.3, 0)) + block(paint.stone, box(-0.38, 0.54, 0.38, 0.42));
    case "ball":
      return block(paint.stone, box(-0.14, 0.24, 0.14, 0)) + `<circle cx="0" cy="${round(y - 0.4)}" r="0.21" fill="${paint.stone}"/>`;
    case "flag":
      return block(paint.onSky, box(-0.035, 0.75, 0.035, 0)) + pennant(paint.wall, box(0.035, 0.73, 0.68, 0.33));
    case "vane":
      return (
        block(paint.onSky, box(-0.035, 0.6, 0.035, 0)) +
        block(paint.onSky, box(-0.4, 0.5, 0.2, 0.43)) +
        pennant(paint.onSky, box(0.16, 0.63, 0.46, 0.3))
      );
    case "pinnacle":
      return (
        block(paint.wall, box(-0.2, 0.62, 0.2, 0)) +
        block(paint.stone, box(-0.28, 0.7, 0.28, 0.58)) +
        block(paint.stone, box(-0.28, 0.24, 0.28, 0.16))
      );
  }
}

function base(paint: Paint, letters: number, top: number, style: ReturnType<typeof styleOf>): string {
  const width = letters + 2 * SIDE;
  const left = -width / 2;
  const door: Box = [left + width * style.doorAt + 0.22, top + 0.42, 1.02, BASE - 0.42];
  const frame: Box = [door[0] - 0.1, door[1] - 0.1, door[2] + 0.2, door[3] + 0.1];
  const opening = style.hasArchedDoor ? arch : block;
  const taken = inflate(frame, 0.16);
  const windows = Array.from({ length: letters }, (_, i): Box => [-letters / 2 + i + 0.09, top + 0.42, 0.82, BASE - 0.82])
    .filter(([x, , w]) => x + w <= taken[0] || x >= taken[0] + taken[2])
    .map(
      ([x, y, w, h]) =>
        block(paint.glass, [x, y, w, h], ' class="shop"') +
        block(paint.wall, [x + w / 2 - 0.03, y, 0.06, h]) +
        block(paint.wall, [x, y + 0.3, w, 0.06]),
    );
  return [
    block(paint.wall, [left, top, width, BASE]),
    block(paint.stone, [left - OVERHANG, top, width + 2 * OVERHANG, STONE]),
    opening(paint.stone, frame),
    opening(paint.door, door),
    `<circle cx="${round(door[0] + door[2] - 0.18)}" cy="${round(top + BASE - 0.68)}" r="0.055" fill="${paint.stone}"/>`,
    ...windows,
  ].join("");
}

/** A window without a letter, with its glazing bars. */
function emptyWindow(paint: Paint, x: number, y: number): string {
  const bar = WINDOW.width * 0.055;
  return (
    block(paint.glass, [x, y, WINDOW.width, WINDOW.height]) +
    block(paint.bars, [x + (WINDOW.width - bar) / 2, y, bar, WINDOW.height]) +
    block(paint.bars, [x, y + WINDOW.height * 0.36, WINDOW.width, bar])
  );
}

/** Whether every character can be drawn, so that a wrong data file stops the build. */
export function isLetter(letter: string): letter is Letter {
  return letter in capitals;
}

/** A capital in the middle of a window whose top left corner is 0, 0. */
export function capital(letter: string, fill: string): string {
  if (!isLetter(letter)) throw new Error(`There is no drawing of the letter "${letter}"`);
  const { width, path } = capitals[letter];
  const size = WINDOW.width * LETTER_SHARE;
  const scale = size / UNITS_PER_EM;
  const narrow = Math.min(1, (WINDOW.width * WIDEST) / (width * scale));
  const x = WINDOW.width / 2 - (width * scale * narrow) / 2;
  const y = WINDOW.height / 2 + (size * CAPITAL_HEIGHT) / 2;
  const transform = `matrix(${(scale * narrow).toFixed(6)} 0 0 ${(-scale).toFixed(6)} ${round(x)} ${round(y)})`;
  return `<path fill="${fill}" transform="${transform}" d="${path}"/>`;
}

/** A window with a letter in it. */
function litWindow(paint: Paint, letter: string, x: number, y: number): string {
  return block(paint.pane, [x, y, WINDOW.width, WINDOW.height]) + `<g transform="translate(${round(x)} ${round(y)})">${capital(letter, paint.onPane)}</g>`;
}

/**
 * The house of puzzle `number`, whose words have `words` letters. The floors of the words in `found` have their letters;
 * the next one has dark windows, and the floors below it are not visible yet.
 */
export function house(paint: Paint, words: readonly number[], number: number, found: readonly string[] = []): string {
  const style = styleOf(number);
  const attic: Box = [-0.24, -ATTIC + 0.24, 0.48, ATTIC - 0.38];
  const floors = words.map((letters, floor) => {
    const top = floor * FLOOR;
    const windows = Array.from({ length: letters }, (_, i) => {
      const [x, y] = [i - letters / 2 + PIER, top + LINTEL];
      return `<g class="window">${floor < found.length ? litWindow(paint, found[floor][i], x, y) : emptyWindow(paint, x, y)}</g>`;
    });
    // The stones of a floor stick out above it, so a floor stays hidden while it is still under the street.
    const visibility = floor <= found.length ? "" : ' visibility="hidden"';
    return `<g class="floor"${visibility}>${step(paint, letters + 2 * SIDE, top, FLOOR)}${windows.join("")}</g>`;
  });
  return [
    roofOrnament(paint, style.roof),
    step(paint, CROWN_WIDTH, -ATTIC - CROWN, CROWN),
    step(paint, ATTIC_WIDTH, -ATTIC, ATTIC),
    arch(paint.stone, inflate(attic, 0.07)),
    arch(paint.glass, attic),
    ...floors,
    base(paint, words[words.length - 1], words.length * FLOOR, style),
  ].join("");
}

/** How far the street is below the first floor, with `solved` words found. The ground floor comes out at the end. */
export function groundAt(words: readonly number[], solved: number): number {
  return solved < words.length ? (solved + 1) * FLOOR : words.length * FLOOR + BASE;
}

/** The part of the drawing to show with `solved` words found: from the roof to the street, as wide as the lowest word. */
export function viewAt(words: readonly number[], solved: number): Box {
  const top = -ATTIC - CROWN - ORNAMENT;
  const width = words[Math.min(solved, words.length - 1)] + MARGIN;
  return [-width / 2, top, width, groundAt(words, solved) - top];
}

type Gable = "stepped" | "bell" | "pointed" | "flat";
/** One block of houses on the other side of the square: width, height of the wall and the gable. */
const TOWN: readonly [number, number, Gable][] = [
  [3.2, 5.4, "stepped"],
  [2.6, 6.4, "flat"],
  [3.0, 4.6, "pointed"],
  [2.8, 5.8, "bell"],
  [3.4, 6.8, "stepped"],
  [2.4, 5.0, "flat"],
  [3.0, 5.6, "pointed"],
];
const TOWN_WIDTH = TOWN.reduce((sum, [width]) => sum + width, 0);
const GABLE_STEPS = 4;
const GABLE_RISE = 0.75;

function gable(kind: Gable, width: number): string {
  const rise = width * GABLE_RISE;
  switch (kind) {
    case "flat":
      return `h${round(width)}`;
    case "pointed":
      return `l${round(width / 2)} ${round(-rise)}l${round(width / 2)} ${round(rise)}`;
    case "bell": {
      const neck = round(width * 0.26);
      const half = round(width / 2);
      return `c${neck} 0 ${neck} ${round(-rise)} ${half} ${round(-rise)}c${round(half - neck)} 0 ${round(half - neck)} ${round(rise)} ${half} ${round(rise)}`;
    }
    case "stepped": {
      const across = round(width / (2 * GABLE_STEPS + 1));
      const up = round(rise / GABLE_STEPS);
      return `v${-up}h${across}`.repeat(GABLE_STEPS) + `h${across}` + `h${across}v${up}`.repeat(GABLE_STEPS);
    }
  }
}

/** Enough blocks of the town for a page on a wide screen. */
export const WIDE_TOWN = 5;

/** The town in the distance, standing on y = 0 and `blocks` blocks to each side of the middle. */
export function town(paint: Paint, blocks: number): string {
  let walls = "";
  let panes = "";
  let left = 0;
  for (const [width, eaves, kind] of TOWN) {
    const x = left + 0.06;
    const wide = width - 0.12;
    walls += `M${round(x)} 0V${-eaves}${gable(kind, wide)}V0Z`;
    const columns = Math.floor(width);
    const pitch = wide / columns;
    for (let y = -eaves + 0.35; y < 0; y += 1.3) {
      for (let column = 0; column < columns; column++) {
        panes += `M${round(x + pitch * (column + 0.28))} ${round(y)}h${round(pitch * 0.44)}V${round(Math.min(0, y + 0.75))}h${round(-pitch * 0.44)}Z`;
      }
    }
    left += width;
  }
  const one = `${shape(paint.far, walls)}<path fill="${paint.sky}" opacity="0.7" d="${panes}"/>`;
  const copies = Array.from({ length: 2 * blocks + 1 }, (_, i) => {
    const x = round((i - blocks - 0.5) * TOWN_WIDTH);
    return i === 0 ? `<g id="town" transform="translate(${x} 0)">${one}</g>` : `<use href="#town" x="${round(i * TOWN_WIDTH)}"/>`;
  });
  return `<g transform="scale(${FAR})">${copies.join("")}</g>`;
}
