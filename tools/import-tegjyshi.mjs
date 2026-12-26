// Copies the faces of the cards of Te Gjyshi, so that its pages show the same deck as the app:
//   node tools/import-tegjyshi.mjs C:/Github/KrosSofra/shared/src/commonMain/composeResources/drawable
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const app = process.argv[2];
const faces = fileURLToPath(new URL("../src/tegjyshi/faces/", import.meta.url));
/** The largest card on a page is 141 wide on a computer and 92 on a phone, whose screen has three dots for each. */
const WIDTH = 300;

const RANKS = { a: "A", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7", 8: "8", 9: "9", t: "10", j: "J", q: "Q", k: "K" };
/** The name of every card in the app, and in hands.json. */
const CARDS = [
  ...[..."shcd"].flatMap((suit) => Object.entries(RANKS).map(([rank, written]) => [`${rank}${suit}`, `${written}${suit}`])),
  ["joker_black", "bj"],
  ["joker_red", "rj"],
];

mkdirSync(faces, { recursive: true });
for (const [name, card] of CARDS) {
  const face = sharp(join(app, `card_${name}.webp`)).resize(WIDTH);
  await face.webp({ quality: 75, alphaQuality: 80, effort: 6, preset: "drawing", smartSubsample: true }).toFile(join(faces, `${card}.webp`));
}
