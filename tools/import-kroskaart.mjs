// Copies the sentences and the court cards of KrosKaart, so that its page says and shows the same as the app:
//   node tools/import-kroskaart.mjs C:/Github/KrosKaart/app/src/main/res
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONTRACTS, REASONS } from "../src/kroskaart/hand.ts";

const app = process.argv[2];
const page = fileURLToPath(new URL("../src/kroskaart/", import.meta.url));

const LANGUAGES = { nl: "values-nl", en: "values", fr: "values-fr" };
const SEVERAL_PLAY = ["miserie", "open_miserie"];
/** For these reasons the app has no sentence of their own name. */
const BORROWS = ["lead_strong", "let_them_take", "miserie_to_come", "miserie_has_to", "unexplained"];
const KEYS = [
  "manillen", "wiezen", "manillen_pitch", "wiezen_pitch", "share_question", "picture_teams", "open_hand",
  "you", "and", "ask_lead_with", "ask_follow", "ask_higher", "ask_trump", "ask_trump_higher", "ask_discard", "trump_word", "trump_is", "no_trump", "suit_spades", "suit_hearts", "suit_clubs", "suit_diamonds",
  "card_jack", "card_queen", "card_king", "card_ace", "rank_jack", "rank_queen", "rank_king", "rank_ace",
  "the_jack", "the_queen", "the_king", "the_ace", "the_number",
  ...REASONS.filter((reason) => !BORROWS.includes(reason)).map((reason) => `why_${reason}`),
  "why_keep", "why_lone", "why_bare", "why_keep_trump", "why_cannot_win_lone", "why_let_take", "why_let_go_over", "why_let_them_go_over", "why_has_to_go_over",
  ...CONTRACTS.filter((type) => !SEVERAL_PLAY.includes(type)).flatMap((type) => [`contract_${type}`, `contract_${type}_you`]),
  "contract_alone_she",
  ...SEVERAL_PLAY.flatMap((type) => ["one", "many", "you", "many_you"].map((who) => `contract_${type}_${who}`)),
];

/** An Android text as it is on the screen. */
const shown = (text) => text.replaceAll("\\'", "'").replaceAll('\\"', '"').replaceAll("&amp;", "&").replace(/\\u(\w{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16)));
/** French writes a space before these signs, and a line must not break there. */
const kept = (text) => text.replace(/ (?=[:;?!])/g, "\u00a0");

const words = Object.fromEntries(
  Object.entries(LANGUAGES).map(([language, folder]) => {
    const texts = new Map([...readFileSync(join(app, folder, "strings.xml"), "utf8").matchAll(/<string name="(\w+)"[^>]*>([^<]*)<\/string>/g)].map(([, key, text]) => [key, kept(shown(text))]));
    const missing = KEYS.filter((key) => !texts.has(key));
    if (missing.length) throw new Error(`${folder} has no ${missing.join(", ")}`);
    return [language, Object.fromEntries(KEYS.map((key) => [key, texts.get(key)]))];
  }),
);
writeFileSync(join(page, "words.json"), `${JSON.stringify(words, null, 1)}\n`);

mkdirSync(join(page, "courts"), { recursive: true });
for (const suit of "shcd") for (const rank of "jqk") copyFileSync(join(app, "drawable-nodpi", `court_${suit}${rank}_small.webp`), join(page, "courts", `${suit}${rank}.webp`));
for (const figure of ["figure_king", "figure_queen"]) copyFileSync(join(app, "drawable-nodpi", `${figure}.webp`), join(page, `${figure}.webp`));
copyFileSync(join(app, "font", "jost_index.ttf"), join(page, "index-letters.ttf"));
