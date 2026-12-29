// Copies what the cards of Te Gjyshi are printed with, so that its pages show the same deck as the app: the signs of the
// four suits, in their ink, and the two jokers. The rest of a card is drawn by src/tegjyshi/cards.ts.
//   node tools/import-tegjyshi.mjs C:/Github/KrosSofra/shared/src/commonMain/composeResources/drawable
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const app = process.argv[2];
const faces = fileURLToPath(new URL("../src/tegjyshi/faces/", import.meta.url));
/** The inks of the app, in its Face.kt. */
const INK = { s: "#17161a", h: "#cb1520", c: "#17161a", d: "#cb1520" };
/** The largest card on a page is 141 wide on a computer and 92 on a phone, whose screen has three dots for each. */
const WIDTH = 300;

mkdirSync(faces, { recursive: true });
for (const [suit, background] of Object.entries(INK)) {
  // The app keeps only the shape of a sign.
  const shape = await sharp(join(app, `sign_${suit}.webp`)).ensureAlpha().toBuffer({ resolveWithObject: true });
  const { width, height } = shape.info;
  const dyed = sharp({ create: { width, height, channels: 4, background } }).composite([{ input: shape.data, blend: "dest-in" }]);
  await dyed.webp({ lossless: true, effort: 6 }).toFile(join(faces, `${suit}.webp`));
}
for (const [name, card] of [["joker_black", "bj"], ["joker_red", "rj"]]) {
  const face = sharp(join(app, `card_${name}.webp`)).resize(WIDTH);
  await face.webp({ quality: 75, alphaQuality: 80, effort: 6, preset: "drawing", smartSubsample: true }).toFile(join(faces, `${card}.webp`));
}
