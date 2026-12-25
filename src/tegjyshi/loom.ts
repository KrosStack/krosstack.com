// The rugs of Te Gjyshi, woven stitch by stitch as in the app (loom/ in its repository). A page only needs one piece of
// the border, because the figures repeat: the browser lays the pieces next to each other.
import sharp from "sharp";
import type { Game } from "./games";

export const WOOL = {
  black: "#1a1828",
  white: "#f0e8d6",
  red: "#b62030",
  blue: "#6e98c4",
  green: "#267a52",
  yellow: "#e0a634",
  pink: "#e46892",
  maroon: "#5c1426",
  madder: "#8e182e",
  petrol: "#17505e",
  sheep: "#624c3a",
  indigo: "#263262",
  saffron: "#965a12",
} as const;
type Wool = keyof typeof WOOL;

/** A figure of coloured stitches, row by row; where a stitch is null the ground stays in sight. */
type Motif = (Wool | null)[][];

/** The rows of a border, with the white line above it. */
export const BORDER_ROWS = 21;

const span = (reach: number) => Array.from({ length: 2 * reach + 1 }, (_, i) => i - reach);

/** Diamonds inside each other, from the outside in: each reaches so many stitches from the middle. */
function diamond(...rings: [number, Wool][]): Motif {
  const reach = Math.max(...rings.map(([size]) => size));
  return span(reach).map((y) => span(reach).map((x) => rings.findLast(([size]) => Math.abs(x) + Math.abs(y) <= size)?.[1] ?? null));
}

/** Two bands of four stitches wide that cross. */
const crossed = (wool: Wool): Motif =>
  span(6).map((y) => span(8).map((x) => ((x - y >= -1 && x - y <= 2) || (-x - y >= -1 && -x - y <= 2) ? wool : null)));

const block = (half: number, wool: Wool): Motif => Array.from({ length: 4 }, () => span(half).map(() => wool));

/** The left half of a club with its middle column. */
const CLUB = ["....ww", "...www", "...www", "....ww", ".ww.ww", "wwwwww", "wwwwwr", "wwwwww", ".ww.ww", ".....w", "....ww", "...www"].map((row) => {
  const left = [...row].map((stitch): Wool | null => (stitch === "w" ? "white" : stitch === "r" ? "red" : null));
  return [...left, ...left.slice(0, -1).reverse()];
});

/** One piece of a border: as wide as its figures repeat, with the middle of the rug in its middle. */
class Border {
  readonly width: number;
  readonly rows: Wool[][];

  constructor(width: number, ground: Wool) {
    this.width = width;
    this.rows = Array.from({ length: BORDER_ROWS - 1 }, () => Array<Wool>(width).fill(ground));
  }

  stripe(from: number, to: number, wool: Wool): this {
    for (let y = from; y <= to; y++) this.rows[y].fill(wool);
    return this;
  }

  /** Puts a motif in every piece, or more often, `shift` stitches away from the middle of the rug. */
  repeat(motif: Motif, y: number, shift = 0, every = this.width): this {
    const top = y - Math.floor(motif.length / 2);
    motif.forEach((row, j) => {
      const line = this.rows[top + j];
      if (!line) return;
      for (let start = 0; start < this.width; start += every) {
        const left = start + Math.floor(this.width / 2) + shift - Math.floor(row.length / 2);
        row.forEach((wool, i) => {
          if (wool) line[(((left + i) % this.width) + this.width) % this.width] = wool;
        });
      }
    });
    return this;
  }
}

function floors(): Border {
  const border = new Border(26, "indigo");
  (["blue", "white", "red", "blue", "white"] as const).forEach((wool, storey) => {
    border.repeat(block(11 - 2 * storey, wool), 4 * storey + 2).repeat(block(2 * storey, "indigo"), 4 * storey + 2, 13);
  });
  return border;
}

interface Rug {
  ground: Wool;
  /** The narrow band along the other sides. */
  edge: Wool;
  border: Border;
  /** The width of one figure, where a piece holds more than one. */
  figure?: number;
  /** How many stitches of a small figure lie across the edge of a piece, on either side. */
  across?: number;
}

export const RUGS: Record<Game, Rug> = {
  /** Red with rosettes on a black border, as in Has and Prizren. */
  murlan: {
    ground: "madder",
    edge: "black",
    border: new Border(20, "black")
      .repeat(diamond([8, "red"], [6, "black"], [5, "white"], [3, "red"], [1, "white"]), 9)
      .repeat(diamond([3, "blue"], [1, "white"]), 3, 10)
      .repeat(diamond([3, "blue"], [1, "white"]), 15, 10),
    across: 4,
  },
  /** Petrol with crossed bands, after the aprons of Zym and Has. */
  xing: {
    ground: "petrol",
    edge: "black",
    border: new Border(36, "black")
      .repeat(crossed("white"), 9)
      .repeat(crossed("pink"), 9, 18)
      .repeat(diamond([3, "green"], [1, "yellow"]), 9, 9, 18),
    figure: 18,
  },
  /** The brown of wool that was never dyed, with clubs where the rugs of Prizren have small flowers. */
  spathi: {
    ground: "sheep",
    edge: "red",
    border: new Border(16, "sheep").stripe(0, 2, "red").stripe(3, 3, "white").stripe(16, 16, "white").stripe(17, 19, "red").repeat(CLUB, 10),
  },
  /** Indigo with five storeys on top of each other, like the stacked triangles of Opoja and Suhareka. */
  katesh: { ground: "indigo", edge: "blue", border: floors() },
  /** Gold with the white lattice on maroon of Gora. */
  five_hundred: {
    ground: "saffron",
    edge: "maroon",
    border: new Border(20, "maroon").repeat(diamond([9, "white"], [7, "maroon"], [5, "yellow"], [2, "maroon"]), 9),
  },
};

const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));

/** How many stitches the words in the middle of a border cover: at least `least`, and up to the edge of a figure on both
    sides. A piece lies in the middle as well. */
export function underWords(game: Game, least: number): number {
  const { border, figure = border.width, across = 0 } = RUGS[game];
  return border.width + 2 * figure * Math.max(0, Math.ceil((least - border.width) / (2 * figure))) + 2 * across;
}

/** The border piece of a game as it lies in front of the person, one pixel for every stitch, the white line on top. */
export async function borderPiece(game: Game): Promise<{ url: string; width: number }> {
  const { border } = RUGS[game];
  // The app weaves it the other way up and turns it over.
  const rows = [Array<Wool>(border.width).fill("white"), ...border.rows.toReversed()];
  const pixels = new Uint8Array(rows.flatMap((row) => row.flatMap((wool) => rgb(WOOL[wool]))));
  const png = await sharp(pixels, { raw: { width: border.width, height: rows.length, channels: 3 } }).png({ palette: true }).toBuffer();
  return { url: `data:image/png;base64,${png.toString("base64")}`, width: border.width };
}
