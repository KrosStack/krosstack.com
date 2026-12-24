// The pages of KrosKaart, as built in dist/, and the code of the hand that a link carries behind its #.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { CONTRACTS, REASONS, checkOf, handIn } from "../src/kroskaart/hand.ts";
import { inHandOrder, isOurs, wordsIn } from "../src/kroskaart/texts.ts";
import { DIST, assertKeepsNothing, partsOf } from "./app-page.mjs";
import { card, cards, codeOf } from "./kroskaart-code.mjs";
import { EXAMPLES } from "./kroskaart-examples.mjs";

const PAGES = { nl: "/kroskaart/", en: "/kroskaart/en/", fr: "/kroskaart/fr/" };
const STORE_PAGE = "https://play.google.com/store/apps/details?id=be.krosstack.kroskaart";
const KINDS = [".js", ".css"];
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const shown = (html) => html.replaceAll("&#39;", "'").replaceAll("&quot;", '"');
const examples = Object.entries(EXAMPLES);
const read = (name) => handIn(`#${codeOf(EXAMPLES[name])}`);
/** Changes one thing about a hand that is possible. */
const changed = (name, change) => handIn(`#${codeOf({ ...EXAMPLES[name], ...change })}`);
/** Writes a number over some bits of the code of an example, which the names of cards cannot do, with a check that fits. */
function overwritten(name, at, size, value) {
  const digits = [...codeOf(EXAMPLES[name]).slice(1, -2)];
  const bits = digits.map((digit) => DIGITS.indexOf(digit).toString(2).padStart(6, "0")).join("");
  const other = bits.slice(0, at) + value.toString(2).padStart(size, "0") + bits.slice(at + size);
  const code = `1${other.match(/.{6}/g).map((six) => DIGITS[parseInt(six, 2)]).join("")}`;
  return handIn(`#${code}${checkOf(code)}`);
}

test("the code of a hand stays the same, because people keep the links they were sent", () => {
  const codes = Object.fromEntries(examples.map(([name, hand]) => [name, codeOf(hand)]));
  assert.deepEqual(codes, JSON.parse(readFileSync(new URL("kroskaart-codes.json", import.meta.url), "utf8")));
});

test("every hand that the app can send comes back as it was", () => {
  assert.equal(examples.length, 13);
  for (const [name, sent] of examples) {
    const hand = handIn(`#${codeOf(sent)}`);
    assert.ok(hand, name);
    const played = (sent.table ?? "").split(" ").filter(Boolean);
    assert.deepEqual(hand, {
      trump: sent.trump ? "shcd".indexOf(sent.trump) : null,
      table: played.map((each, index) => ({ seat: 4 - played.length + index, card: card(each) })),
      cards: cards(sent.hand),
      allowed: cards(sent.allowed ?? sent.hand),
      tip: card(sent.tip),
      reason: sent.reason,
      open: Object.entries(sent.open ?? {}).map(([seat, names]) => ({ seat: Number(seat), cards: cards(names) })),
      ...(sent.points ? { points: sent.points } : { contract: sent.contract }),
    }, name);
  }
});

test("a code with one other character, a part missing or something behind it gives no hand", () => {
  let tried = 0;
  for (const [name, sent] of examples) {
    const code = codeOf(sent);
    for (let at = 0; at < code.length; at++) {
      for (const other of [DIGITS[(DIGITS.indexOf(code[at]) + 1) % 64], DIGITS[(DIGITS.indexOf(code[at]) + 32) % 64], "%", "."]) {
        assert.equal(handIn(`#${code.slice(0, at)}${other}${code.slice(at + 1)}`), null, `${name}: ${other} at ${at}`);
        tried++;
      }
      assert.equal(handIn(`#${code.slice(0, at)}`), null, `${name}: the first ${at}`);
    }
    for (const more of ["A", ".", "=", "&fbclid=1"]) assert.equal(handIn(`#${code}${more}`), null, `${name}: ${more} behind it`);
  }
  assert.ok(tried > 800, `${tried} tried`);
  for (const text of ["", "#", "#1", "#<img src=x>"]) assert.equal(handIn(text), null, text);
});

test("a hand that the game cannot come to is not shown, even with a code that fits", () => {
  const manillen = "manillen, your partner holds the trick";
  const wiezen = "wiezen, against two";
  const contract = EXAMPLES[wiezen].contract;
  assert.ok(read(manillen) && read(wiezen));
  const impossible = {
    "a card twice": changed(manillen, { table: "Th Qh" }),
    "a card below the seven in manillen": changed(manillen, { table: "Th 6h" }),
    "nine cards in manillen": changed(manillen, { hand: "Ks 9s Qh Jh 8h Jc Qc Kc Ac" }),
    "more points than there are": changed(manillen, { points: [40, 30] }),
    "another suit while the hand can follow": changed(manillen, { allowed: "Qh Jh 8h Jc" }),
    "a lead with some of the cards": changed(manillen, { table: "", allowed: "Qh Jh" }),
    "a tip that is not allowed": changed(manillen, { tip: "Jc" }),
    "too many tricks": changed(wiezen, { contract: { ...contract, tricks: [1, 1, 0, 1] } }),
    "too few tricks": changed(wiezen, { contract: { ...contract, tricks: [0, 0, 0, 0] } }),
    "one who plays together": changed(wiezen, { contract: { ...contract, declarers: [1] } }),
    "nobody who plays": changed(wiezen, { contract: { ...contract, declarers: [] } }),
    "no trump without a miserie": changed(wiezen, { trump: undefined }),
    "trump in a miserie": changed("a miserie of the sender", { trump: "h" }),
    "no tricks to take without a miserie": changed(wiezen, { contract: { ...contract, target: 0 } }),
    "tricks to take in a miserie": changed("a miserie of the sender", { contract: { ...EXAMPLES["a miserie of the sender"].contract, target: 8 } }),
    "an open hand that is too short": changed("an open miserie of Jef", { open: { 1: "Ks 7s Jh 6h 4h Ac Tc 9c Ad Kd Td" } }),
  };
  assert.deepEqual(Object.entries(impossible).filter(([, hand]) => hand !== null).map(([name]) => name), []);
});

test("a hand without cards is no hand", () => {
  assert.equal(overwritten("manillen, the last card", 6 + 6, 52, 0), null);
});

test("something behind the hand or a foreign character gives no hand, even with a check that fits", () => {
  const data = codeOf(EXAMPLES["manillen, you lead"]).slice(0, -2);
  const withCheck = (text) => handIn(`#${text}${checkOf(text)}`);
  assert.deepEqual(withCheck(data), read("manillen, you lead"));
  assert.equal(withCheck(`${data}A`), null);
  // A character that is no digit would count as six ones, just as "_" does.
  assert.ok(data.includes("_"));
  assert.equal(withCheck(data.replace("_", "%")), null);
});

test("a number that stands for nothing gives no hand", () => {
  const manillen = "manillen, your partner holds the trick";
  const wiezen = "wiezen, against two";
  // Where the numbers stand: behind the game, trump, the count and the cards on the table come 52 bits for the hand, one
  // for each of its cards, and the tip.
  const reason = 6 + 2 * 6 + 52 + 6 + 4;
  const target = 6 + 3 * 6 + 52 + 11 + 4 + 5 + 3 + 4;
  assert.deepEqual(overwritten(manillen, 1, 3, 3), read(manillen), "trump");
  assert.deepEqual(overwritten(manillen, 6, 6, card("Th")), read(manillen), "a card on the table");
  assert.deepEqual(overwritten(manillen, reason, 5, REASONS.indexOf("risk_points")), read(manillen), "the reason");
  assert.deepEqual(overwritten(wiezen, target, 4, 8), read(wiezen), "the tricks they need");
  for (const trump of [5, 6, 7]) assert.equal(overwritten(manillen, 1, 3, trump), null, `trump ${trump}`);
  for (const other of [52, 63]) assert.equal(overwritten(manillen, 6, 6, other), null, `card ${other}`);
  for (let other = REASONS.length; other < 32; other++) assert.equal(overwritten(manillen, reason, 5, other), null, `reason ${other}`);
  for (const tricks of [14, 15]) assert.equal(overwritten(wiezen, target, 4, tricks), null, `${tricks} tricks`);
});

test("the page says who plays, for what and what is trump, in three languages", () => {
  const said = (language, name) => {
    const { whoPlays, situation } = wordsIn(language);
    const hand = read(name);
    return `${whoPlays(hand)} ${situation(hand)}`.trim();
  };
  assert.equal(said("nl", "manillen, your partner holds the trick"), "Jij en Maria spelen tegen Jef en Lowie. Deze gift: wij 12, zij 9. Maria kwam uit.");
  assert.equal(said("nl", "manillen, you lead"), "Jij en Maria spelen tegen Jef en Lowie. Jij komt uit.");
  assert.equal(said("nl", "manillen without trump, three on the table"), "Jij en Maria spelen tegen Jef en Lowie. Zonder troef. Deze gift: wij 0, zij 34. Jef kwam uit.");
  assert.equal(said("nl", "wiezen, against two"), "Jef en Lowie spelen samen voor 8 slagen. Al gehaald: 2. Jij en Maria spelen tegen. Jef kwam uit.");
  assert.equal(said("nl", "wiezen, thirteen cards and you lead alone"), "Jij speelt abondance 10. Jij komt uit.");
  assert.equal(said("nl", "wiezen, with a partner"), "Jij en Lowie spelen samen voor 8 slagen. Al gehaald: 3. Lowie kwam uit.");
  assert.equal(said("nl", "a miserie of the sender"), "Jij speelt miserie. Lowie kwam uit.");
  assert.equal(said("nl", "an open miserie of Jef"), "Jef speelt open miserie. Jij, Maria en Lowie spelen tegen. Jef kwam uit.");
  assert.equal(said("nl", "an open miserie of all four"), "Jij, Jef, Maria en Lowie spelen open miserie. Jij komt uit.");
  assert.equal(said("en", "a troel"), "Trull! Maria and Lowie play for 8 tricks. Taken so far: 2. You and Jef defend. Maria led.");
  assert.match(said("fr", "wiezen, against two"), /^Jef et Lowie jouent ensemble pour 8 plis\. Déjà faits\u00a0: 2\. Vous et Maria défendez\. Jef a entamé\.$/);
});

test("whoever defends alone reads a sentence for one", () => {
  const { type, target, tricks } = EXAMPLES["a miserie of the sender"].contract;
  const alone = changed("a miserie of the sender", { contract: { type, target, tricks, declarers: [1, 2, 3] } });
  const said = (language) => `${wordsIn(language).whoPlays(alone)} ${wordsIn(language).situation(alone)}`;
  assert.equal(said("nl"), "Jef, Maria en Lowie spelen miserie. Jij speelt tegen. Lowie kwam uit.");
  assert.equal(said("en"), "Jef, Maria and Lowie play misère. You defend. Lowie led.");
  assert.equal(said("fr"), "Jef, Maria et Lowie jouent misère. Vous défendez. Lowie a entamé.");
});

test("the page says why some cards are not allowed, in the words of the app", () => {
  const demands = Object.fromEntries(examples.map(([name]) => [name, wordsIn("nl").demand(read(name))]));
  assert.deepEqual(demands, {
    "manillen, your partner holds the trick": "Volg harten.",
    "manillen, you lead": "",
    "manillen, you have to trump": "Je moet troeven.",
    "manillen without trump, three on the table": "Hoger in harten.",
    "manillen, the last card": "",
    "wiezen, against two": "Volg klaveren.",
    "wiezen, thirteen cards and you lead alone": "",
    "wiezen, with a partner": "Volg klaveren.",
    "a miserie of the sender": "Volg harten.",
    "an open miserie of Jef": "Volg klaveren.",
    "an open miserie of all four": "",
    "a troel": "Volg klaveren.",
    "a troel, you have to lead one card": "Kom uit met klaverenaas.",
  });
  const lead = read("a troel, you have to lead one card");
  assert.equal(wordsIn("en").demand(lead), "Lead with the ace of clubs.");
  assert.equal(wordsIn("fr").demand(lead), "Entamez\u00a0: l’as de trèfle.");
});

test("every contract and every reason has its sentence, with every gap filled in", () => {
  // With the 8 of hearts as the tip, a lower heart, higher cards and high cards of other suits stay in this hand.
  const hand = { ...read("manillen, you lead"), tip: card("8h") };
  for (const language of Object.keys(PAGES)) {
    const { whoPlays, why, openHand } = wordsIn(language);
    for (const reason of REASONS) {
      const [short, more] = why({ ...hand, reason });
      assert.match(short, /^[^%]+\.$/, `${language} ${reason}`);
      assert.match(more, ["spare", "cannot_duck"].includes(reason) ? /^$/ : /^[^%]+\.$/, `${language} ${reason}`);
    }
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

test("the page adds to a reason only what is true for the hand", () => {
  const lineFor = (reason, hand, tip, trump, contract) => wordsIn("nl").why({ reason, cards: cards(hand), tip: card(tip), trump: trump === undefined ? null : "shcd".indexOf(trump), contract })[1];
  const wiezen = { type: "alone", declarers: [0], target: 5, tricks: [0, 0, 0, 0] };
  const keepHigh = "Hou je hoge kaarten voor een andere slag.";
  assert.equal(lineFor("leave_to_partner", "Kc 7c", "7c", "d", wiezen), keepHigh);
  assert.equal(lineFor("leave_to_partner", "Tc 7c", "7c", "d", wiezen), "", "a ten is not high in wiezen");
  assert.equal(lineFor("leave_to_partner", "Jc 7c", "7c", "d", wiezen), keepHigh, "a jack is high in wiezen");
  assert.equal(lineFor("leave_to_partner", "Tc 7c", "7c", "d"), keepHigh, "a ten is the highest in manillen");
  assert.equal(lineFor("leave_to_partner", "Kc 7c", "7c", "d"), keepHigh, "a king is high in manillen");
  assert.equal(lineFor("leave_to_partner", "Qc Jc 7c", "7c", "d"), "", "a queen is not high in manillen");
  assert.equal(lineFor("leave_to_partner", "Jc Qc", "Qc", "d", wiezen), "", "what stays is lower");
  for (const reason of ["lead_low", "give_little"]) {
    assert.equal(lineFor(reason, "9c 7h", "7h", "d"), "Je beste kaarten hou je voor later.");
    assert.equal(lineFor(reason, "9c 7h", "9c", "d"), "");
    assert.equal(lineFor(reason, "9c", "9c", "d"), "", "the last card");
  }
  assert.equal(lineFor("lead_high", "Kc 7c", "Kc", "d", wiezen), "Wat je dan nog hebt, is meer waard.");
  assert.equal(lineFor("lead_high", "Kc 7h", "Kc", "d", wiezen), "", "nothing left of that suit");
  assert.equal(lineFor("lead_trump", "Qd Ah", "Qd", "d", wiezen), "Daarna kunnen ze je hoge kaarten niet meer aftroeven.");
  assert.equal(lineFor("lead_trump", "Qd Ad 7h", "Qd", "d", wiezen), "", "nothing high left to protect");
  assert.equal(lineFor("lead_trump", "Qd Qh", "Qd", "d"), "", "nothing high left in manillen");
  assert.equal(lineFor("shed_high", "Kc 7c", "Kc", undefined, wiezen), "Later zit die misschien in de weg.");
  assert.equal(lineFor("shed_high", "Kc", "Kc", undefined, wiezen), "", "there is no later");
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
  assert.deepEqual(order("wiezen, with a partner"), ["Qd", "Jd", "5d", "3d", "2d", "Ks", "Qs", "Ac", "Kc"].map(card));
});

test("the frame has the colour of your side for whoever plays with you", () => {
  const ours = (name) => [0, 1, 2, 3].filter((seat) => isOurs(seat, read(name).contract));
  assert.deepEqual(ours("manillen, you lead"), [0, 2]);
  assert.deepEqual(ours("wiezen, against two"), [0, 2]);
  assert.deepEqual(ours("a miserie of the sender"), [0]);
  assert.deepEqual(ours("an open miserie of Jef"), [0, 2, 3]);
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
