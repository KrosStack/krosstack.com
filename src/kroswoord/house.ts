// Draws KrosWoord's stepped-gable house as SVG, with the measures of the app (HouseGeometry.kt, DrawHouse.kt and
// Skyline.kt in its repository). One unit is the width of one letter window with its wall. The middle of the house is x = 0 and the first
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

/** One part of a house: its colour and outline, and the element that draws it on its own. */
interface Part {
  fill: string;
  path: string;
  svg: string;
}

const round = (value: number) => Number(value.toFixed(3));
const outline = ([x, y, width, height]: Box) => `M${round(x)} ${round(y)}h${round(width)}v${round(height)}h${round(-width)}z`;
const block = (fill: string, box: Box): Part => {
  const [x, y, width, height] = box.map(round);
  return { fill, path: outline(box), svg: `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>` };
};
const shape = (fill: string, path: string, attributes = ""): Part => ({ fill, path, svg: `<path fill="${fill}" d="${path}"${attributes}/>` });
const draw = (parts: readonly Part[]) => parts.map(({ svg }) => svg).join("");

function ball(fill: string, x: number, y: number, radius: number): Part {
  const [r, across] = [round(radius), round(2 * radius)];
  return shape(fill, `M${round(x - radius)} ${round(y)}a${r} ${r} 0 0 1 ${across} 0a${r} ${r} 0 0 1 ${-across} 0z`);
}

/** An opening with a half-round top. */
function arch(fill: string, [x, y, width, height]: Box): Part {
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

function step(paint: Paint, width: number, y: number, height: number): Part[] {
  const left = -width / 2;
  const stone: Box = [left - OVERHANG, y - STONE / 2, OVERHANG + STEP_STONE, STONE];
  return [
    block(paint.wall, [left, y, width, height + SEAM]),
    block(paint.stone, [left, y, width, BAND]),
    block(paint.stone, stone),
    block(paint.stone, [-stone[0] - stone[2], stone[1], stone[2], stone[3]]),
  ];
}

function roofOrnament(paint: Paint, roof: (typeof ROOFS)[number]): Part[] {
  const y = -ATTIC - CROWN;
  const box = (left: number, top: number, right: number, bottom: number): Box => [left, y - top, right - left, top - bottom];
  const pennant = (fill: string, [x, top, width, height]: Box) =>
    shape(fill, `M${round(x)} ${round(top)}l${round(width)} ${round(height / 2)}l${round(-width)} ${round(height / 2)}Z`);
  switch (roof) {
    case "chimney":
      return [block(paint.wall, box(-0.3, 0.45, 0.3, 0)), block(paint.stone, box(-0.38, 0.54, 0.38, 0.42))];
    case "ball":
      return [block(paint.stone, box(-0.14, 0.24, 0.14, 0)), ball(paint.stone, 0, y - 0.4, 0.21)];
    case "flag":
      return [block(paint.onSky, box(-0.035, 0.75, 0.035, 0)), pennant(paint.wall, box(0.035, 0.73, 0.68, 0.33))];
    case "vane":
      return [
        block(paint.onSky, box(-0.035, 0.6, 0.035, 0)),
        block(paint.onSky, box(-0.4, 0.5, 0.2, 0.43)),
        pennant(paint.onSky, box(0.16, 0.63, 0.46, 0.3)),
      ];
    case "pinnacle":
      return [
        block(paint.wall, box(-0.2, 0.62, 0.2, 0)),
        block(paint.stone, box(-0.28, 0.7, 0.28, 0.58)),
        block(paint.stone, box(-0.28, 0.24, 0.28, 0.16)),
      ];
  }
}

/** The top of the gable, with what stands on it. */
function gable(paint: Paint, roof: (typeof ROOFS)[number]): Part[] {
  const attic: Box = [-0.24, -ATTIC + 0.24, 0.48, ATTIC - 0.38];
  return [
    ...roofOrnament(paint, roof),
    ...step(paint, CROWN_WIDTH, -ATTIC - CROWN, CROWN),
    ...step(paint, ATTIC_WIDTH, -ATTIC, ATTIC),
    arch(paint.stone, inflate(attic, 0.07)),
    arch(paint.glass, attic),
  ];
}

/** The four panes of a shop window. The wall shows between them. */
function shopPanes([x, y, width, height]: Box): string {
  const [across, above, bar] = [(width - 0.06) / 2, 0.3, 0.06];
  return [x, x + across + bar].map((left) => outline([left, y, across, above]) + outline([left, y + above + bar, across, height - above - bar])).join("");
}

function base(paint: Paint, letters: number, top: number, style: ReturnType<typeof styleOf>): Part[] {
  const width = letters + 2 * SIDE;
  const left = -width / 2;
  const door: Box = [left + width * style.doorAt + 0.22, top + 0.42, 1.02, BASE - 0.42];
  const frame: Box = [door[0] - 0.1, door[1] - 0.1, door[2] + 0.2, door[3] + 0.1];
  const opening = style.hasArchedDoor ? arch : block;
  const taken = inflate(frame, 0.16);
  const windows = Array.from({ length: letters }, (_, i): Box => [-letters / 2 + i + 0.09, top + 0.42, 0.82, BASE - 0.82])
    .filter(([x, , w]) => x + w <= taken[0] || x >= taken[0] + taken[2])
    .map((box) => shape(paint.glass, shopPanes(box), ' class="shop"'));
  return [
    block(paint.wall, [left, top, width, BASE]),
    block(paint.stone, [left - OVERHANG, top, width + 2 * OVERHANG, STONE]),
    opening(paint.stone, frame),
    opening(paint.door, door),
    ball(paint.stone, door[0] + door[2] - 0.18, top + BASE - 0.68, 0.055),
    ...windows,
  ];
}

/** Where the window of letter `i` stands on a floor. */
const windowAt = (letters: number, floor: number, i: number): Box => [i - letters / 2 + PIER, floor * FLOOR + LINTEL, WINDOW.width, WINDOW.height];

/** A window without a letter, with its glazing bars. */
function emptyWindow(paint: Paint, box: Box): string {
  const [x, y, width, height] = box;
  const bar = width * 0.055;
  return draw([block(paint.glass, box), block(paint.bars, [x + (width - bar) / 2, y, bar, height]), block(paint.bars, [x, y + height * 0.36, width, bar])]);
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
function litWindow(paint: Paint, letter: string, box: Box): string {
  const [x, y] = box;
  return draw([block(paint.pane, box)]) + `<g transform="translate(${round(x)} ${round(y)})">${capital(letter, paint.onPane)}</g>`;
}

/**
 * The house of puzzle `number`, whose words have `words` letters. The floors of the words in `found` have their letters;
 * the next one has dark windows, and the floors below it are not visible yet.
 */
export function house(paint: Paint, words: readonly number[], number: number, found: readonly string[] = []): string {
  const style = styleOf(number);
  const floors = words.map((letters, floor) => {
    const windows = Array.from({ length: letters }, (_, i) => {
      const box = windowAt(letters, floor, i);
      return `<g class="window">${floor < found.length ? litWindow(paint, found[floor][i], box) : emptyWindow(paint, box)}</g>`;
    });
    // The stones of a floor stick out above it, so a floor stays hidden while it is still under the street.
    const visibility = floor <= found.length ? "" : ' visibility="hidden"';
    return `<g class="floor"${visibility}>${draw(step(paint, letters + 2 * SIDE, floor * FLOOR, FLOOR))}${windows.join("")}</g>`;
  });
  return draw(gable(paint, style.roof)) + floors.join("") + draw(base(paint, words[words.length - 1], words.length * FLOOR, style));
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

/** The letters on the floors of every house in one block of the street in the distance, from the top down. */
const STREET: readonly (readonly number[])[] = [
  [3, 4, 5],
  [2, 3],
  [2, 3, 4],
  [3, 4],
  [2, 3, 4, 5],
  [3, 4],
  [2, 3, 4],
];
/** Wall and stones beside the widest floor, and a gap to the next house. */
const BESIDE = 0.55;
/** How much smaller the windows are than in the house in front, so the wall keeps its colour from afar. */
const FAR_WINDOW_INSET = 0.13;

const widthOf = (floors: readonly number[]) => floors[floors.length - 1] + BESIDE;
const STREET_WIDTH = STREET.reduce((sum, floors) => sum + widthOf(floors), 0);

/** A house as a quiet shape in the sky: walls, then stones, then every opening, each as one path. Its doorknob is too small to see. */
function farHouse(paint: Paint, floors: readonly number[], number: number): string {
  const { far, farStone, sky } = paint;
  const haze: Paint = { ...paint, wall: far, onSky: far, stone: farStone, glass: sky, door: sky };
  const style = styleOf(number);
  const parts = [
    ...gable(haze, style.roof),
    ...floors.flatMap((letters, floor) => [
      ...step(haze, letters + 2 * SIDE, floor * FLOOR, FLOOR),
      ...Array.from({ length: letters }, (_, i) => block(haze.glass, inflate(windowAt(letters, floor, i), -FAR_WINDOW_INSET))),
    ]),
    ...base(haze, floors[floors.length - 1], floors.length * FLOOR, style),
  ];
  return draw([far, farStone, sky].map((fill) => shape(fill, parts.filter((part) => part.fill === fill).map(({ path }) => path).join(""))));
}

/** Enough blocks of the street for a page on a wide screen. */
export const WIDE_TOWN = 3;

/** The other side of the square, standing on y = 0 and `blocks` blocks to each side of the middle. */
export function town(paint: Paint, blocks: number): string {
  let left = 0;
  const street = STREET.map((floors, i) => {
    const middle = left + widthOf(floors) / 2;
    left += widthOf(floors);
    return `<g transform="translate(${round(middle)} ${round(-groundAt(floors, floors.length))})">${farHouse(paint, floors, i)}</g>`;
  });
  const copies = Array.from({ length: 2 * blocks + 1 }, (_, i) => {
    const x = round((i - blocks - 0.5) * STREET_WIDTH);
    return i === 0 ? `<g id="town" transform="translate(${x} 0)">${street.join("")}</g>` : `<use href="#town" x="${round(i * STREET_WIDTH)}"/>`;
  });
  return `<g transform="scale(${FAR})">${copies.join("")}</g>`;
}
