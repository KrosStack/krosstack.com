// The pages of KrosKaart, as built in dist/, and the code of the hand that a link carries behind its #.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { CONTRACTS, REASONS, checkOf, handIn } from "../src/kroskaart/hand.ts";
import { inHandOrder, wordsIn } from "../src/kroskaart/texts.ts";
import { isOurs } from "../src/kroskaart/trick.ts";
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
/** Writes a number over some bits of the code of a hand, which the names of cards cannot do, with a check that fits. */
function overwritten(sent, at, size, value) {
  const digits = [...codeOf(sent).slice(1, -2)];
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
      allowed: cards(sent.allowed),
      tip: card(sent.tip),
      reason: sent.reason,
      open: Object.entries(sent.open ?? {}).map(([seat, names]) => ({ seat: Number(seat), cards: cards(names) })),
      dealer: sent.dealer,
      fallen: cards(sent.fallen ?? ""),
      missing: Object.entries(sent.missing ?? {}).map(([seat, suits]) => ({ seat: Number(seat), suits: [...suits].map((suit) => "shcd".indexOf(suit)).sort() })),
      ...(sent.points ? { points: sent.points } : { contract: sent.contract, turned: card(sent.turned) }),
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
  const abondance = "wiezen, thirteen cards and you lead alone";
  const opening = "a troel, you have to lead one card";
  const [miserie, slam, troel] = ["a miserie of the sender", abondance, opening].map((name) => EXAMPLES[name].contract);
  const { allowed } = EXAMPLES[manillen];
  const [notAllowed] = EXAMPLES[manillen].hand.split(" ").filter((each) => !allowed.includes(each));
  assert.ok(read(manillen) && read(wiezen) && notAllowed);
  // Maria has three aces and Jef the ace of trumps, so Jef opens and not the sender.
  const defender = { hand: EXAMPLES[opening].hand.replace("As", "Ks"), tip: "Ks", allowed: "Ks", contract: { ...troel, declarers: [1, 2] } };
  const caller = { hand: "Ks Js 7s 6s 4s 3s 3h 2h Ah Ac 8c 7c Ad", tip: "Ks", allowed: "Ks", contract: { ...troel, caller: 0 } };
  const impossible = {
    "a card twice": changed(manillen, { table: "Tc Qh" }),
    "a card below the seven in manillen": changed(manillen, { table: "Tc 6h" }),
    "nine cards in manillen": changed(manillen, { hand: "Qs Js 7s Kh Qh Jc Qc Kc Ac" }),
    "other points than the fallen cards count for": changed(manillen, { points: [20, 10] }),
    "a fallen card too few": changed(manillen, { fallen: EXAMPLES[manillen].fallen.replace("As ", "") }),
    "a fallen card too few in wiezen": changed(wiezen, { fallen: EXAMPLES[wiezen].fallen.replace("Ah ", "") }),
    "no fallen cards in the fourth trick": changed(manillen, { fallen: "" }),
    "a player who misses the suit they just played": changed(manillen, { missing: { ...EXAMPLES[manillen].missing, 2: "c" } }),
    "a player who did not follow and has that suit": changed(manillen, { missing: { 3: "s" } }),
    "cards that nobody can have": changed("manillen, you lead", { missing: { 1: "h", 2: "h", 3: "h" } }),
    "a player with eight cards of one suit, while the sender has some of it": changed("manillen, you lead", { missing: { 1: "shd" } }),
    // Jef and Maria need two diamonds each, and there are only the 7 and the 8.
    "two players with too few cards between them": changed(manillen, {
      table: "", hand: "Ad 9d", tip: "Ad", allowed: "Ad 9d", missing: { 1: "shc", 2: "shc" }, points: [56, 0],
      fallen: "As Ks Qs Js Ts 9s Ah Kh Qh Jh Th 9h 8h 7h Ac Kc Qc Jc Tc 9c Kd Qd Jd Td",
    }),
    "a player who misses every suit": changed("manillen, you lead", { missing: { 1: "shcd" } }),
    "a turned card in the hand of somebody else than the dealer": changed(wiezen, { turned: "6c", trump: "c" }),
    "a turned card of another suit than trump": changed(wiezen, { turned: "4d", dealer: 0 }),
    "a turned card that the dealer does not have": changed(abondance, { dealer: 0 }),
    "a turned card that does not lie in the open hand of the dealer": changed("an open miserie of Jef", { turned: "9d" }),
    "a turned card of a suit that the dealer misses": changed(wiezen, { missing: { 1: "h" } }),
    "a turned ace of somebody else than the caller of a troel": changed("a troel", { turned: "Ah" }),
    "an ace of the caller of a troel with the other one": changed("a troel", { contract: { ...EXAMPLES["a troel"].contract, caller: 1 } }),
    "a first trick that does not start after the dealer": changed("manillen, you lead", { dealer: 0 }),
    "a trick that somebody without a trick starts": changed(wiezen, { contract: { ...contract, tricks: [1, 0, 1, 0] } }),
    "an abondance that somebody else opens": changed(abondance, { contract: { ...slam, declarers: [1] } }),
    "a troel that a defender opens": changed(opening, defender),
    "a troel that its caller opens": changed(opening, caller),
    "a troel called by a defender": changed(opening, { contract: { ...troel, caller: 1 } }),
    "a troel called by somebody who does not play it": changed("a troel", { contract: { ...EXAMPLES["a troel"].contract, caller: 3 } }),
    "an open card of a suit that its player misses": changed("an open miserie of Jef", { missing: { 1: "h" } }),
    "another suit while the hand can follow": changed(manillen, { allowed: `${allowed} ${notAllowed}` }),
    "a lead with one of the cards": changed("manillen, you lead", { allowed: "Qc" }),
    "a troel that can open with two cards": changed(opening, { allowed: "As Js" }),
    "a troel that opens with another card than the ace": changed(opening, { tip: "Js", allowed: "Js" }),
    "a troel with four aces and another trump than hearts": changed("a troel", { contract: { ...EXAMPLES["a troel"].contract, target: 9 } }),
    "a card in wiezen that follows and is not allowed": changed(wiezen, { allowed: "2s" }),
    "a tip that is not allowed": changed(manillen, { tip: notAllowed }),
    "too many tricks": changed(wiezen, { contract: { ...contract, tricks: [1, 1, 0, 1] } }),
    "too few tricks": changed(wiezen, { contract: { ...contract, tricks: [0, 0, 0, 0] } }),
    "one who plays together": changed(wiezen, { contract: { ...contract, declarers: [1] } }),
    "nobody who plays": changed(wiezen, { contract: { ...contract, declarers: [] } }),
    "no trump without a miserie": changed(wiezen, { trump: undefined }),
    "trump in a miserie": changed("a miserie of the sender", { trump: "h" }),
    "eight tricks to take alone": changed(wiezen, { contract: { ...contract, type: "alone", declarers: [2] } }),
    "an abondance for eight tricks": changed(abondance, { contract: { ...slam, target: 8 } }),
    "a solo for twelve tricks": changed(abondance, { contract: { ...slam, type: "solo", target: 12 } }),
    "a miserie that is over": changed("a miserie of the sender", { contract: { ...miserie, tricks: [1, 0, 1, 0] } }),
    "no tricks to take without a miserie": changed(wiezen, { contract: { ...contract, target: 0 } }),
    "tricks to take in a miserie": changed("a miserie of the sender", { contract: { ...miserie, target: 8 } }),
    "an open hand that is too long": changed("an open miserie of Jef", { open: { 1: `${EXAMPLES["an open miserie of Jef"].open[1]} 9d` } }),
    "an open hand that is too short": changed("an open miserie of Jef", { open: { 1: "Qs Js Ts 4s 6h 3h Ac Tc Ad 5d" } }),
  };
  assert.deepEqual(Object.entries(impossible).filter(([, hand]) => hand !== null).map(([name]) => name), []);
  assert.ok(changed("a troel", { table: "", allowed: EXAMPLES["a troel"].hand, contract: { ...EXAMPLES["a troel"].contract, tricks: [1, 1, 0, 0] } }), "only the first trick of a troel asks for one card");
});

test("a hand without cards is no hand", () => {
  assert.equal(overwritten(EXAMPLES["manillen, the last card"], 6 + 6, 52, 0), null);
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
  const [manillen, wiezen, alone] = ["manillen, your partner holds the trick", "wiezen, against two", "wiezen, thirteen cards and you lead alone"].map((name) => EXAMPLES[name]);
  // Where the numbers stand: behind the game, trump, the count and the cards on the table come 52 bits for the hand, one
  // for each of its cards, the tip, its reason, and four for the suits that each of the others misses.
  const { table, hand } = manillen;
  const count = (names) => names.split(" ").length;
  const reason = 6 + 6 * count(table) + 52 + count(hand) + 4;
  const { table: before, hand: held } = wiezen;
  const target = 6 + 6 * count(before) + 52 + count(held) + 4 + 5 + 12 + 3 + 4;
  const turned = 6 + 52 + 13 + 4 + 5 + 12 + 3 + 4 + 4 + 16 + 2;
  // Eight cards, so that no fallen cards follow. Only the ace of spades is allowed on the 9.
  const firstTrick = { ...EXAMPLES["manillen, you lead"], table: "9s", dealer: 2, tip: "As", allowed: "As" };
  const same = (sent, at, size, value, what) => assert.deepEqual(overwritten(sent, at, size, value), handIn(`#${codeOf(sent)}`) ?? "no hand", what);
  same(manillen, 1, 3, "shcd".indexOf(manillen.trump), "trump");
  same(manillen, 6, 6, card(table.split(" ")[0]), "a card on the table");
  same(firstTrick, 6, 6, card("9s"), "the card that was led");
  same(manillen, reason, 5, REASONS.indexOf(manillen.reason), "the reason");
  same(wiezen, target, 4, wiezen.contract.target, "the tricks they need");
  same(alone, turned, 6, card(alone.turned), "the turned card");
  for (const trump of [5, 6, 7]) assert.equal(overwritten(manillen, 1, 3, trump), null, `trump ${trump}`);
  for (const other of [52, 63]) for (const sent of [manillen, firstTrick]) assert.equal(overwritten(sent, 6, 6, other), null, `card ${other}`);
  for (const other of [52, 63]) assert.equal(overwritten(alone, turned, 6, other), null, `turned card ${other}`);
  for (let other = REASONS.length; other < 32; other++) assert.equal(overwritten(manillen, reason, 5, other), null, `reason ${other}`);
  for (const tricks of [14, 15]) assert.equal(overwritten(wiezen, target, 4, tricks), null, `${tricks} tricks`);
});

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
  const alone = (declarer) => wordsIn("fr").whoPlays(changed("wiezen, against two", { contract: { type: "alone", declarers: [declarer], target: 5, tricks: [0, 1, 1, 0] } }));
  assert.equal(alone(2), "Maria joue seule pour 5 plis. Déjà faits\u00a0: 1.");
  assert.equal(alone(1), "Jef joue seul pour 5 plis. Déjà faits\u00a0: 1.");
});

test("whoever defends alone reads a sentence for one", () => {
  const { type, target, tricks } = EXAMPLES["a miserie of the sender"].contract;
  const alone = changed("a miserie of the sender", { contract: { type, target, tricks, declarers: [1, 2, 3] } });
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
  assert.equal(said(read("a troel")), "Klaveren troef | Jef had het aas");
  const troel = EXAMPLES["a troel"].contract;
  assert.equal(said(changed("a troel", { trump: "h", contract: { ...troel, target: 9 } })), "Harten troef | Maria had 4 azen");
  assert.deepEqual(["en", "fr"].map((language) => said(read("a troel"), language)), ["Clubs are trumps | Jef had the ace", "Atout trèfle | Jef avait l’as"]);
  const slam = { ...EXAMPLES["wiezen, thirteen cards and you lead alone"].contract, type: "solo_slim", target: 13 };
  const slamWith = (change) => said(changed("wiezen, thirteen cards and you lead alone", { contract: slam, ...change }));
  assert.equal(slamWith({}), "Harten troef | Lowie draaide de\u00a02");
  assert.equal(slamWith({ trump: "s" }), "Schoppen troef | Jij koos", "a slam of an old version of the app");
  assert.equal(said(read("wiezen, against two"), "en"), "Hearts are trumps | Jef turned the\u00a04");
  assert.equal(said(read("wiezen, against two"), "fr"), "Atout cœur | retourne de Jef\u00a0: le\u00a04");
  assert.equal(said(read("manillen without trump, three on the table"), "fr"), "Sans atout | votre choix");
  assert.equal(said(read("manillen, your partner holds the trick"), "fr"), "Atout pique | choix de Maria");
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

test("every contract and every reason has its sentence, with every gap filled in", () => {
  // With the jack of diamonds as the tip, another diamond, higher cards and high cards of other suits stay in this hand.
  const lead = { ...read("manillen, you lead"), tip: card("Jd") };
  for (const language of Object.keys(PAGES)) {
    const { whoPlays, answerTo, openHand } = wordsIn(language);
    for (const reason of REASONS) {
      const [, short, more] = answerTo(lead.tip, { ...lead, reason });
      assert.match(short, /^[^%]+\.$/, `${language} ${reason}`);
      assert.match(more, ["lead_low", "go_over", "spare", "cannot_duck"].includes(reason) ? /^$/ : /^[^%]+\.$/, `${language} ${reason}`);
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
  const lineFor = (reason, hand, tip, trump, contract, { table = "", fallen = "", missing = {}, open = {} } = {}) =>
    wordsIn("nl").answerTo(card(tip), {
      allowed: [card(tip)], reason, cards: cards(hand), tip: card(tip), trump: trump === undefined ? null : "shcd".indexOf(trump),
      table: cards(table).map((each) => ({ card: each })), contract, open: Object.entries(open).map(([seat, names]) => ({ seat: Number(seat), cards: cards(names) })), fallen: cards(fallen), missing: Object.entries(missing).map(([seat, suits]) => ({ seat: Number(seat), suits })),
    })[2];
  const wiezen = { type: "alone", declarers: [0], target: 5, tricks: [0, 0, 0, 0] };
  const keepHigh = "Hou je hoge kaarten voor een andere slag.";
  assert.equal(lineFor("leave_to_partner", "Kc 7c", "7c", "d", wiezen), keepHigh);
  assert.equal(lineFor("leave_to_partner", "Tc 7c", "7c", "d", wiezen), "", "a ten is not high in wiezen");
  assert.equal(lineFor("leave_to_partner", "Jc 7c", "7c", "d", wiezen), keepHigh, "a jack is high in wiezen");
  assert.equal(lineFor("leave_to_partner", "Tc 7c", "7c", "d"), keepHigh, "a ten is the highest in manillen");
  assert.equal(lineFor("leave_to_partner", "Kc 7c", "7c", "d"), keepHigh, "a king is high in manillen");
  assert.equal(lineFor("leave_to_partner", "Qc Jc 7c", "7c", "d"), "", "a queen is not high in manillen");
  assert.equal(lineFor("leave_to_partner", "Jc Qc", "Qc", "d", wiezen), "", "what stays is lower");
  assert.equal(lineFor("give_little", "9c 7h", "7h", "d"), "Je beste kaarten hou je voor later.");
  assert.equal(lineFor("give_little", "9c 7h", "9c", "d"), "");
  assert.equal(lineFor("give_little", "9c", "9c", "d"), "", "the last card");
  assert.equal(lineFor("lead_high", "Kc Qc", "Kc", "d", wiezen), "Wat je dan nog hebt, is meer waard.");
  assert.equal(lineFor("lead_high", "Kc 7c", "Kc", "d", wiezen), "", "a 7 stays a low card");
  assert.equal(lineFor("lead_high", "Kc Qh", "Kc", "d", wiezen), "", "nothing left of that suit");
  assert.equal(lineFor("lead_trump", "Qd Ah", "Qd", "d", wiezen), "Hoe minder troeven ze hebben, hoe veiliger je hoge kaarten.");
  assert.equal(lineFor("lead_trump", "Qd Ad 7h", "Qd", "d", wiezen), "", "nothing high left to protect");
  assert.equal(lineFor("lead_trump", "Qd Qh", "Qd", "d"), "", "nothing high left in manillen");
  assert.equal(lineFor("shed_high", "Kc 7c", "Kc", undefined, wiezen), "Later zit die misschien in de weg.");
  assert.equal(lineFor("shed_high", "Kc", "Kc", undefined, wiezen), "", "there is no later");
  const [nobody, higher] = ["Daar kan niemand nog over.", ""];
  assert.equal(lineFor("go_over", "Ac 7c", "Ac", "c", wiezen), nobody, "the highest trump");
  assert.equal(lineFor("go_over", "Kc Jc", "Kc", "c", wiezen), higher, "somebody may have the ace");
  assert.equal(lineFor("go_over", "Ac Kc", "Kc", "c", wiezen), nobody, "the ace stays in this hand");
  assert.equal(lineFor("go_over", "Kc Jc", "Kc", "c", wiezen, { table: "Ac" }), nobody, "the ace lies on the table");
  assert.equal(lineFor("go_over", "Kc Jc", "Kc", "c", wiezen, { fallen: "Ac" }), nobody, "the ace fell before");
  assert.equal(lineFor("go_over", "Kc Jc", "Kc", "c", wiezen, { missing: { 1: [2], 2: [2], 3: [2] } }), nobody, "nobody has clubs left");
  assert.equal(lineFor("go_over", "Kc Jc", "Kc", "c", wiezen, { missing: { 1: [2], 2: [2] } }), higher, "Lowie may have the ace");
  assert.equal(lineFor("go_over", "Kc Jc", "Kc", "c", wiezen, { missing: { 1: [2], 2: [2] }, table: "Qc" }), nobody, "Lowie has played");
  assert.equal(lineFor("go_over", "Ah 7h", "Ah", "c", wiezen), higher, "somebody may trump it");
  assert.equal(lineFor("go_over", "Ah 7h", "Ah", undefined, wiezen), nobody, "nobody can trump without trump");
  assert.equal(lineFor("go_over", "Ac 7c", "Ac", "c"), higher, "the ten goes over the ace in manillen");
  assert.equal(lineFor("go_over", "Tc Ac", "Tc", "c"), nobody, "the ten is the highest in manillen");
  assert.equal(lineFor("go_over", "Kh 7h", "Kh", undefined, wiezen, { open: { 1: "Ah" } }), higher, "the ace lies open with Jef");
  assert.equal(lineFor("go_over", "Kh 7h", "Kh", undefined, wiezen, { open: { 1: "Ah" }, table: "9h 8h 7s" }), nobody, "Jef has played");
  const [sure, onlyTrump] = ["Die slag is zeker van jou.", "Alleen een troef kan er nog over."];
  assert.equal(lineFor("lead_master", "Ah 7c", "Ah", "c", wiezen), onlyTrump, "somebody may have run out of hearts");
  assert.equal(lineFor("lead_master", "Ac 7c", "Ac", "c", wiezen), sure, "the highest trump");
  assert.equal(lineFor("lead_master", "Th 7c", "Th"), sure, "without trump");
  assert.equal(lineFor("lead_master", "Th 7c", "Th", "c", undefined, { missing: { 1: [2], 2: [2], 3: [2] } }), sure, "nobody has a trump left");
  assert.equal(lineFor("win_trick", "Ac 7c", "Ac", "c", wiezen), "Na jou speelt niemand meer.", "another reason keeps its own line");
});

/** What the page says to somebody who plays one card while the tip is another. */
function answer(language, { tip, reason, chosen, allowed = `${tip} ${chosen}`, hand = "", trump, contract, table = "", fallen = "", missing = {}, open = [], turned, dealer }) {
  const played = table.split(" ").filter(Boolean);
  return wordsIn(language).answerTo(card(chosen), {
    allowed: cards(allowed), cards: cards([...new Set(`${tip} ${chosen} ${hand}`.split(" "))].join(" ")), tip: card(tip), reason, trump: trump ? "shcd".indexOf(trump) : null, contract,
    table: played.map((each, index) => ({ seat: 4 - played.length + index, card: card(each) })), open, fallen: cards(fallen), turned: turned && card(turned), dealer,
    missing: Object.entries(missing).map(([seat, suits]) => ({ seat: Number(seat), suits: [...suits].map((suit) => "shcd".indexOf(suit)) })),
  });
}
const WIEZEN = { type: "together", declarers: [0, 3], target: 8, tricks: [0, 1, 0, 3] };
const MISERIE = { type: "miserie", declarers: [0], target: 0, tricks: [0, 0, 0, 0] };

test("a card that does the same as the tip is just as good, and the page does not set one against the other", () => {
  const kings = { tip: "Ac", reason: "go_over", chosen: "Kc", trump: "d", contract: WIEZEN };
  assert.deepEqual(answer("nl", kings), ["Goed! Die is even goed als de tip.", "Deze of klaverenaas, dat maakt hier niets uit.", "Zo lig je voor."]);
  assert.deepEqual(answer("en", kings).slice(0, 2), ["Good! That is just as good as the tip.", "This one or the ace of clubs: here it makes no difference."]);
  assert.deepEqual(answer("fr", kings).slice(0, 2), ["Bien\u00a0! Elle vaut la carte conseillée.", "Celle-ci ou l’as de trèfle, ici c’est pareil."]);
});

test("cards are alike when nobody can tell them apart", () => {
  const isAlike = (situation) => answer("nl", { reason: "lead_master", trump: "d", ...situation })[0].startsWith("Goed!");
  const nines = { tip: "9h", chosen: "7h", contract: WIEZEN };
  assert.ok(!isAlike(nines), "somebody may have the 8");
  assert.ok(isAlike({ ...nines, hand: "8h" }), "the 8 is in the same hand");
  assert.ok(isAlike({ ...nines, fallen: "8h" }), "the 8 fell");
  assert.ok(isAlike({ ...nines, table: "8c 8h" }), "the 8 lies on the table, under another suit");
  assert.ok(!isAlike({ ...nines, table: "8h" }), "only the 9 goes over the 8");
  assert.ok(isAlike({ tip: "9h", chosen: "7h", hand: "8h" }), "neither counts in manillen");
  assert.ok(!isAlike({ tip: "Ah", chosen: "Kh" }), "the ace counts for more in manillen");
  assert.ok(isAlike({ tip: "9d", chosen: "7d", hand: "8d", contract: WIEZEN }), "two trumps");
  // Two aces with the same cards gone.
  const aces = { tip: "Ac", chosen: "Ah", contract: WIEZEN };
  assert.ok(isAlike(aces));
  assert.ok(isAlike({ ...aces, contract: undefined }), "in manillen");
  assert.ok(isAlike({ ...aces, fallen: "Th 9h Tc 9c" }));
  assert.ok(isAlike({ ...aces, fallen: "Th 9h Kc 2c" }), "only the order counts in wiezen");
  assert.ok(!isAlike({ ...aces, contract: undefined, fallen: "Th 9h Kc 9c" }), "the king counts in manillen");
  assert.ok(!isAlike({ ...aces, fallen: "Th 9h Tc" }), "one more club is left");
  assert.ok(!isAlike({ ...aces, hand: "Kh" }), "the king of hearts is in the hand");
  assert.ok(!isAlike({ ...aces, tip: "Kc", chosen: "Kh", fallen: "Ah" }), "somebody has the ace of clubs");
  assert.ok(isAlike({ ...aces, fallen: "9h Jc" }));
  assert.ok(!isAlike({ ...aces, contract: undefined, fallen: "9h Jc" }), "the jack counts for a point in manillen");
  assert.ok(isAlike({ ...aces, hand: "Kh Kc" }));
  assert.ok(isAlike({ ...aces, chosen: "Kh", hand: "Ah Kc" }), "the ace and the king of hearts are neighbours");
  assert.ok(!isAlike({ ...aces, chosen: "Qh", hand: "Ah Qc" }), "somebody has the king between them");
  assert.ok(!isAlike({ ...aces, missing: { 1: "h" } }), "Jef can trump hearts");
  assert.ok(isAlike({ ...aces, missing: { 1: "hc" } }));
  assert.ok(!isAlike({ ...aces, turned: "2h", dealer: 1 }), "everybody knows that Jef has the 2 of hearts");
  assert.ok(isAlike({ ...aces, turned: "2h", dealer: 1, fallen: "2h 2c" }));
  assert.ok(!isAlike({ ...aces, open: [{ seat: 1, cards: cards("5h 6h 7c") }] }), "Jef shows two hearts and one club");
  assert.ok(isAlike({ ...aces, open: [{ seat: 1, cards: cards("5h 6c") }], fallen: "6h 5c" }), "Jef shows the same of both");
  assert.ok(!isAlike({ ...aces, trump: "h" }), "one of them is a trump");
  assert.ok(!isAlike({ ...aces, trump: "c" }), "the tip is a trump");
  assert.ok(isAlike({ ...aces, trump: undefined }));
  assert.ok(isAlike({ ...aces, table: "8s 9s Ts" }), "both are thrown away");
  assert.deepEqual(answer("nl", { ...aces, reason: "lead_master" }), ["Goed! Die is even goed als de tip.", "Deze of klaverenaas, dat maakt hier niets uit.", "Niemand heeft nog hoger."]);
});

test("whoever plays the tip hears which other cards are just as good", () => {
  const third = (name, language = "nl") => wordsIn(language).answerTo(read(name).tip, read(name))[2];
  assert.equal(third("wiezen, with a partner"), "Harten 6 is even goed.", "a reason without a line of the page");
  assert.equal(third("wiezen, with a partner", "en"), "The 6 of hearts is just as good.");
  assert.equal(third("wiezen, with a partner", "fr"), "Le 6 de cœur convient tout aussi bien.");
  assert.equal(third("wiezen, against two"), "Hou je hoge kaarten voor een andere slag. Schoppen 3 en schoppen 4 zijn even goed.");
  assert.equal(third("a troel"), "Schoppen 4 is even goed.");
  assert.equal(third("manillen, your partner holds the trick"), "Wint je maat de slag, dan tellen die voor jullie samen.");
});

test("the page only speaks against a card with something that anybody can see, and names both cards", () => {
  const third = (situation, language = "nl") => {
    const [title, , line] = answer(language, { trump: "d", ...situation });
    return title.includes("\n") ? "" : line;
  };
  const taking = { tip: "Qh", reason: "go_over", chosen: "7h", table: "9h" };
  assert.equal(third(taking), "Met hartendame ligt jouw kaart het hoogst, met harten 7 die van Lowie.");
  assert.equal(third({ ...taking, table: "8h 9h Jh", reason: "win_trick" }), "Met hartendame is de slag van jou, met harten 7 niet.");
  assert.equal(third({ ...taking, table: "Jh 8h", reason: "win_trick" }), "Hartendame telt 2\u00a0punten, harten 7 0.", "the trick is Maria's already");
  assert.equal(third({ ...taking, table: "9h Kh" }), "Hartendame telt 2\u00a0punten, harten 7 0.", "neither goes over the king");
  assert.equal(third({ ...taking, chosen: "Jh" }), "Hartendame telt 2\u00a0punten, hartenboer 1.", "nobody has a card between these two");
  assert.equal(third({ ...taking, tip: "Kh", chosen: "Jh" }), "Over hartenheer raken ze moeilijker dan over hartenboer.");
  const points = { tip: "Jh", reason: "risk_points", chosen: "Qh", table: "9s Kh 8h" };
  assert.equal(third(points), "", "the other card brings more");
  assert.equal(third({ ...points, tip: "Qh", chosen: "Jh" }), "Hartendame telt 2\u00a0punten, hartenboer 1.");
  assert.equal(third({ ...points, reason: "give_little" }), "Hartenboer telt 1\u00a0punt, hartendame 2.");
  assert.equal(third({ ...points, reason: "give_little", tip: "Qh", chosen: "Jh" }), "", "more points do not make it better there");
  assert.equal(third({ ...points, reason: "give_little", table: "8h Jh 9h", tip: "7h", chosen: "Qh" }), "", "the queen would take the trick");
  assert.equal(third({ tip: "Ah", reason: "lead_master", chosen: "Kh", fallen: "Th" }), "Hartenaas telt 4\u00a0punten, hartenheer 3.", "nobody comes between these two");
  assert.equal(third({ tip: "Ah", reason: "lead_high", chosen: "Kh" }), "", "a lead may lose its points");
  const lead = { contract: WIEZEN, reason: "lead_high" };
  assert.equal(third({ ...lead, tip: "Ah", chosen: "Qh" }), "Over hartenaas raken ze moeilijker dan over hartendame.");
  assert.equal(third({ ...lead, tip: "9h", chosen: "7h" }), "Over harten 9 raken ze moeilijker dan over harten 7.");
  assert.equal(third({ ...lead, tip: "9h", chosen: "7h", allowed: "9h 7h 4s" }), "Over harten 9 raken ze moeilijker dan over harten 7.", "a card of another suit says nothing about this one");
  assert.equal(third({ ...lead, tip: "7h", chosen: "9h" }), "");
  assert.equal(third({ ...lead, tip: "Ah", chosen: "Qs" }), "Hoger dan hartenaas heeft niemand nog, hoger dan schoppendame wel.");
  assert.equal(third({ ...lead, tip: "Qh", chosen: "9s", fallen: "Ah Kh" }), "Hoger dan hartendame heeft niemand nog, hoger dan schoppen 9 wel.");
  assert.equal(third({ ...lead, tip: "Qh", chosen: "9s" }), "", "somebody has the ace of hearts");
  assert.equal(third({ ...lead, tip: "7d", chosen: "9s" }), "", "a trump is not better by itself");
  assert.equal(third({ ...lead, tip: "Kd", chosen: "9d", fallen: "Ad" }), "Over ruitenheer raken ze moeilijker dan over ruiten 9.");
  assert.equal(third({ ...lead, tip: "4c", chosen: "Ah" }), "", "why keep it?");
  const over = { contract: WIEZEN, tip: "Ac", reason: "go_over", chosen: "Tc", table: "4c 6c" };
  assert.equal(third({ ...over, allowed: "Ac Tc 7c" }), "Over klaverenaas raken ze moeilijker dan over klaveren 10.");
  assert.equal(third({ ...over, allowed: "Ac Tc 5c" }), "", "the 5 leaves the trick to Lowie, so the 10 is not called worse than the 5");
  const follow = { ...lead, tip: "Qh", chosen: "9h", reason: "go_over" };
  assert.equal(third({ ...follow, table: "7h" }), "Over hartendame raken ze moeilijker dan over harten 9.");
  assert.equal(third({ ...follow, table: "7h 8h 2h" }), "", "nobody plays after this");
  assert.equal(third({ ...follow, table: "Kh" }), "", "neither goes over the king");
  assert.equal(third({ ...follow, tip: "Ah", chosen: "Qh", fallen: "Jd", turned: "Kh", dealer: 3, table: "9h" }), "", "Lowie has the king and has played");
});

test("a trump or the highest card of a suit is not spent for nothing", () => {
  const third = (situation, language = "nl") => {
    const [title, , line] = answer(language, { trump: "h", contract: WIEZEN, reason: "spare", ...situation });
    return title.includes("\n") ? "" : line;
  };
  const trump = { tip: "2s", chosen: "4h", table: "Kc 9h" };
  assert.equal(third(trump), "Harten 4 is een troef. Die spaar je met schoppen 2.");
  assert.equal(third(trump, "en"), "The 4 of hearts is a trump. With the 2 of spades you save it.");
  assert.equal(third(trump, "fr"), "Le 4 de cœur est un atout. Avec le 2 de pique, vous le gardez.");
  assert.equal(third({ ...trump, table: "Kc" }), "", "the trump takes the trick");
  assert.equal(third({ ...trump, table: "Kc", reason: "leave_to_partner" }), "Harten 4 is een troef. Die spaar je met schoppen 2.", "but it takes it from a partner");
  assert.equal(third({ ...trump, table: "" }), "", "a lead with a trump is not for nothing");
  assert.equal(third({ ...trump, tip: "2h" }), "", "the tip is a trump too");
  const master = { tip: "2s", chosen: "Ks", table: "As", reason: "leave_to_partner" };
  assert.equal(third(master), "Schoppenheer is na deze slag de hoogste schoppen. Die hou je met schoppen 2.");
  assert.equal(third(master, "en"), "After this trick the king of spades is the highest card in spades. With the 2 of spades you keep it.");
  assert.equal(third(master, "fr"), "Après ce pli, le roi de pique sera la plus haute carte à pique. Avec le 2 de pique, vous la gardez.");
  assert.equal(third({ ...master, chosen: "Qs" }), "", "somebody has the king");
  assert.equal(third({ ...master, chosen: "Qs", hand: "Ks" }), "", "the king is in the same hand");
  assert.equal(third({ ...master, chosen: "Qs", fallen: "Ks" }), "Schoppendame is na deze slag de hoogste schoppen. Die hou je met schoppen 2.");
  assert.equal(third({ ...master, hand: "Qs" }), "", "the queen is then the highest");
  assert.equal(third({ ...master, hand: "Js" }), "Schoppenheer is na deze slag de hoogste schoppen. Die hou je met schoppen 2.", "somebody has the queen");
  assert.equal(third({ tip: "7s", chosen: "As", table: "Ts", contract: undefined }), "Schoppenaas is na deze slag de hoogste schoppen. Die hou je met schoppen 7.", "in manillen the ten goes over the ace");
});

test("in a miserie the last line is about staying under the others", () => {
  const third = (situation) => {
    const [title, , line] = answer("nl", { contract: MISERIE, ...situation });
    return title.includes("\n") ? "" : line;
  };
  const defended = { ...MISERIE, declarers: [3] };
  assert.equal(third({ tip: "9h", reason: "duck", chosen: "5h", table: "Kh" }), "Met harten 9 hou je harten 5 nog, en die is later veiliger.");
  assert.equal(third({ tip: "9h", reason: "duck", chosen: "5h", table: "Kh", contract: defended }), "", "only for whoever plays the miserie");
  assert.equal(third({ tip: "9h", reason: "duck", chosen: "Kh", table: "Qh" }), "Met hartenheer ligt jouw kaart het hoogst, met harten 9 die van Lowie.");
  assert.equal(third({ tip: "9h", reason: "let_them_take", chosen: "Kh", table: "Qh", contract: defended }), "Met hartenheer ligt jouw kaart het hoogst, met harten 9 die van Lowie.", "Lowie plays the miserie");
  assert.equal(third({ tip: "9h", reason: "let_them_take", chosen: "Kh", table: "Qh", contract: { ...MISERIE, declarers: [1] } }), "", "Lowie defends too");
  assert.equal(third({ tip: "Kh", reason: "let_them_take", chosen: "9h", table: "Qh" }), "", "the tip takes the trick, which is not what makes it better");
  assert.equal(third({ tip: "5h", reason: "lead_safe", chosen: "9h" }), "Met harten 5 haal je de slag minder gauw dan met harten 9.");
  assert.equal(third({ tip: "5h", reason: "lead_safe", chosen: "9c" }), "Met harten 5 haal je de slag minder gauw dan met klaveren 9.");
  assert.equal(third({ tip: "5h", reason: "lead_safe", chosen: "9c", fallen: "6h 7h 8h 9h Th Jh Qh Kh" }), "", "fewer cards go over the 5 of hearts");
  assert.equal(third({ tip: "Ah", reason: "shed_high", chosen: "8c", table: "9s" }), "Hartenaas is hoger dan klaveren 8, dus die ben je liever kwijt.");
  assert.equal(third({ tip: "5h", reason: "duck", chosen: "9h", table: "2h 3h" }), "Met harten 5 haal je de slag minder gauw dan met harten 9.");
  assert.equal(third({ tip: "5h", reason: "duck", chosen: "9h", table: "2h 3h 4h" }), "", "both take the trick");
  const open = (names, seat = 1) => ({ tip: "5h", reason: "lead_safe", chosen: "9h", open: [{ seat, cards: cards(names) }], missing: { 2: "h", 3: "h" } });
  assert.equal(third(open("Kh 2c")), "", "Jef has to go over both");
  assert.equal(third({ ...open("Kh 2c"), missing: { 3: "h" } }), "", "Jef has to go over both, whatever Maria has");
  assert.match(third(open("Kh 7h")), /minder gauw/, "Jef may go between them");
  assert.match(third({ ...open("Kc 2c"), missing: {} }), /minder gauw/, "Jef has no hearts");
  assert.match(third({ ...open("Kh 2c", 3), missing: {}, table: "2h" }), /minder gauw/, "Lowie has played");
  const shed = { tip: "Jd", reason: "shed_high", chosen: "Tc", table: "2h" };
  assert.equal(third(shed), "Ruitenboer is hoger dan klaveren 10, dus die ben je liever kwijt.");
  assert.equal(third({ ...shed, allowed: "Jd Jc Tc", hand: "Jc" }), "", "the jack of clubs is just as good as the 10, and no lower than the tip");
  assert.equal(third({ tip: "3h", reason: "duck", chosen: "5h", table: "6h 7h" }), "", "neither can take the trick");
  assert.equal(third({ tip: "9c", reason: "lead_safe", chosen: "5h" }), "", "a lead is not to be rid of a card");
  assert.equal(third({ tip: "8c", reason: "spare", chosen: "Ah", table: "9s" }), "", "the lower one is not the one to be rid of");
});

test("when the cards do not show it, the page gives the tip with its reason and no verdict", () => {
  const low = { tip: "4c", reason: "lead_low", chosen: "7h", trump: "d", contract: WIEZEN };
  assert.deepEqual(answer("nl", low), ["Dat kan ook.\nKrosKaart zou klaveren 4 spelen.", "Zo bewaar je je betere kaarten.", ""]);
  assert.deepEqual(answer("en", low), ["That works too.\nKrosKaart would play the 4 of clubs.", "This saves your better cards.", ""]);
  assert.deepEqual(answer("fr", low), ["C’est possible aussi.\nKrosKaart jouerait le 4 de trèfle.", "Vous gardez vos meilleures cartes.", ""]);
  const trump = { tip: "7d", reason: "lead_trump", chosen: "Kh", trump: "d", contract: WIEZEN };
  assert.deepEqual(answer("nl", trump).slice(1), ["Wie nog troef heeft, moet er een geven.", "Hoe minder troeven ze hebben, hoe veiliger je hoge kaarten."], "what the page adds to the reason comes along");
  assert.deepEqual(answer("nl", { tip: "Kh", reason: "go_over", chosen: "9h", trump: "d", contract: WIEZEN, table: "7h" }), ["Tip van KrosKaart: hartenheer.", "Zo lig je voor.", "Over hartenheer raken ze moeilijker dan over harten 9."]);
});

test("every answer to every card of the examples is a whole sentence", () => {
  let answers = 0;
  for (const language of Object.keys(PAGES)) {
    const { answerTo } = wordsIn(language);
    for (const [name] of examples) {
      const hand = read(name);
      for (const each of hand.allowed) {
        const [title, ...lines] = answerTo(each, hand);
        for (const sentence of [title, lines[0]]) assert.match(sentence, /^\p{Lu}[^%]+\.$/u, `${language} ${name}`);
        assert.doesNotMatch([title, ...lines].join(" "), /undefined|NaN/);
        answers++;
      }
    }
  }
  assert.ok(answers > 100, `${answers} answers`);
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
