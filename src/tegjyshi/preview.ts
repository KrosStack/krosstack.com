// The picture that a chat shows with a link shared from Te Gjyshi: the rug of the game with the day and the dare, and
// the very cards below it, as on the picture that the app sends.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { inFull } from "./cards";
import type { Game } from "./games";
import { dayAndMonth, type Hand } from "./hands";
import { line, widthOf } from "./letters";
import { BORDER_ROWS, RUGS, WOOL, borderPiece, underWords } from "./loom";
import { HOME, NAME, TEXTS, gameName, type Language } from "./texts";

export const PREVIEW = { width: 1200, height: 630 };

const FOLDER = join(process.cwd(), "src", "tegjyshi");
const STITCH = { width: 5, height: 4.5 };
const EDGE = 3;
const BORDER_TOP = 176;
const BORDER_HEIGHT = BORDER_ROWS * STITCH.height;
const FRINGE = 26;
/** The threads are lighter than on the page: in a chat nobody sees them, and they make the file large. */
const THREADS = 0.55;
const LEAF = { width: 112, x: 66, y: 22 };
const TEXT_LEFT = 222;
const TEXT_WIDEST = 910;
const CARDS_TOP = BORDER_TOP + BORDER_HEIGHT + FRINGE + 8;
const CARDS_MARGIN = 34;
const CHALK = "#f6f3ea";

const inline = (png: Uint8Array) => `data:image/png;base64,${Buffer.from(png).toString("base64")}`;
const asPng = async (file: string, width?: number, height?: number) => inline(await sharp(readFileSync(join(FOLDER, file))).resize(width, height, { fit: "fill" }).png().toBuffer());

const faces = new Map<string, Promise<string>>();
/** The face of a card as PNG: what draws the picture leaves a WebP out without a word. */
function faceAsPng(card: string): Promise<string> {
  const face = faces.get(card) ?? asPng(`faces/${card}.webp`);
  faces.set(card, face);
  return face;
}

/** The loose ends of the warp, drawn as in the app but always the same. */
export function fringe(width: number, height: number, gap: number): string {
  let light = "";
  let dark = "";
  for (let x = gap / 3, i = 0; x < width; x += gap, i++) {
    // Two numbers without a common factor give a pattern that nobody sees repeating.
    const long = height * (0.72 + 0.26 * ((i * 37) % 101) / 101);
    const sway = (((i * 53) % 97) / 97 - 0.5) * gap * 0.8;
    const strand = (from: number, away: number) => `M${from.toFixed(1)} 0q${(away * 0.2).toFixed(1)} ${(long / 2).toFixed(1)} ${away.toFixed(1)} ${long.toFixed(1)}`;
    for (const side of [-1, 0, 1]) light += strand(x + side * gap * 0.11, sway + side * gap * 0.14);
    dark += strand(x + gap * 0.36, sway);
  }
  return `<path d="${dark}" fill="none" stroke="#8a7a5e" stroke-width="${gap / 6}"/><path d="${light}" fill="none" stroke="#e0d4ba" stroke-width="${gap / 4}"/>`;
}

function leaf(day: number, month: string): string {
  const { width } = LEAF;
  const holes = Array.from({ length: 6 }, (_, i) => `<circle cx="${(width * (i + 0.5)) / 6}" cy="${width * 0.0765}" r="${width * 0.034}" fill="${WOOL.black}"/>`);
  return `<g transform="translate(${LEAF.x} ${LEAF.y}) rotate(-2.5)">
    <rect x="4" y="6" width="${width}" height="${width * 1.27}" fill="#000" opacity="0.35"/><rect width="${width}" height="${width * 1.27}" fill="#fefefa"/>
    <rect width="${width}" height="${width * 0.17}" fill="#c4161c"/>${holes.join("")}
    ${line({ text: String(day), x: width / 2, baseline: width * 0.83, size: width * 0.86, fill: "#c4161c", isCentred: true })}
    ${line({ text: month, x: width / 2, baseline: width * 1.12, size: width * 0.22, fill: "#5b5e66", isCentred: true })}</g>`;
}

interface Scene {
  game: Game;
  cards: readonly string[];
  /** What stands on the rug, and on its border. */
  title: string;
  label: string;
  /** Without a leaf the title stands in the middle. */
  leaf?: string;
}

/** The rug with what stands on it, and the cards in front of it. */
async function picture({ game, cards, title, label: words, leaf: day }: Scene): Promise<Uint8Array> {
  const { ground, edge } = RUGS[game];
  const { width, height } = PREVIEW;
  const piece = await borderPiece(game);
  const [across, down] = [piece.width * STITCH.width, BORDER_HEIGHT];
  const border = inline(
    await sharp(Buffer.from(piece.url.split(",")[1], "base64")).resize(across, Math.round(down), { kernel: "nearest", fit: "fill" }).png().toBuffer(),
  );
  const wool = [32 * STITCH.width, 32 * STITCH.height];
  const threads = await asPng("wool.webp", ...wool);
  const printed: Record<string, string> = Object.fromEntries(await Promise.all(cards.map(async (card) => [card, await faceAsPng(card)])));
  const size = Math.min(day ? 104 : 150, TEXT_WIDEST / widthOf(title));
  const label = underWords(game, (widthOf(words) * 58 + 40) / STITCH.width) * STITCH.width;
  const place = day ? { x: TEXT_LEFT } : { x: width / 2, isCentred: true };
  const hand = inFull(cards, (card) => printed[card], width - 2 * CARDS_MARGIN, height - CARDS_TOP);
  const side = EDGE * STITCH.width;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs>
      <pattern id="border" patternUnits="userSpaceOnUse" x="${(width - across) / 2}" y="${BORDER_TOP}" width="${across}" height="${down}"><image width="${across}" height="${down}" preserveAspectRatio="none" href="${border}"/></pattern>
      <pattern id="threads" patternUnits="userSpaceOnUse" width="${wool[0]}" height="${wool[1]}"><image width="${wool[0]}" height="${wool[1]}" href="${threads}"/></pattern></defs>
    <rect width="100%" height="100%" fill="${WOOL.black}"/>
    <rect width="100%" height="${BORDER_TOP}" fill="${WOOL[edge]}"/><rect x="${side}" y="${EDGE * STITCH.height}" width="${width - 2 * side}" height="${BORDER_TOP - EDGE * STITCH.height}" fill="${WOOL[ground]}"/>
    <rect y="${BORDER_TOP}" width="100%" height="${BORDER_HEIGHT}" fill="url(#border)"/><rect width="100%" height="${BORDER_TOP + BORDER_HEIGHT}" fill="url(#threads)" opacity="${THREADS}"/>
    <rect x="${(width - label) / 2}" y="${BORDER_TOP + STITCH.height}" width="${label}" height="${BORDER_HEIGHT - STITCH.height}" fill="${WOOL.black}"/>
    ${line({ text: words, x: width / 2, baseline: BORDER_TOP + BORDER_HEIGHT / 2 + 21, size: 58, fill: CHALK, isCentred: true })}
    <g transform="translate(0 ${BORDER_TOP + BORDER_HEIGHT})">${fringe(width, FRINGE, 8)}</g>
    ${day ?? ""}${line({ text: title, ...place, baseline: BORDER_TOP / 2 + size * 0.36, size, fill: CHALK })}
    <g transform="translate(${CARDS_MARGIN} ${CARDS_TOP + (height - CARDS_TOP - hand.height) / 2})">${hand.svg}</g></svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 62, mozjpeg: true }).toBuffer();
}

/** The hand of one day. */
export function preview({ date, game, cards }: Hand, language: Language): Promise<Uint8Array> {
  const texts = TEXTS[language];
  const { day, month } = dayAndMonth(date);
  return picture({ game, cards, title: `${texts.canYou} ${texts.inGame(gameName(game))}?`, label: texts.withThese, leaf: leaf(day, texts.months[month - 1]) });
}

/** The page that opens today's hand. */
export const homePreview = (language: Language) => picture({ game: HOME.game, cards: HOME.cards, title: NAME, label: TEXTS[language].handOfTheDay });
