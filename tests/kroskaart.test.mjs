// The pages of KrosKaart, as built in dist/, and the code of the hand that a link carries behind its #.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { checkOf, handIn } from "../src/kroskaart/code.ts";
import { CONTRACTS, REASONS } from "../src/kroskaart/hand.ts";
import { inHandOrder, isOurs } from "../src/kroskaart/trick.ts";
import { wordsIn } from "../src/kroskaart/words.ts";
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

test("a reason that is not true of the cards gives no hand, so the page never says it", () => {
  const which = (name, change = {}) => REASONS.filter((reason) => changed(name, { ...change, reason }));
  const partner = "manillen, your partner holds the trick";
  assert.deepEqual(which(partner), ["leave_to_partner", "risk_points", "spare"], "Maria has the trick, and Jef may trump it");
  assert.deepEqual(which(partner, { trump: "d", missing: { 1: "d", 2: "h", 3: "sc" } }), ["feed_partner", "leave_to_partner", "risk_points", "spare"], "nobody can go over the ten");
  assert.deepEqual(which(partner, { trump: "d", missing: { 1: "d", 2: "h", 3: "sc" }, table: "Ac 8h" }), ["leave_to_partner", "risk_points", "spare"], "Jef may have the ten");
  assert.deepEqual(which(partner, { table: "9c 8h" }), ["go_over", "spare"], "the king takes the trick from Maria");
  // Now Lowie leads the ten of clubs, and Maria still has to play.
  const against = { table: "Tc", missing: { 2: "h", 3: "s" } };
  assert.deepEqual(which(partner, against), ["give_little", "spare", "partner_to_come"]);
  assert.deepEqual(which(partner, { ...against, tip: "Jc" }), ["give_little", "cheapest", "spare", "partner_to_come"], "no allowed card is worth less");
  assert.deepEqual(which(partner, { ...against, table: "8c Tc" }), ["give_little", "spare"], "Maria has played");
  assert.deepEqual(which("manillen, you have to trump"), ["go_over", "spare"]);
  assert.deepEqual(which("manillen without trump, three on the table"), ["win_trick", "go_over", "spare"]);
  assert.deepEqual(which("manillen, the last card"), ["no_choice"]);
  const lead = "manillen, you lead";
  assert.deepEqual(which(lead), ["lead_trump", "lead_low", "spare", "lead_strong"], "two trumps are higher than the queen");
  assert.deepEqual(which(lead, { tip: "Ac" }), ["lead_trump", "lead_low", "lead_high", "spare", "lead_strong"], "only the ten is higher");
  assert.deepEqual(which(lead, { tip: "Td" }), ["lead_master", "lead_low", "spare", "lead_strong"]);
  assert.deepEqual(which("wiezen, against two"), ["leave_to_partner", "spare", "save_high"], "Jef has the trick");
  assert.deepEqual(which("wiezen, with a partner"), ["go_over", "spare"]);
  const highest = { hand: "Kh Qh 9h 7s 4s 2s Kd 9d 6d", allowed: "Kh Qh 9h 7s 4s 2s Kd 9d 6d", tip: "Kh", table: "", fallen: "As 9s 8s 6s 2h Jh 8h 7h 5h 4h 6h 3h Qc 8c 6c 3c", turned: "3h" };
  const holder = (seat) => which("wiezen, with a partner", { ...highest, missing: Object.fromEntries([1, 2, 3].filter((each) => each !== seat).map((each) => [each, "h"])) }).includes("lead_high");
  assert.deepEqual([1, 2, 3].map(holder), [false, true, true], "nobody draws the ace out of the hand of Jef, a partner");
  const miserie = "a miserie of the sender";
  const { contract } = EXAMPLES[miserie];
  assert.deepEqual(which(miserie), ["duck", "shed_high", "spare"]);
  assert.deepEqual(which(miserie, { hand: "9s 3s 8c 4c 3c 2c Qd 8d 6d 5d 4d", allowed: "9s 3s", tip: "9s" }), ["go_over", "shed_high", "spare"], "the nine takes the trick, and the three does not");
  assert.deepEqual(which(miserie, { hand: "9s 8s Jc 4c 3c 2c Qd 8d 6d 5d 4d", allowed: "9s 8s", tip: "9s" }), ["go_over", "cannot_duck", "shed_high", "spare"]);
  const withJef = (tricks) => which(miserie, { contract: { ...contract, declarers: [0, 1], tricks } });
  assert.deepEqual(withJef([0, 1, 1, 0]), ["duck", "shed_high", "spare"], "Jef has a trick, so his miserie is lost");
  assert.deepEqual(withJef([1, 0, 1, 0]), ["let_them_take", "shed_high", "spare"], "the sender has one, and Jef does not");
  assert.deepEqual(which("an open miserie of Jef"), ["leave_to_partner", "let_them_take", "shed_high", "spare"]);
  const three = "an open miserie of three";
  assert.deepEqual(which(three), ["let_them_take", "shed_high", "spare", "lead_safe"]);
  assert.deepEqual(which(three, { contract: { ...EXAMPLES[three].contract, declarers: [1, 3] } }), ["let_them_take", "shed_high", "spare"], "the sender does not play it");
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
  const firstTrick = { ...EXAMPLES["manillen, you lead"], table: "9s", dealer: 2, tip: "As", allowed: "As", reason: "no_choice" };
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
