// The pages of KrosKaart, as built in dist/, and the code of the hand that a link carries behind its #.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { CONTRACTS, REASONS, RESULTS, checkOf, handIn } from "../src/kroskaart/hand.ts";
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
      allowed: new Map(Object.entries(sent.plays).map(([each, play]) => [card(each), { reason: play.split(" ")[0], result: play.split(" ")[1] }])),
      tip: card(sent.tip),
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
  const { plays, tip } = EXAMPLES[manillen];
  const [other] = Object.keys(plays).filter((each) => each !== tip);
  const [notAllowed] = EXAMPLES[manillen].hand.split(" ").filter((each) => !plays[each]);
  assert.ok(read(manillen) && read(wiezen) && other && notAllowed);
  const impossible = {
    "a card twice": changed(manillen, { table: "As Qs" }),
    "a card below the seven in manillen": changed(manillen, { table: "As 6s" }),
    "nine cards in manillen": changed(manillen, { hand: "Qs Js 7s Kh Qh Jc Qc Kc Ac" }),
    "more points than there are": changed(manillen, { points: [40, 30] }),
    "another suit while the hand can follow": changed(manillen, { plays: { ...plays, [notAllowed]: "spare worse" } }),
    "a lead with some of the cards": changed(manillen, { table: "" }),
    "a tip that is not allowed": changed(manillen, { tip: notAllowed }),
    "a tip that does worse than itself": changed(manillen, { plays: { ...plays, [tip]: "risk_points close" } }),
    "a card of another suit that does the same": changed("manillen, you lead", { plays: { ...EXAMPLES["manillen, you lead"].plays, As: "lead_high same" } }),
    "too many tricks": changed(wiezen, { contract: { ...contract, tricks: [1, 1, 0, 1] } }),
    "too few tricks": changed(wiezen, { contract: { ...contract, tricks: [0, 0, 0, 0] } }),
    "one who plays together": changed(wiezen, { contract: { ...contract, declarers: [1] } }),
    "nobody who plays": changed(wiezen, { contract: { ...contract, declarers: [] } }),
    "no trump without a miserie": changed(wiezen, { trump: undefined }),
    "trump in a miserie": changed("a miserie of the sender", { trump: "h" }),
    "no tricks to take without a miserie": changed(wiezen, { contract: { ...contract, target: 0 } }),
    "tricks to take in a miserie": changed("a miserie of the sender", { contract: { ...EXAMPLES["a miserie of the sender"].contract, target: 8 } }),
    "an open hand that is too short": changed("an open miserie of Jef", { open: { 1: "9s 5s 3s Ah Qh Th 9h 2h 9c 3c 2c" } }),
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
  // for each of its cards, the tip, and seven for each allowed card.
  const { table, hand, plays } = EXAMPLES[manillen];
  const count = (names) => names.split(" ").length;
  const [reason, result] = Object.entries(plays).sort(([a], [b]) => card(a) - card(b))[0][1].split(" ");
  const first = 6 + 6 * count(table) + 52 + count(hand) + 4;
  const { plays: others, table: before, hand: held } = EXAMPLES[wiezen];
  const target = 6 + 6 * count(before) + 52 + count(held) + 4 + 7 * Object.keys(others).length + 3 + 4;
  assert.deepEqual(overwritten(manillen, 1, 3, "shcd".indexOf(EXAMPLES[manillen].trump)), read(manillen), "trump");
  assert.deepEqual(overwritten(manillen, 6, 6, card(table.split(" ")[0])), read(manillen), "a card on the table");
  assert.deepEqual(overwritten(manillen, first, 5, REASONS.indexOf(reason)), read(manillen), "the reason");
  assert.deepEqual(overwritten(manillen, first + 5, 2, RESULTS.indexOf(result)), read(manillen), "the result");
  assert.deepEqual(overwritten(wiezen, target, 4, EXAMPLES[wiezen].contract.target), read(wiezen), "the tricks they need");
  for (const trump of [5, 6, 7]) assert.equal(overwritten(manillen, 1, 3, trump), null, `trump ${trump}`);
  for (const other of [52, 63]) assert.equal(overwritten(manillen, 6, 6, other), null, `card ${other}`);
  for (let other = REASONS.length; other < 32; other++) assert.equal(overwritten(manillen, first, 5, other), null, `reason ${other}`);
  assert.equal(overwritten(manillen, first + 5, 2, RESULTS.length), null, "a result that does not exist");
  for (const tricks of [14, 15]) assert.equal(overwritten(wiezen, target, 4, tricks), null, `${tricks} tricks`);
});

test("the page says who plays, for what and what is trump, in three languages", () => {
  const said = (language, name) => {
    const { whoPlays, situation } = wordsIn(language);
    const hand = read(name);
    return `${whoPlays(hand)} ${situation(hand)}`.trim();
  };
  assert.equal(said("nl", "manillen, your partner holds the trick"), "Jij en Maria spelen tegen Jef en Lowie. Punten deze gift: wij\u00a08, zij\u00a017. Maria kwam uit.");
  assert.equal(said("nl", "manillen, you lead"), "Jij en Maria spelen tegen Jef en Lowie. Jij komt uit.");
  assert.equal(said("nl", "manillen without trump, three on the table"), "Jij en Maria spelen tegen Jef en Lowie. Zonder troef. Punten deze gift: wij\u00a00, zij\u00a027. Jef kwam uit.");
  assert.equal(said("nl", "wiezen, against two"), "Jef en Lowie spelen samen voor 8 slagen. Al gehaald: 2. Jij en Maria spelen tegen. Jef kwam uit.");
  assert.equal(said("nl", "wiezen, thirteen cards and you lead alone"), "Jij speelt abondance 12. Jij komt uit.");
  assert.equal(said("nl", "wiezen, with a partner"), "Jij en Lowie spelen samen voor 8 slagen. Al gehaald: 4. Lowie kwam uit.");
  assert.equal(said("nl", "a miserie of the sender"), "Jij speelt miserie. Maria kwam uit.");
  assert.equal(said("nl", "an open miserie of Jef"), "Jef speelt open miserie. Jij, Maria en Lowie spelen tegen. Jef kwam uit.");
  assert.equal(said("nl", "an open miserie of all four"), "Jij, Jef, Maria en Lowie spelen open miserie. Jij komt uit.");
  assert.equal(said("en", "a troel"), "Trull! Maria and Lowie play for 8 tricks. Taken so far: 2. You and Jef defend. Maria led.");
  assert.match(said("fr", "wiezen, against two"), /^Jef et Lowie jouent ensemble pour 8 plis\. Déjà faits\u00a0: 2\. Vous et Maria défendez\. Jef a entamé\.$/);
});

test("whoever defends alone reads a sentence for one", () => {
  const { type, target, tricks } = EXAMPLES["a miserie of the sender"].contract;
  const alone = changed("a miserie of the sender", { contract: { type, target, tricks, declarers: [1, 2, 3] } });
  const said = (language) => `${wordsIn(language).whoPlays(alone)} ${wordsIn(language).situation(alone)}`;
  assert.equal(said("nl"), "Jef, Maria en Lowie spelen miserie. Jij speelt tegen. Maria kwam uit.");
  assert.equal(said("en"), "Jef, Maria and Lowie play misère. You defend. Maria led.");
  assert.equal(said("fr"), "Jef, Maria et Lowie jouent misère. Vous défendez. Maria a entamé.");
});

test("the page says why some cards are not allowed, in the words of the app", () => {
  const demands = Object.fromEntries(examples.map(([name]) => [name, wordsIn("nl").demand(read(name))]));
  assert.deepEqual(demands, {
    "manillen, your partner holds the trick": "Volg schoppen.",
    "manillen, you lead": "",
    "manillen, you have to trump": "Je moet troeven.",
    "manillen without trump, three on the table": "Hoger in harten.",
    "manillen, the last card": "",
    "wiezen, against two": "Volg schoppen.",
    "wiezen, thirteen cards and you lead alone": "",
    "wiezen, with a partner": "Volg klaveren.",
    "a miserie of the sender": "Volg schoppen.",
    "an open miserie of Jef": "Volg schoppen.",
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
  const lead = { ...read("manillen, you lead"), tip: card("8h") };
  for (const language of Object.keys(PAGES)) {
    const { whoPlays, answerTo, openHand } = wordsIn(language);
    for (const reason of REASONS) {
      const [, short, more] = answerTo(lead.tip, { ...lead, allowed: new Map([[lead.tip, { reason, result: "same" }]]) });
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
  const lineFor = (reason, hand, tip, trump, contract, table = "") =>
    wordsIn("nl").answerTo(card(tip), {
      allowed: new Map([[card(tip), { reason, result: "same" }]]), cards: cards(hand), tip: card(tip), trump: trump === undefined ? null : "shcd".indexOf(trump),
      table: cards(table).map((each) => ({ card: each })), contract,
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
  const [nobody, higher] = ["Daar kan niemand nog over.", "Wie na jou komt, moet nog hoger."];
  assert.equal(lineFor("go_over", "Ac 7c", "Ac", "c", wiezen), nobody, "the highest trump");
  assert.equal(lineFor("go_over", "Kc Jc", "Kc", "c", wiezen), higher, "somebody may have the ace");
  assert.equal(lineFor("go_over", "Ac Kc", "Kc", "c", wiezen), nobody, "the ace stays in this hand");
  assert.equal(lineFor("go_over", "Kc Jc", "Kc", "c", wiezen, "Ac"), nobody, "the ace lies on the table");
  assert.equal(lineFor("go_over", "Ah 7h", "Ah", "c", wiezen), higher, "somebody may trump it");
  assert.equal(lineFor("go_over", "Ah 7h", "Ah", undefined, wiezen), nobody, "nobody can trump without trump");
  assert.equal(lineFor("go_over", "Ac 7c", "Ac", "c"), higher, "the ten goes over the ace in manillen");
  assert.equal(lineFor("go_over", "Tc Ac", "Tc", "c"), nobody, "the ten is the highest in manillen");
  assert.equal(lineFor("win_trick", "Ac 7c", "Ac", "c", wiezen), "Na jou speelt niemand meer.", "another reason keeps its own line");
});

/** What the page says to somebody who plays one card while the tip is another. A play is a reason and a result. */
function answer(language, { tip, play, chosen, as, trump, contract }) {
  const allowed = new Map([[tip, play], [chosen, as]].map(([name, each]) => [card(name), { reason: each.split(" ")[0], result: each.split(" ")[1] }]));
  return wordsIn(language).answerTo(card(chosen), { allowed, cards: cards(`${tip} ${chosen}`), table: [], tip: card(tip), trump: trump ? "shcd".indexOf(trump) : null, contract });
}
const WIEZEN = { type: "together", declarers: [0, 3], target: 8, tricks: [0, 1, 0, 3] };
const MISERIE = { type: "miserie", declarers: [1], target: 0, tricks: [0, 0, 0, 0] };

test("a card that does the same as the tip is just as good, and the page does not set one against the other", () => {
  const kings = { tip: "Ac", play: "go_over same", chosen: "Kc", as: "go_over same", trump: "d", contract: WIEZEN };
  assert.deepEqual(answer("nl", kings), ["Goed! Die is even goed als de tip.", "Deze of klaverenaas, dat maakt hier niets uit.", "Zo lig je voor."]);
  assert.deepEqual(answer("en", kings).slice(0, 2), ["Good! That is just as good as the tip.", "This one or the ace of clubs: here it makes no difference."]);
  assert.deepEqual(answer("fr", kings).slice(0, 2), ["Bien\u00a0! Elle vaut la carte conseillée.", "Celle-ci ou l’as de trèfle, ici c’est pareil."]);
});

test("a reason that both cards have comes with what really tells them apart", () => {
  const jack = { tip: "Jh", play: "risk_points same", chosen: "Qh", as: "risk_points worse", trump: "d" };
  assert.deepEqual(answer("nl", jack), ["Tip van KrosKaart: hartenboer.", "Je maat ligt voor: waag wat punten.", "Met hartenboer hou je hartendame nog."]);
  assert.equal(answer("en", jack)[2], "With the jack of hearts you still have the queen of hearts.");
  assert.equal(answer("fr", jack)[2], "Avec le valet de cœur, vous gardez la dame de cœur.");
  const third = (change) => answer("nl", { ...jack, ...change })[2];
  assert.equal(third({ tip: "Ah", play: "feed_partner same", chosen: "Kh", as: "feed_partner worse" }), "Hartenaas is meer punten waard dan hartenheer.");
  const kings = { tip: "Ah", play: "go_over same", chosen: "Kh", as: "go_over worse" };
  assert.equal(third(kings), "Hartenaas is meer punten waard dan hartenheer.", "the same cards beat both in manillen");
  assert.equal(third({ ...kings, play: "lead_high same", as: "lead_high worse" }).split(":")[0], "KrosKaart speelde het vele keren uit", "a lead may lose its points");
  assert.equal(third({ ...kings, chosen: "Qh", contract: WIEZEN }), "Over hartenaas raken ze moeilijker dan over hartendame.");
  assert.equal(third({ ...kings, tip: "9h", chosen: "7h" }), "Over harten 9 raken ze moeilijker dan over harten 7.");
  assert.equal(third({ tip: "9c", play: "spare same", chosen: "7d", as: "spare worse" }), "Met klaveren 9 hou je ruiten 7 nog.", "a trump is worth holding on to");
  const miserie = { trump: undefined, contract: MISERIE };
  assert.equal(third({ ...miserie, tip: "9h", play: "duck same", chosen: "5h", as: "duck worse" }), "Met harten 9 hou je harten 5 nog, en die is later veiliger.");
  assert.match(third({ ...miserie, tip: "5h", play: "lead_safe same", chosen: "9h", as: "lead_safe worse" }), /^KrosKaart speelde/, "the card that stays is not the lower one");
});

test("when the cards do not tell, the page says what the app found by playing it out", () => {
  const low = { tip: "4c", play: "lead_low same", chosen: "7h", trump: "d", contract: WIEZEN };
  assert.deepEqual(answer("nl", { ...low, as: "lead_low close" }), ["Dat kan ook.\nDe tip is klaveren 4.", "Die mag je verliezen.", "KrosKaart speelde het vele keren uit en zag geen duidelijk verschil."]);
  assert.deepEqual(answer("nl", { ...low, as: "lead_low worse" }), ["Tip van KrosKaart: klaveren 4.", "Die mag je verliezen.", "KrosKaart speelde het vele keren uit: met klaveren 4 liep het beter af dan met harten 7."]);
  const third = (change) => answer("nl", { ...low, ...change })[2];
  assert.match(third({ tip: "9c", chosen: "4c", as: "lead_low worse" }), /^KrosKaart speelde/, "a low card that is a bit higher");
  assert.match(third({ tip: "Qd", play: "go_over same", chosen: "Kc", as: "go_over worse" }), /^KrosKaart speelde/, "cards of two suits");
  assert.equal(answer("en", { ...low, as: "lead_low worse" })[2], "KrosKaart played it out many times: the 4 of clubs did better than the 7 of hearts.");
  assert.equal(answer("fr", { ...low, as: "lead_low worse" })[2], "KrosKaart a joué la suite de nombreuses fois\u00a0: le 4 de trèfle a mieux réussi que le 7 de cœur.");
});

test("a card with another reason gets the reason of the tip, and hears it when it does about as well", () => {
  const ace = { tip: "4c", play: "lead_low same", chosen: "Ah", trump: "d", contract: WIEZEN };
  assert.deepEqual(answer("nl", { ...ace, as: "lead_master worse" }), ["Tip van KrosKaart: klaveren 4.", "Die mag je verliezen.", "Je beste kaarten hou je voor later."]);
  assert.equal(answer("nl", { ...ace, as: "lead_master close" })[0], "Dat kan ook.\nDe tip is klaveren 4.");
});

test("every answer to every card of the examples is a whole sentence", () => {
  let answers = 0;
  for (const language of Object.keys(PAGES)) {
    const { answerTo } = wordsIn(language);
    for (const [name] of examples) {
      const hand = read(name);
      for (const each of hand.allowed.keys()) {
        const [title, ...lines] = answerTo(each, hand);
        for (const sentence of [title, lines[0], ...(each === hand.tip ? [] : [lines[1]])]) assert.match(sentence, /^\p{Lu}[^%]+\.$/u, `${language} ${name}`);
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
  assert.deepEqual(order("wiezen, with a partner"), ["Qc", "Jc", "Ts", "8s", "2s", "7h", "Qd", "4d", "3d"].map(card));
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
