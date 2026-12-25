// The pages of KrosKaart, as built in dist/, and what they say about a hand before somebody chooses a card.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { CONTRACTS } from "../src/kroskaart/hand.ts";
import { inHandOrder, isOurs } from "../src/kroskaart/trick.ts";
import { wordsIn } from "../src/kroskaart/words.ts";
import { DIST, assertKeepsNothing, partsOf } from "./app-page.mjs";
import { card } from "./kroskaart-code.mjs";
import { EXAMPLES, changed, read } from "./kroskaart-examples.mjs";

const PAGES = { nl: "/kroskaart/", en: "/kroskaart/en/", fr: "/kroskaart/fr/" };
const STORE_PAGE = "https://play.google.com/store/apps/details?id=be.krosstack.kroskaart";
const KINDS = [".js", ".css"];
const shown = (html) => html.replaceAll("&#39;", "'").replaceAll("&quot;", '"');
const examples = Object.entries(EXAMPLES);

test("the page says who plays, for what and what is trump, in three languages", () => {
  const said = (language, name) => {
    const { whoPlays, situation } = wordsIn(language);
    const hand = read(name);
    return [whoPlays(hand), ...situation(hand)].join(" ");
  };
  assert.equal(said("nl", "manillen, your partner holds the trick"), "Jij en Maria spelen tegen Jef en Lowie. Punten deze gift: wij\u00a020, zij\u00a09. Slag 4: Maria kwam uit.");
  assert.equal(said("nl", "manillen, you lead"), "Jij en Maria spelen tegen Jef en Lowie. Slag 1: jij komt uit.");
  assert.equal(said("nl", "manillen without trump, three on the table"), "Jij en Maria spelen tegen Jef en Lowie. Punten deze gift: wij\u00a013, zij\u00a017. Slag 5: Jef kwam uit.");
  assert.equal(said("nl", "wiezen, against two"), "Maria en Lowie spelen samen voor 8 slagen. Al gehaald: 1. Jij en Jef spelen tegen. Slag 3: Jef kwam uit.");
  assert.equal(said("nl", "wiezen, thirteen cards and you lead alone"), "Jij speelt abondance\u00a010. Slag 1: jij komt uit.");
  assert.equal(said("nl", "wiezen, with a partner"), "Jij en Jef spelen samen voor 8 slagen. Al gehaald: 2. Slag 5: Lowie kwam uit.");
  assert.equal(said("nl", "a miserie of the sender"), "Jij speelt miserie. Slag 3: Maria kwam uit.");
  assert.equal(said("nl", "an open miserie of Jef"), "Jef speelt open miserie. Jij, Maria en Lowie spelen tegen. Slag 3: Maria kwam uit.");
  assert.equal(said("nl", "an open miserie of three"), "Jij, Jef en Lowie spelen open miserie. Slag 1: jij komt uit.");
  assert.equal(said("en", "a troel"), "Trull! Jef and Maria play for 8 tricks. Taken so far: 2. You and Lowie defend. Trick 3: Maria led.");
  assert.equal(said("fr", "wiezen, against two"), "Maria et Lowie jouent ensemble pour 8 plis. Déjà faits\u00a0: 1. Vous et Jef défendez. Pli\u00a03\u00a0: Jef a entamé.");
});

test("in French the page speaks of Maria as a woman", () => {
  const alone = (declarer) => wordsIn("fr").whoPlays(changed("wiezen, against two", { reason: "spare", contract: { type: "alone", declarers: [declarer], target: 5, tricks: [0, 1, 1, 0] } }));
  assert.equal(alone(2), "Maria joue seule pour 5 plis. Déjà faits\u00a0: 1.");
  assert.equal(alone(1), "Jef joue seul pour 5 plis. Déjà faits\u00a0: 1.");
});

test("whoever defends alone reads a sentence for one", () => {
  const { type, target, tricks } = EXAMPLES["a miserie of the sender"].contract;
  const alone = changed("a miserie of the sender", { reason: "let_them_take", contract: { type, target, tricks, declarers: [1, 2, 3] } });
  const said = (language) => [wordsIn(language).whoPlays(alone), wordsIn(language).situation(alone)[0]].join(" ");
  assert.equal(said("nl"), "Jef, Maria en Lowie spelen miserie. Jij speelt tegen.");
  assert.equal(said("en"), "Jef, Maria and Lowie play misère. You defend.");
  assert.equal(said("fr"), "Jef, Maria et Lowie jouent misère. Vous défendez.");
});

test("the table says what is trump and where that comes from", () => {
  const said = (hand, language = "nl") => `${wordsIn(language).trumpIs(hand)} | ${wordsIn(language).trumpFrom(hand)}`;
  assert.equal(said(read("manillen, your partner holds the trick")), "Schoppen troef | Maria koos");
  assert.equal(said(read("manillen without trump, three on the table")), "Zonder troef | Jij koos");
  assert.equal(said(read("wiezen, against two")), "Harten troef | Jef draaide de\u00a04");
  assert.equal(said(read("wiezen, thirteen cards and you lead alone")), "Harten troef | Jij koos", "whoever plays abondance chooses, whatever was turned");
  assert.equal(said(read("a miserie of the sender")), " | ", "no trump in a miserie, which goes without saying");
  assert.equal(said(read("a troel")), "Klaveren troef | Jef had klaverenaas");
  const troel = EXAMPLES["a troel"].contract;
  assert.equal(said(changed("a troel", { trump: "h", contract: { ...troel, target: 9 } })), "Harten troef | Maria had 4 azen");
  assert.deepEqual(["en", "fr"].map((language) => said(read("a troel"), language)), ["Clubs are trumps | Jef had the ace of clubs", "Atout trèfle | Jef avait l’as de trèfle"]);
  const slam = { ...EXAMPLES["wiezen, thirteen cards and you lead alone"].contract, type: "solo_slim", target: 13 };
  const slamWith = (change) => said(changed("wiezen, thirteen cards and you lead alone", { contract: slam, ...change }));
  assert.equal(slamWith({}), "Harten troef | Lowie draaide de\u00a02");
  assert.equal(slamWith({ trump: "s" }), "Schoppen troef | Jij koos", "a slam of an old version of the app");
  assert.equal(said(read("wiezen, against two"), "en"), "Hearts are trumps | Jef turned the\u00a04");
  assert.equal(said(read("wiezen, against two"), "fr"), "Atout cœur | retourne de Jef\u00a0: le\u00a04");
  assert.equal(said(read("manillen without trump, three on the table"), "fr"), "Sans atout | votre choix");
  assert.equal(said(read("manillen, your partner holds the trick"), "fr"), "Atout pique | choix de Maria");
  // In French the verb and the pronoun change when it was the sender.
  assert.equal(said(changed("wiezen, thirteen cards and you lead alone", { contract: slam, dealer: 0, turned: "9h" }), "fr"), "Atout cœur | votre retourne\u00a0: le\u00a09");
  assert.equal(said(read("a troel, you have to lead one card"), "fr"), "Atout pique | Vous aviez l’as de pique");
  assert.equal(said({ ...read("a troel"), contract: { ...troel, target: 9, caller: 0, declarers: [0, 2] }, trump: 1 }, "fr"), "Atout cœur | Vous aviez 4 as");
});

test("the page says who can no longer follow, and who still has a card that everybody saw", () => {
  const said = (name, language = "nl") => wordsIn(language).othersHave(read(name)).join(" ");
  const missing = "manillen, your partner holds the trick";
  assert.equal(said(missing), "Maria heeft geen harten meer. Lowie heeft geen schoppen of klaveren meer.");
  assert.equal(said(missing, "en"), "Maria has no hearts left. Lowie has no spades or clubs left.");
  assert.equal(said(missing, "fr"), "Maria n’a plus de cœur. Lowie n’a plus de pique ni de trèfle.");
  assert.equal(said("manillen, you lead"), "");
  assert.equal(said("a troel"), "Maria heeft hartenaas en ruitenaas nog. Lowie draaide klaveren 4 en heeft die nog.", "the ace of spades lies on the table");
  assert.equal(said("a troel", "en"), "Maria still has the ace of hearts and the ace of diamonds. Lowie turned the 4 of clubs and still has it.");
  assert.equal(said("a troel", "fr"), "Maria a encore l’as de cœur et l’as de carreau. Lowie a retourné le 4 de trèfle et l’a encore.");
  assert.equal(said("wiezen, with a partner"), "Jef heeft geen harten meer.", "the turned card was played");
  assert.equal(said("wiezen, against two"), "Jef draaide harten 4 en heeft die nog.");
  assert.equal(said("an open miserie of Jef"), "", "the turned card lies in the open hand");
  assert.equal(said("a troel, you have to lead one card"), "Jef draaide klaveren 9 en heeft die nog. Maria heeft hartenaas, klaverenaas en ruitenaas nog.", "in the first trick nothing else tells who has the aces");
  assert.equal(said("wiezen, thirteen cards and you lead alone"), "Lowie draaide harten 2 en heeft die nog.", "that did not make trump");
  const slim = { ...EXAMPLES["wiezen, thirteen cards and you lead alone"].contract, type: "solo_slim", target: 13 };
  assert.deepEqual(wordsIn("nl").othersHave(changed("wiezen, thirteen cards and you lead alone", { contract: slim })), [], "the sign of trump already tells it");
  const both = changed("a troel, you have to lead one card", { turned: "Ad", dealer: 2 });
  assert.equal(wordsIn("nl").othersHave(both).join(" "), "Maria draaide ruitenaas en heeft die nog. Maria heeft hartenaas en klaverenaas nog.");
  const four = changed("a troel", { contract: { ...EXAMPLES["a troel"].contract, target: 9 }, trump: "h", turned: "Jd" });
  assert.equal(wordsIn("nl").othersHave(four).join(" "), "Maria heeft hartenaas en ruitenaas nog.", "all aces were Maria's, and the turned card fell");
});

test("the page says why some cards are not allowed, in the words of the app", () => {
  const demands = Object.fromEntries(examples.map(([name]) => [name, wordsIn("nl").demand(read(name))]));
  assert.deepEqual(demands, {
    "manillen, your partner holds the trick": "Volg klaveren.",
    "manillen, you lead": "",
    "manillen, you have to trump": "Je moet troeven.",
    "manillen without trump, three on the table": "Hoger in schoppen.",
    "manillen, the last card": "",
    "wiezen, against two": "Volg schoppen.",
    "wiezen, thirteen cards and you lead alone": "",
    "wiezen, with a partner": "Volg harten.",
    "a miserie of the sender": "Volg schoppen.",
    "an open miserie of Jef": "Volg klaveren.",
    "an open miserie of three": "",
    "a troel": "Volg schoppen.",
    "a troel, you have to lead one card": "Kom uit met schoppenaas.",
  });
  const lead = read("a troel, you have to lead one card");
  assert.equal(wordsIn("en").demand(lead), "Lead with the ace of spades.");
  assert.equal(wordsIn("fr").demand(lead), "Entamez\u00a0: l’as de pique.");
});

test("every contract has its sentence, with every gap filled in", () => {
  for (const language of Object.keys(PAGES)) {
    const { whoPlays, openHand } = wordsIn(language);
    assert.match(openHand(1), /Jef/);
    let sentences = 0;
    for (const type of CONTRACTS) {
      const parties = { together: [[0, 2], [1, 3]], troel: [[0, 2], [1, 3]], miserie: [[0], [1], [0, 1], [1, 2]], open_miserie: [[0], [1], [0, 1], [1, 2]] }[type] ?? [[0], [1]];
      for (const declarers of parties) {
        const hand = { contract: { type, declarers, target: type.endsWith("miserie") ? 0 : 9, tricks: [0, 0, 0, 0] }, cards: [] };
        const sentence = whoPlays(hand);
        assert.doesNotMatch(sentence, /%|undefined|NaN/, sentence);
        for (const seat of declarers.filter(Boolean)) assert.ok(sentence.includes(["", "Jef", "Maria", "Lowie"][seat]), sentence);
        sentences++;
      }
    }
    assert.equal(sentences, 20, language);
  }
});

test("a friend who does not know the game can read what it is, in the words that the page uses", () => {
  const said = (name, language = "nl") => wordsIn(language).rulesOf(read(name));
  const words = (name, language) => said(name, language).map(([word]) => word);
  assert.deepEqual(words("manillen, you lead"), ["Slag", "Troef", "Van hoog naar laag", "Punten"]);
  assert.deepEqual(words("manillen without trump, three on the table"), ["Slag", "Van hoog naar laag", "Punten"], "no word about a trump that is not there");
  assert.deepEqual(words("wiezen, against two"), ["Slag", "Troef", "Van hoog naar laag", "Wie wint?"]);
  assert.deepEqual(words("a miserie of the sender"), ["Slag", "Van hoog naar laag", "Wie wint?"]);
  assert.deepEqual(words("a troel"), ["Slag", "Troef", "Van hoog naar laag", "Troel", "Wie wint?"]);
  const meaning = (name, word, language) => said(name, language).find(([each]) => each === word)[1];
  assert.match(meaning("manillen, you lead", "Troef"), /klaveren/i, "the trump of this hand");
  assert.match(meaning("manillen, you lead", "Van hoog naar laag"), /^10, aas, heer, dame, boer, 9, 8, 7\.$/);
  assert.match(meaning("wiezen, against two", "Van hoog naar laag"), /^Aas, heer, dame, boer, 10/);
  assert.match(meaning("manillen, you lead", "Punten"), /10.*5.*aas.*4.*heer.*3.*dame.*2.*boer.*1/);
  assert.match(meaning("a miserie of the sender", "Wie wint?"), /geen enkele slag/);
  assert.match(meaning("wiezen, against two", "Slag"), /uitkomt/, "the page says who \"kwam uit\"");
  assert.match(meaning("a troel", "Troel"), /drie azen.*vierde/);
  const { contract, ...fourAces } = read("a troel");
  assert.match(wordsIn("nl").rulesOf({ ...fourAces, contract: { ...contract, target: 9 }, trump: 1 }).at(-2)[1], /vier azen.*hoogste harten/);
  const goal = (name, language, contract) => wordsIn(language).rulesOf(changed(name, contract ? { reason: "spare", contract: { ...EXAMPLES[name].contract, ...contract } } : {})).at(-1)[1].split(". ")[0];
  assert.equal(goal("wiezen, against two", "nl"), "Maria en Lowie moeten minstens 8 van de 13 slagen halen");
  assert.equal(goal("wiezen, with a partner", "en"), "You and Jef have to take at least 8 of the 13 tricks");
  assert.equal(goal("wiezen, against two", "fr"), "Maria et Lowie doivent faire au moins 8 des 13 plis");
  assert.equal(goal("wiezen, thirteen cards and you lead alone", "nl", { type: "solo", target: 13 }), "Jij moet alle 13 slagen halen", "the top of the page has no number for a solo");
  assert.equal(goal("wiezen, thirteen cards and you lead alone", "fr", { type: "solo", target: 13 }), "Vous devez faire les 13 plis");
  assert.equal(goal("wiezen, against two", "en", { type: "alone", declarers: [1], target: 5 }), "Jef has to take at least 5 of the 13 tricks");
  for (const language of Object.keys(PAGES)) for (const [name] of examples) for (const [word, sentence] of said(name, language)) {
    assert.match(word, /^\p{Lu}[^.%]+$/u, `${language} ${name}`);
    assert.match(sentence, /^[\p{Lu}\d][^%]+\.$/u, `${language} ${name}`);
    assert.doesNotMatch(sentence, /undefined|NaN/);
  }
});

test("a card has its name as people say it", () => {
  const names = (language) => ["7d", "Qh", "As", "Tc"].map((each) => wordsIn(language).cardName(card(each)));
  assert.deepEqual(names("nl"), ["ruiten 7", "hartendame", "schoppenaas", "klaveren 10"]);
  assert.deepEqual(names("en"), ["the 7 of diamonds", "the queen of hearts", "the ace of spades", "the 10 of clubs"]);
  assert.deepEqual(names("fr"), ["le 7 de carreau", "la dame de cœur", "l’as de pique", "le 10 de trèfle"]);
});

test("the hand lies as the app holds it: trump first in wiezen, and the ten on top in manillen", () => {
  const order = (name) => inHandOrder(read(name).cards, read(name));
  assert.deepEqual(order("manillen, you lead"), ["As", "8h", "7h", "Ac", "Qc", "Td", "Qd", "Jd"].map(card));
  assert.deepEqual(order("wiezen, with a partner"), ["6h", "4h", "7s", "4s", "2s", "Kd", "9d", "6d", "2d"].map(card));
});

test("the frame has the colour of your side for whoever plays with you", () => {
  const ours = (name) => [0, 1, 2, 3].filter((seat) => isOurs(seat, read(name).contract));
  assert.deepEqual(ours("manillen, you lead"), [0, 2]);
  assert.deepEqual(ours("wiezen, against two"), [0, 1]);
  assert.deepEqual(ours("a miserie of the sender"), [0]);
  assert.deepEqual(ours("an open miserie of Jef"), [0, 2, 3]);
  assert.deepEqual(ours("an open miserie of three"), [0], "everybody plays a miserie alone");
});

test("a chat gets the question, both games and a picture of the promised size, in the language of the page", async () => {
  const questions = { nl: "Wat speel jij? KrosKaart", en: "Your play? KrosKaart", fr: "Que jouer\u00a0? KrosKaart" };
  for (const [language, address] of Object.entries(PAGES)) {
    const [html] = partsOf(address, KINDS);
    assert.match(html, new RegExp(`<html lang="${language}"`));
    const title = shown(/<meta property="og:title" content="([^"]*)"/.exec(html)[1]);
    assert.equal(title, questions[language]);
    assert.match(html, new RegExp(`<meta property="og:image" content="https://krosstack\\.com${address}preview\\.jpg"`));
    const { format, width, height } = await sharp(join(DIST, address, "preview.jpg")).metadata();
    assert.equal(format, "jpeg");
    assert.ok(html.includes(`<meta property="og:image:width" content="${width}"`), `${width} wide`);
    assert.ok(html.includes(`<meta property="og:image:height" content="${height}"`), `${height} high`);
    for (const [other, where] of Object.entries(PAGES)) assert.ok(html.includes(`hreflang="${other}" href="https://krosstack.com${where}"`), `${address} names ${other}`);
  }
});

test("the footer leads to the app's privacy policy in the language of the page", () => {
  const policy = readFileSync(join(DIST, "kroskaart/privacy/index.html"), "utf8");
  for (const [language, address] of Object.entries(PAGES)) {
    const [html] = partsOf(address, KINDS);
    const links = [...html.matchAll(/href="(\/kroskaart\/privacy\/[^"]*)"/g)].map(([, link]) => link);
    assert.deepEqual(links, [`/kroskaart/privacy/#${language}`]);
    assert.ok(policy.includes(`id="${language}"`), `the policy has ${language}`);
  }
});

test("the poster waits three seconds for the hand, and then shows itself", () => {
  const css = partsOf(PAGES.nl, KINDS).join("\n");
  const waiting = [...css.matchAll(/\.asked \[data-poster\]\{([^}]*)\}/g)].map(([, rule]) => rule);
  assert.equal(waiting.length, 1);
  assert.deepEqual(waiting[0].replace("animation:", "").split(" ").sort(), ["3s", "step-end", "wait-for-hand"]);
  assert.match(css, /@keyframes wait-for-hand\{0%\{visibility:hidden\}\}/);
});

test("Android gets the way to the store, and an iPhone hears that the app is not for it", () => {
  for (const address of Object.values(PAGES)) {
    const [html, ...loaded] = partsOf(address, KINDS);
    const mains = html.split("<main").slice(1).map((part) => part.split("</main>")[0]);
    assert.equal(mains.length, 2, "the hand and the poster");
    for (const main of mains) {
      assert.ok(main.includes(`<a data-android href="${STORE_PAGE}"`), "the way is only for Android");
      assert.equal(main.split("play.google.com").length, 2, "no other way to the store");
      assert.match(main, /<(p|span) data-apple hidden/);
    }
    const code = [html, ...loaded].join("\n");
    for (const mark of ["[data-android]", "[data-apple]"]) assert.ok(code.includes(mark), `${mark} in a script`);
  }
});

test("the page has every court card, and gives no advice before somebody chose", () => {
  for (const address of Object.values(PAGES)) {
    const [html, ...loaded] = partsOf(address, KINDS);
    const pictures = new Set([...loaded.join("\n").matchAll(/\/_astro\/([shcd][jqk]\.[\w-]+\.webp)/g)].map((match) => match[1]));
    assert.equal(pictures.size, 12, address);
    for (const file of pictures) assert.ok(existsSync(join(DIST, "_astro", file)), file);
    assert.match(html, /<h2 data-tip tabindex="-1"><\/h2>/);
    assert.match(html, /<main class="hand" data-hand hidden>/);
  }
});

test("the pages keep nothing on the device and ask no other server for anything", () => {
  for (const address of Object.values(PAGES)) assertKeepsNothing(address, KINDS, { hosts: ["krosstack.com", "play.google.com", "www.w3.org"], languages: Object.values(PAGES) });
});
