// The code of the hand that a link carries behind its #: what it holds, and which codes give no hand.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkOf, handIn } from "../src/kroskaart/code.ts";
import { REASONS } from "../src/kroskaart/hand.ts";
import { card, cards, codeOf } from "./kroskaart-code.mjs";
import { EXAMPLES, changed, read } from "./kroskaart-examples.mjs";

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const examples = Object.entries(EXAMPLES);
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
  assert.ok(changed("a troel", { reason: "spare", table: "", allowed: EXAMPLES["a troel"].hand, contract: { ...EXAMPLES["a troel"].contract, tricks: [1, 1, 0, 0] } }), "only the first trick of a troel asks for one card");
});

test("a reason that is not true of the cards gives no hand, so the page never says it", () => {
  const which = (name, change = {}) => REASONS.filter((reason) => changed(name, { ...change, reason }));
  const partner = "manillen, your partner holds the trick";
  assert.deepEqual(which(partner), ["leave_to_partner", "risk_points", "spare"], "Maria has the trick, and Jef may trump it");
  const withNine = { hand: "Qh Kc Qc 9c 9d", allowed: "Kc Qc 9c", tip: "9c" };
  assert.deepEqual(which(partner, withNine), ["leave_to_partner", "spare"], "the nine has no points to risk");
  const safe = { trump: "d", missing: { 1: "d", 2: "h", 3: "sc" } };
  assert.deepEqual(which(partner, safe), ["feed_partner", "leave_to_partner", "spare"], "nobody can go over the ten");
  assert.deepEqual(which(partner, { ...safe, ...withNine }), ["leave_to_partner", "spare"], "and none to give");
  assert.deepEqual(which(partner, { ...safe, table: "Ac 8h" }), ["leave_to_partner", "risk_points", "spare"], "Jef may have the ten");
  assert.deepEqual(which(partner, { table: "9c 8h" }), ["risk_points", "spare"], "the king takes the trick from Maria, and what goes over the one goes over the other");
  const between = { table: "9c 8h", hand: "Qh Kc Jc 7c 9d", allowed: "Kc Jc 7c" };
  assert.deepEqual(which(partner, between), ["risk_points", "spare", "harder_to_beat"], "Jef may have the queen");
  assert.deepEqual(which(partner, { ...between, tip: "7c" }), ["leave_to_partner", "spare"], "the seven stays under the nine");
  assert.deepEqual(which(partner, { ...between, hand: "Qh Kc Jc Ac 9d", allowed: "Kc Jc Ac", tip: "Jc" }), ["risk_points", "spare", "lowest_over_partner"], "nothing lower of clubs stays");
  assert.deepEqual(which(partner, { ...between, trump: undefined, missing: { 1: "c", 2: "h", 3: "c" } }), ["feed_partner", "spare", "take_lead"], "Jef has no club, and there is no trump");
  const ten = { ...between, table: "Kc 8h", hand: "Qh Tc Jc 7c 9d", allowed: "Tc Jc 7c", tip: "Tc", trump: undefined };
  assert.deepEqual(which(partner, { ...ten, missing: { 2: "h", 3: "c" } }), ["spare", "harder_to_beat", "take_lead"], "Jef may have the ace, and no card goes over the ten: nothing is at risk");
  // Now Lowie leads the ten of clubs, and Maria still has to play.
  const against = { table: "Tc", missing: { 2: "h", 3: "s" } };
  assert.deepEqual(which(partner, against), ["spare", "partner_to_come"], "a king is not little");
  assert.deepEqual(which(partner, { ...against, tip: "Jc" }), ["give_little", "cheapest", "spare", "partner_to_come"], "no allowed card is worth less");
  assert.deepEqual(which(partner, { ...against, ...withNine }), ["give_little", "cheapest", "spare"], "the nine has no points to risk");
  assert.deepEqual(which(partner, { ...against, ...withNine, table: "7c" }), ["go_over", "spare"], "the nine takes the trick from Lowie");
  assert.deepEqual(which(partner, { ...against, trump: "d", missing: { 2: "hd", 3: "s" } }), ["spare"], "Maria has no trump to go over the ten");
  assert.deepEqual(which(partner, { ...against, table: "8c Tc", tip: "Jc" }), ["give_little", "cheapest", "spare"], "Maria has played");
  assert.deepEqual(which("manillen, you have to trump"), ["go_over", "spare"]);
  assert.deepEqual(which("manillen without trump, three on the table"), ["win_trick", "go_over", "spare"]);
  assert.deepEqual(which("manillen without trump, three on the table", { table: "Js Ks 8h" }), ["feed_partner", "spare", "take_lead"], "Maria has the trick, and nobody plays after this");
  assert.deepEqual(which("a troel"), ["spare", "cannot_win"], "Maria has the trick with the ace of spades");
  assert.deepEqual(which("a troel", { tip: "4s" }), ["spare"], "the three is lower");
  assert.deepEqual(which("a troel", { table: "Jd 5s", hand: "8s 7s 4s 3s Th 6h 4h 2h Kc 9c 7h", allowed: "8s 7s 4s 3s Th 6h 4h 2h Kc 9c 7h", missing: { 3: "d" }, fallen: "Ac Jc 6c 3c As 6d 5d 3d" }), ["spare", "save_high"], "a club would win it");
  assert.deepEqual(which("manillen, the last card"), ["no_choice"]);
  assert.deepEqual(which("wiezen, against two"), ["leave_to_partner", "spare", "save_high"], "Jef has the trick");
  assert.deepEqual(which("wiezen, against two", { tip: "Js" }), ["leave_to_partner", "spare"], "the jack is a high card itself");
  assert.deepEqual(which("wiezen, against two", { hand: "Ts 9s 4s 3s 2s 6c 4c 3c 7d 4d 5c", allowed: "Ts 9s 4s 3s 2s" }), ["leave_to_partner", "spare"], "there is no high card to save");
  assert.deepEqual(which("wiezen, against two", { contract: { type: "alone", declarers: [1], target: 5, tricks: [0, 1, 1, 0] } }), ["spare", "save_high", "cannot_win"], "Jef is on the other side, and cards have no points");
  assert.deepEqual(which("wiezen, against two", { table: "6s 5s 7s", tip: "9s" }), ["win_trick", "go_over", "spare"], "the nine takes the trick, whatever stays in the hand");
  assert.deepEqual(which("wiezen, with a partner"), ["go_over", "spare"]);
  // Maria leads, and only Jef still has to play.
  const alone = (declarer) => ({ table: "8d 3d", tip: "Kd", allowed: "Kd 9d 6d 2d", contract: { type: "alone", declarers: [declarer], target: 5, tricks: [1, 1, 1, 1] } });
  assert.deepEqual(which("wiezen, with a partner", alone(1)), ["spare", "harder_to_beat"], "Jef may have the queen");
  assert.deepEqual(which("wiezen, with a partner", alone(3)), ["spare"], "Jef is a partner now, and may have the ace");
});

test("a reason for a lead is about the card that is led", () => {
  const which = (name, change = {}) => REASONS.filter((reason) => changed(name, { ...change, reason }));
  const lead = "manillen, you lead";
  assert.deepEqual(which(lead), ["lead_trump", "lead_low", "spare"], "two trumps are higher than the queen");
  assert.deepEqual(which(lead, { tip: "Ac" }), ["lead_trump", "lead_low", "spare"], "the ten of diamonds is higher");
  assert.deepEqual(which(lead, { tip: "Td" }), ["lead_master", "spare"], "no card in the hand is better");
  assert.deepEqual(which(lead, { tip: "As" }), ["lead_low", "spare"], "no other spade stays to be the highest after the ten");
  const lone = { hand: "As 8h 7h Qc Qd Jd 9d 8d", allowed: "As 8h 7h Qc Qd Jd 9d 8d", tip: "As" };
  assert.deepEqual(which(lead, lone), ["spare", "lead_strong"], "only the ten is higher, and it is the best of the hand");
  assert.deepEqual(which(lead, { ...lone, trump: "s" }), ["lead_trump", "spare", "lead_strong"]);
  assert.deepEqual(which(lead, { ...lone, trump: undefined }), ["spare", "lead_strong", "lead_lone"], "with a trump in the hand it could be trumped later");
  assert.deepEqual(which(lead, { ...lone, trump: undefined, hand: "As 7s 7h Qc Qd Jd 9d 8d", allowed: "As 7s 7h Qc Qd Jd 9d 8d" }), ["spare", "lead_strong"], "another spade stays");
  const poor = { hand: "9s 8s 7s 9h 8h 7h Jd 9d", allowed: "9s 8s 7s 9h 8h 7h Jd 9d" };
  assert.deepEqual(which(lead, { ...poor, tip: "Jd" }), ["spare", "nothing_better"], "it is the best of the hand, and four diamonds are higher");
  assert.deepEqual(which(lead, { ...poor, tip: "9s" }), ["lead_low", "spare"], "the jack is better");
  const beside = { hand: "Ah 9h 9s 8c 8d 7d", allowed: "Ah 9h 9s 8c 8d 7d", fallen: "As Ks Qs Js Ts 8h 7h 7c", points: [15, 0], tip: "Ah" };
  assert.deepEqual(which(lead, beside), ["spare", "lead_strong"], "the ace is the highest, although nobody can beat the nine of spades any more");
  const king = { ...beside, hand: "Kh 8h 9s 8c 8d 7d", allowed: "Kh 8h 9s 8c 8d 7d", fallen: "As Ks Qs Js Ts 9h 7h 7c", tip: "Kh" };
  assert.deepEqual(which(lead, king), ["spare", "nothing_better"], "and so is the king, with two cards over it");
  const highest = { hand: "Kh Qh 9h 7s 4s 2s Kd 9d 6d", allowed: "Kh Qh 9h 7s 4s 2s Kd 9d 6d", tip: "Kh", table: "", fallen: "As 9s 8s 6s 2h Jh 8h 7h 5h 4h 6h 3h Qc 8c 6c 3c", turned: "3h" };
  const holder = (seat) => which("wiezen, with a partner", { ...highest, missing: Object.fromEntries([1, 2, 3].filter((each) => each !== seat).map((each) => [each, "h"])) }).includes("lead_high");
  assert.deepEqual([1, 2, 3].map(holder), [false, true, true], "nobody draws the ace out of the hand of Jef, a partner");
});

test("a reason in a miserie is about who plays it, and who can still take the trick", () => {
  // Against a miserie the app may also have no reason to give. That is tested below.
  const which = (name, change = {}) => REASONS.filter((reason) => reason !== "unexplained" && changed(name, { ...change, reason }));
  const miserie = "a miserie of the sender";
  const { contract } = EXAMPLES[miserie];
  assert.deepEqual(which(miserie), ["duck", "spare"]);
  assert.deepEqual(which(miserie, { hand: "9s 3s 8c 4c 3c 2c Qd 8d 6d 5d 4d", allowed: "9s 3s", tip: "9s" }), ["spare"], "the nine takes the trick, and the three does not");
  assert.deepEqual(which(miserie, { hand: "9s 8s Jc 4c 3c 2c Qd 8d 6d 5d 4d", allowed: "9s 8s", tip: "9s" }), ["cannot_duck", "spare"]);
  assert.deepEqual(which(miserie, { hand: "Js 8s Jc 4c 3c 2c Qd 8d 6d 5d 4d", allowed: "Js 8s", tip: "Js" }), ["cannot_duck", "shed_high", "spare"]);
  const withJef = (tricks) => which(miserie, { contract: { ...contract, declarers: [0, 1], tricks } });
  assert.deepEqual(withJef([0, 1, 1, 0]), ["duck", "spare"], "Jef has a trick, so his miserie is lost");
  assert.deepEqual(withJef([1, 0, 1, 0]), ["spare"], "Jef has none, but would have to go over a seven");
  const low = (table, declarers, tricks) => which(miserie, { table, contract: { ...contract, declarers, tricks } });
  assert.deepEqual(low("5s 6s", [1], [1, 0, 1, 0]), ["spare", "miserie_to_come"], "Jef may have to go over the six");
  assert.deepEqual(low("5s 6s", [1, 3], [1, 0, 1, 0]), ["let_them_take", "spare"], "Lowie has the trick, who can still make it too");
  assert.deepEqual(low("6s 5s", [1, 3], [0, 1, 1, 0]), ["spare"], "Jef already took a trick, and Lowie has played");
  const open = "an open miserie of Jef";
  assert.deepEqual(which(open), ["spare", "miserie_has_to"], "nobody says may of cards that lie open");
  assert.deepEqual(which(open, { tip: "Qc" }), ["shed_high", "spare"], "the queen takes the trick");
  assert.deepEqual(which(open, { table: "3c 6s", missing: { 3: "c" } }), ["spare"], "the five takes the trick from the three");
  assert.deepEqual(which(open, { table: "3c 8c" }), ["spare", "miserie_has_to"], "an eight is no longer low");
  assert.deepEqual(which(open, { open: { 1: EXAMPLES[open].open[1].replace("Ac Tc", "4c Th") }, tip: "2c" }), ["spare"], "Jef can go over the two, and not over the six");
  assert.deepEqual(which(open, { open: { 1: EXAMPLES[open].open[1].replace("Tc", "4c") } }), ["spare"], "Jef can stay under the six with the four");
  const closed = { contract: { ...EXAMPLES[open].contract, type: "miserie" }, open: undefined, turned: "4c" };
  assert.deepEqual([1, 2].map((dealer) => which(open, { ...closed, dealer }).includes("miserie_to_come")), [false, true], "everybody saw that the dealer got the four");
  assert.deepEqual(which(open, { ...closed, dealer: 2, missing: { 1: "c" } }), ["spare"], "Jef has no clubs");
  assert.deepEqual(which(open, { ...closed, dealer: 2, tip: "Qc" }), ["shed_high", "spare"], "the queen takes the trick, so nobody has to go over the six");
  const two = { contract: { ...closed.contract, declarers: [1, 3], tricks: [1, 0, 1, 0] }, open: undefined, table: "", tip: "2c", allowed: EXAMPLES[open].hand };
  assert.deepEqual([{}, { 2: "c" }].map((missing) => which(open, { ...two, missing }).includes("miserie_to_come")), [true, false], "without clubs with Maria, Jef or Lowie goes over the two, and nobody can tell who");
  const all = { ...two, dealer: 2, tip: "5c", contract: { ...closed.contract, declarers: [1, 2, 3], tricks: [2, 0, 0, 0] } };
  assert.deepEqual(["Ah", "4c"].map((turned) => which(open, { ...all, turned }).includes("miserie_to_come")), [true, false], "Maria can stay under the five with the four, and nobody can tell that only Jef and Lowie are meant");
  assert.ok(which(open, { ...all, contract: { ...all.contract, tricks: [1, 0, 0, 1] } }).includes("miserie_to_come"), "when Lowie took a trick, only Jef is left");
  assert.deepEqual(which(open, { hand: "Ks Kh Qh 5h 4h Jd 2d Td 9d 8d 6d", allowed: "Ks Kh Qh 5h 4h Jd 2d Td 9d 8d 6d", tip: "2d" }), ["spare"], "a diamond never takes a trick of clubs");
  const first = { hand: "4s 3s Th 8c 4c 3c 2c Kh Qd 8d 6d 5d 4d", contract: { ...contract, declarers: [1], tricks: [0, 0, 0, 0] }, dealer: 0, turned: "Kh", fallen: undefined };
  assert.deepEqual(which(miserie, { ...first, table: "8s 7s 5s" }), ["let_them_take", "spare"], "Jef has the trick");
  assert.deepEqual(which(miserie, { ...first, table: "8s 7s 5s", hand: "Ts 3s Th 8c 4c 3c 2c Kh Qd 8d 6d 5d 4d", allowed: "Ts 3s", tip: "Ts" }), ["spare"], "the ten takes the trick from Jef");
  assert.deepEqual(which(miserie, { ...first, table: "8s 7s 5s", hand: "Ac Th 8c 4c 3c 2c Kh Qd 8d 6d 5d 4d 2d", allowed: "Ac Th 8c 4c 3c 2c Kh Qd 8d 6d 5d 4d 2d", tip: "2d" }), ["spare"], "a diamond never takes the trick");
  assert.deepEqual(which(miserie, { ...first, table: "5s 6s 2s" }), ["spare"], "Jef has played, and Maria has the trick");
  const three = "an open miserie of three";
  assert.deepEqual(which(three), ["spare", "lead_safe", "miserie_has_to"]);
  assert.deepEqual(which(three, { tip: "Qh" }), ["shed_high", "spare"], "the queen is not a low card");
  const defended = { contract: { ...EXAMPLES[three].contract, declarers: [1, 3] } };
  assert.deepEqual(which(three, defended), ["spare", "miserie_has_to"], "the sender does not play it");
  const hidden = { contract: { ...defended.contract, type: "miserie" }, open: undefined };
  assert.deepEqual(["6h", "9s"].map((tip) => which(three, { ...hidden, tip }).includes("miserie_to_come")), [true, false], "a six is still low, and a nine is not");
});

test("only against a miserie a tip can stand without a reason", () => {
  const isTaken = (name, change = {}) => changed(name, { ...change, reason: "unexplained" });
  assert.deepEqual(["an open miserie of Jef", "a miserie of the sender", "wiezen, with a partner", "manillen, you lead"].map((name) => Boolean(isTaken(name))), [true, false, false, false]);
});

test("in an open miserie everybody sees who has to go over a trick", () => {
  const which = (change) => REASONS.filter((reason) => reason !== "unexplained" && changed("an open miserie of Jef", { ...change, reason }));
  const lead = {
    table: "", hand: "6s 3c 5h 6h Tc Qc", allowed: "6s 3c 5h 6h Tc Qc", tip: "6s", contract: { type: "open_miserie", declarers: [1, 3], target: 0, tricks: [3, 2, 2, 0] },
    open: { 1: "Kd 7h Ts Js Jd 9h", 3: "7d Qd 7s Ks Jc 3h" }, dealer: 3, turned: "2h", missing: { 1: "c", 2: "h" }, fallen: "4c 7c 9c 6c 4d 3d 9d 8d 8c 8s 5c 2c 4h Jh Ah Th 3s 2s 4s As 6d 5d 2d Qh 8h Ac 2h Kh",
  };
  assert.deepEqual(which(lead), ["spare"], "Jef has to go over the six, so Lowie does not");
  const last = {
    table: "4h 5h", hand: "8s 2h 5c 3h Ts 9h 9c Ks", allowed: "2h 3h 9h", tip: "2h", contract: { type: "open_miserie", declarers: [0, 1, 2, 3], target: 0, tricks: [1, 0, 4, 0] },
    open: { 1: "Tc As 5s 8h 4s 2c 3c 7h", 2: "Qc Kc 6s Qd 4c 2s 7s", 3: "8d Qh 8c Kd Jd 5d Jh" }, dealer: 3, turned: "Jh", fallen: "3d 4d Td 2d 7d 6d Ad 9d Th Kh Ah 6h Ac 6c Jc 7c Qs 9s Js 3s",
  };
  assert.deepEqual(which(last), ["spare", "miserie_has_to"], "Lowie has the trick, and Jef has to take it over");
  const withoutHearts = { open: { ...last.open, 1: "Tc As 5s 9s 4s 2c 3c 3s" }, fallen: last.fallen.replace("9s", "8h").replace("3s", "7h") };
  assert.deepEqual(which({ ...last, ...withoutHearts }), ["let_them_take", "spare"], "Jef has no hearts, so the trick stays with Lowie");
  const withFive = { table: "4h 6h", open: { ...last.open, 1: "Tc As 5s 8h 4s 2c 3c 5h" }, fallen: last.fallen.replace("6h", "7h") };
  assert.deepEqual(which({ ...last, ...withFive }), ["let_them_take", "spare"], "Jef can stay under the six");
});

test("nobody is said to go over a trick perhaps when a card that everybody saw settles it", () => {
  const which = (change) => REASONS.filter((reason) => reason !== "unexplained" && changed("an open miserie of Jef", { ...change, reason }));
  const lead = {
    table: "", hand: "3c 2s 5c 5d 8d Kh 8s Qh Tc 9c 7h 2d", allowed: "3c 2s 5c 5d 8d Kh 8s Qh Tc 9c 7h 2d", tip: "2s", contract: { type: "miserie", declarers: [1], target: 0, tricks: [1, 0, 0, 0] },
    open: undefined, dealer: 1, turned: "3s", fallen: "4d 6d 7d 3d",
  };
  assert.deepEqual(which(lead), ["spare"], "Jef got the three, so he goes over the two for sure");
  assert.deepEqual(which({ ...lead, dealer: 2 }), ["spare", "miserie_to_come"], "Maria got it, and Jef may have no spades");
  const between = {
    table: "", hand: "5h 2s 3s 4s 2c 3c 4c 2d 3d 4d", allowed: "5h 2s 3s 4s 2c 3c 4c 2d 3d 4d", tip: "5h", contract: { type: "miserie", declarers: [2], target: 0, tricks: [1, 1, 0, 1] },
    open: undefined, dealer: 1, turned: "9h", fallen: "2h 3h 4h 6h 7h Th Jh Qh Kh Ah Kd Qd",
  };
  assert.deepEqual(which(between), ["spare"], "Jef has to play the nine or the eight, so Maria never has to go over it with the eight");
  assert.deepEqual(which({ ...between, fallen: between.fallen.replace("Th", "8h") }), ["spare", "miserie_to_come"], "she may have to with the ten");
  const last = {
    table: "7s 5s", hand: "9d Ad As 3c 4s 2s 8c 5h 6d Jh 6c 4d 3s", allowed: "As 4s 2s 3s", tip: "4s", contract: { type: "open_miserie", declarers: [2], target: 0, tricks: [0, 0, 0, 0] },
    open: { 2: "5c 8h Kd Js Qd Tc 9h 6s 6h 5d 7h 9c" }, dealer: 1, turned: "9s", fallen: undefined,
  };
  assert.deepEqual(which(last), ["spare"], "Jef got the nine and has nothing under the seven of Maria");
  assert.deepEqual(which({ ...last, turned: "9h", open: { 2: last.open[2].replace("9h", "Ac") }, dealer: 1 }), ["let_them_take", "spare"], "Jef may have no spades");
});

test("one of two hidden hands that has to go over a trick is enough, whoever it is", () => {
  const which = (change) => REASONS.filter((reason) => reason !== "unexplained" && changed("an open miserie of Jef", { ...change, reason }));
  const third = {
    table: "5h", hand: "4h 3h 2h Ks Qs Kc Qc Kd Qd Jd Td 9d 8d", allowed: "4h 3h 2h", tip: "4h", contract: { type: "open_miserie", declarers: [3], target: 0, tricks: [0, 0, 0, 0] },
    open: { 3: "2s 3s 4s 5s 2c 3c 4c 5c 2d 3d 4d 5d" }, dealer: 2, turned: "Ad", fallen: undefined,
  };
  assert.deepEqual(which(third), ["spare"], "every other heart is over the five of Lowie, and lies with Jef or Maria");
  assert.deepEqual(which({ ...third, hand: third.hand.replace("4h", "8s"), allowed: "3h 2h", tip: "3h" }), ["let_them_take", "spare"], "the four lies with Jef or Maria too");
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
