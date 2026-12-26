// The picture that a chat shows with a link to a question: the whole situation, and beside it the three lanes to choose
// from, with their numbers when the answers are numbers.
import sharp from "sharp";
import { LETTERS, numbersIn, type Question } from "./questions";

export const PREVIEW = { width: 1200, height: 630 };

const ASPHALT = "#50575f";
const PAINT = "#fafaf5";
const KERB = "#f1f1ec";
/** The situation is 4 by 3 and keeps its whole height; the lanes get what is left. */
const SITUATION_WIDTH = (PREVIEW.height * 4) / 3;
const KERB_WIDTH = 12;
const LANES_LEFT = SITUATION_WIDTH + KERB_WIDTH;
const LANE_HEIGHT = PREVIEW.height / LETTERS.length;
/** 12 points at this resolution make capitals of 112 pixels. */
const LETTERING = { font: "Road Letters Bold 12", fontfile: "src/krostheory/road-letters.ttf", dpi: 960, rgba: true };

/** A word in the app's own lettering, which has capitals and digits only. */
async function lettering(word: string) {
  const { data, info } = await sharp({ text: { text: `<span foreground="${PAINT}">${word}</span>`, ...LETTERING } }).png().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

export async function preview(question: Question): Promise<Uint8Array> {
  const situation = await sharp(`src/krostheory/pictures/${question.id}.webp`).resize({ height: PREVIEW.height }).toBuffer();
  const words = numbersIn(question.answers)?.map(({ number }) => number) ?? LETTERS.map((letter) => letter.toUpperCase());
  const lanes = await Promise.all(words.map(lettering));
  const between = [1, 2].map((lane) => `<path d="M${LANES_LEFT + 12} ${lane * LANE_HEIGHT}H${PREVIEW.width}" stroke="${PAINT}" stroke-width="7" stroke-dasharray="44 33"/>`);
  const road =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PREVIEW.width}" height="${PREVIEW.height}"><rect width="100%" height="100%" fill="${ASPHALT}"/>` +
    `<rect x="${SITUATION_WIDTH}" width="${KERB_WIDTH}" height="100%" fill="${KERB}"/>${between.join("")}</svg>`;
  return sharp(new TextEncoder().encode(road))
    .composite([
      { input: situation, left: 0, top: 0 },
      ...lanes.map(({ data, width, height }, lane) => ({
        input: data,
        left: Math.round(LANES_LEFT + (PREVIEW.width - LANES_LEFT - width) / 2),
        top: Math.round(lane * LANE_HEIGHT + (LANE_HEIGHT - height) / 2),
      })),
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}
