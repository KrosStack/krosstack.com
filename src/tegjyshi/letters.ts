// Letters as shapes, for the corners of the cards and for the preview, where no font can be loaded.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { create, type Font } from "fontkitten";

const FONT_FILE = "@fontsource/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-800-normal.woff2";

function load(): Font {
  const font = create(readFileSync(createRequire(import.meta.url).resolve(FONT_FILE)));
  if (font.isCollection) throw new Error("A single font was expected");
  return font;
}
const font = load();

interface Line {
  text: string;
  /** The left end of the line, or its middle when it is centred. */
  x: number;
  baseline: number;
  size: number;
  fill: string;
  isCentred?: boolean;
  /** The line is pressed together when it would be wider than this. */
  widest?: number;
}

/** How wide a text is at size 1. */
export const widthOf = (text: string) => [...text].reduce((sum, letter) => sum + font.glyphForCodePoint(letter.codePointAt(0) ?? 0).advanceWidth, 0) / font.unitsPerEm;

/** One line of text as a path. */
export function line({ text, x, baseline, size, fill, isCentred = false, widest = Infinity }: Line): string {
  const width = widthOf(text) * size;
  const press = Math.min(1, widest / width);
  const scale = size / font.unitsPerEm;
  let at = 0;
  const glyphs = [...text].map((letter) => {
    const code = letter.codePointAt(0) ?? 0;
    if (!font.hasGlyphForCodePoint(code)) throw new Error(`The font has no ${letter}`);
    const glyph = font.glyphForCodePoint(code);
    const shape = `<path transform="translate(${at} 0)" d="${glyph.path.toSVG()}"/>`;
    at += glyph.advanceWidth;
    return shape;
  });
  const left = isCentred ? x - (width * press) / 2 : x;
  return `<g fill="${fill}" transform="translate(${left} ${baseline}) scale(${scale * press} ${-scale})">${glyphs.join("")}</g>`;
}
