// What the page of KrosKaart says after somebody chose a card.
import assert from "node:assert/strict";
import { test } from "node:test";
import { REASONS } from "../src/kroskaart/hand.ts";
import { LANGUAGES } from "../src/kroskaart/texts.ts";
import { wordsIn } from "../src/kroskaart/words.ts";
import { card, cards } from "./kroskaart-code.mjs";
import { EXAMPLES, read } from "./kroskaart-examples.mjs";

const examples = Object.entries(EXAMPLES);
/** An answer with the spaces that anybody types. Some of the page's own do not break. */
const typed = (said) => Object.fromEntries(Object.entries(said).map(([part, sentence]) => [part, sentence.replaceAll("\u00a0", " ")]));

/** What the page says to somebody who plays one card while the tip is another. */
function answer(language, { tip, reason, chosen, allowed = `${tip} ${chosen}`, hand = "", trump, contract, table = "", fallen = "", missing = {}, open = [], turned, dealer }) {
  const played = table.split(" ").filter(Boolean);
  return typed(wordsIn(language).answerTo(card(chosen), {
    allowed: cards(allowed), cards: cards([...new Set(`${tip} ${chosen} ${hand}`.split(" "))].join(" ")), tip: card(tip), reason, trump: trump ? "shcd".indexOf(trump) : null, contract,
    table: played.map((each, index) => ({ seat: 4 - played.length + index, card: card(each) })), open, fallen: cards(fallen), turned: turned && card(turned), dealer,
    missing: Object.entries(missing).map(([seat, suits]) => ({ seat: Number(seat), suits: [...suits].map((suit) => "shcd".indexOf(suit)) })),
  }));
}
const WIEZEN = { type: "together", declarers: [0, 3], target: 8, tricks: [0, 1, 0, 3] };
const MISERIE = { type: "miserie", declarers: [0], target: 0, tricks: [0, 0, 0, 0] };

/** The page adds nothing to these. For lead_high it can tell who has the higher card, which nobody knows in this hand. */
const WITHOUT_MORE = ["feed_partner", "lead_low", "lead_high", "lead_strong", "nothing_better", "spare", "cannot_duck", "lowest_over_partner", "take_lead", "cannot_win", "lead_lone", "unexplained"];

test("every reason has its sentence, with every gap filled in", () => {
  // With the jack of diamonds as the tip, another diamond, higher cards and high cards of other suits stay in this hand.
  const lead = { ...read("manillen, you lead"), tip: card("Jd") };
  const open = read("an open miserie of Jef");
  const hands = { let_them_take: open, miserie_has_to: open, miserie_to_come: { ...open, open: [] } };
  for (const language of LANGUAGES) {
    for (const reason of REASONS) {
      const hand = hands[reason] ?? lead;
      const { why, more } = wordsIn(language).answerTo(hand.tip, { ...hand, reason });
      assert.match(why, reason === "unexplained" ? /^$/ : /^[^%]+\.$/, `${language} ${reason}`);
      assert.doesNotMatch(why, /undefined|NaN/, `${language} ${reason}`);
      assert.match(more, WITHOUT_MORE.includes(reason) ? /^$/ : /^[^%]+\.$/, `${language} ${reason}`);
    }
  }
});

test("the page adds to a reason only what is true for the hand", () => {
  const lineFor = (reason, hand, tip, trump, contract) => answer("nl", { reason, hand, tip, chosen: tip, trump, contract }).more;
  const keepHigh = "Hou je hoge kaarten voor een andere slag.";
  assert.equal(lineFor("leave_to_partner", "Kc 7c", "7c", "d", WIEZEN), keepHigh);
  assert.equal(lineFor("leave_to_partner", "Tc 7c", "7c", "d", WIEZEN), "", "a ten is not high in wiezen");
  assert.equal(lineFor("leave_to_partner", "Jc 7c", "7c", "d", WIEZEN), keepHigh, "a jack is high in wiezen");
  assert.equal(lineFor("leave_to_partner", "Tc 7c", "7c", "d"), keepHigh, "a ten is the highest in manillen");
  assert.equal(lineFor("leave_to_partner", "Kc 7c", "7c", "d"), keepHigh, "a king is high in manillen");
  assert.equal(lineFor("leave_to_partner", "Qc Jc 7c", "7c", "d"), "", "a queen is not high in manillen");
  assert.equal(lineFor("leave_to_partner", "Jc Qc", "Qc", "d", WIEZEN), "", "what stays is lower");
  assert.equal(lineFor("give_little", "9c 7h", "7h", "d"), "Je beste kaarten hou je voor later.");
  assert.equal(lineFor("give_little", "9c 7h", "9c", "d"), "");
  assert.equal(lineFor("give_little", "9c", "9c", "d"), "", "the last card");
  assert.equal(lineFor("shed_high", "Kc 7c", "Kc", undefined, WIEZEN), "Later zit die misschien in de weg.");
  assert.equal(lineFor("shed_high", "Kc", "Kc", undefined, WIEZEN), "", "there is no later");
  assert.equal(lineFor("win_trick", "Ac 7c", "Ac", "c", WIEZEN), "Na jou speelt niemand meer.");
  assert.equal(lineFor("lead_safe", "Js Qs Ks", "Ts", undefined, MISERIE), "Dan neemt iemand anders waarschijnlijk de slag.");
  assert.equal(lineFor("lead_safe", "Js Qs Ks As", "Ts", undefined, MISERIE), "", "nobody has a higher spade");
});

test("a card that is to take the trick comes with what may still go over it", () => {
  const over = (situation) => answer("nl", { reason: "go_over", contract: WIEZEN, trump: "c", chosen: situation.tip, table: "4c", ...situation }).more;
  const [nobody, ace] = ["Daar kan niemand nog over.", "Alleen de aas kan er nog over."];
  assert.equal(over({ tip: "Ac" }), nobody, "the highest trump");
  assert.equal(over({ tip: "Kc", hand: "Jc" }), ace);
  assert.equal(over({ tip: "Jc" }), "Alleen de aas, de heer of de dame kan er nog over.");
  assert.equal(over({ tip: "Tc" }), "Er kunnen nog 4 klaveren over.", "more than three are counted");
  assert.equal(over({ tip: "Kc", hand: "Ac" }), nobody, "the ace stays in this hand");
  assert.equal(over({ tip: "Kc", fallen: "Ac" }), nobody, "the ace fell before");
  assert.equal(over({ tip: "Kc", missing: { 1: "c", 2: "c" } }), nobody, "only Lowie may have the ace, and Lowie has played");
  assert.equal(over({ tip: "Kc", missing: { 1: "c" } }), ace, "Maria may have it");
  assert.equal(over({ tip: "Ah", table: "7h" }), "Alleen een troef kan er nog over.");
  assert.equal(over({ tip: "Kh", table: "7h" }), "Alleen de aas of een troef kan er nog over.");
  assert.equal(over({ tip: "Kh", table: "7h", turned: "2h", dealer: 1, missing: { 2: "hc" } }), ace, "Jef has the 2 of hearts and has to follow");
  assert.equal(over({ tip: "Kh", table: "7h", turned: "2h", dealer: 1 }), "Alleen de aas of een troef kan er nog over.", "Maria may still trump");
  assert.equal(over({ tip: "3c", table: "7h", turned: "2h", dealer: 1, missing: { 2: "c" } }), nobody, "Jef has to follow and Maria has no trump left");
  assert.equal(over({ tip: "Kh", table: "7h", trump: undefined, open: [{ seat: 1, cards: cards("Ah 3s") }] }), ace, "the ace lies open with Jef");
  assert.equal(over({ tip: "Kh", table: "9h 8h 7s", trump: undefined, open: [{ seat: 1, cards: cards("Ah 3s") }] }), nobody, "Jef has played");
  assert.equal(over({ tip: "Ac", contract: undefined, table: "8c" }), "Alleen de 10 kan er nog over.", "in manillen the ten goes over the ace");
  assert.equal(over({ tip: "Tc", contract: undefined, table: "8c" }), nobody);
  const lead = (situation) => over({ reason: "lead_master", table: "", ...situation });
  const sure = "Die slag is zeker van jou.";
  assert.equal(lead({ tip: "Ah" }), "Alleen een troef kan er nog over.", "somebody may have run out of hearts");
  assert.equal(lead({ tip: "Ac" }), sure, "the highest trump");
  assert.equal(lead({ tip: "Ah", trump: undefined }), sure, "without trump");
  assert.equal(lead({ tip: "Ah", missing: { 1: "c", 2: "c", 3: "c" } }), sure, "nobody has a trump left");
});

test("a reason names the cards that it is about", () => {
  const said = (situation, language = "nl") => {
    const { why, more } = answer(language, { contract: WIEZEN, trump: "d", chosen: situation.tip, ...situation });
    return [why, more].filter(Boolean).join(" ");
  };
  const over = { tip: "Ah", reason: "go_over", table: "3s 3h" };
  assert.equal(said({ ...over, table: "3h" }), "Zo ga je over harten 3 van Lowie. Alleen een troef kan er nog over.");
  assert.match(said({ ...over, table: "3h 2h" }), /over harten 3 van Maria\./, "the highest one, and not the last");
  assert.equal(said({ ...over, table: "3h" }, "en"), "That beats the 3 of hearts that Lowie played. Only a trump can still beat it.");
  assert.equal(said({ ...over, table: "3h" }, "fr"), "Vous battez le 3 de cœur de Lowie. Pour battre cette carte, il ne reste qu’un atout.");
  const partner = { tip: "2h", reason: "leave_to_partner", contract: undefined };
  assert.equal(said({ ...partner, tip: "7h", table: "Ah 8h" }), "Maria, je maat, ligt voor met hartenaas.");
  assert.equal(said({ ...partner, tip: "7h", table: "9h Ah 8h" }), "De slag is al van Maria, je maat.", "nobody plays after this");
  const lead = { reason: "lead_high", tip: "Kh", hand: "Qh" };
  assert.equal(said(lead), "Zo lok je de aas eruit. Dan is je dame de hoogste.");
  assert.equal(said(lead, "en"), "This draws out the ace. Then your queen is the highest.");
  assert.equal(said(lead, "fr"), "Ça fait tomber l’as. Vous serez maître avec votre dame.");
  assert.equal(said({ ...lead, tip: "Jh", hand: "Qh Kh" }), "Zo lok je de aas eruit. Dan is je heer de hoogste.", "the best of the suit that stays");
  assert.equal(said({ ...lead, turned: "Ah", dealer: 1 }), "Zo lok je de aas eruit. Dan is je dame de hoogste. Jef heeft hartenaas nog.");
  const ten = { ...lead, contract: undefined, tip: "9h", hand: "Ah Kh Qh Jh" };
  assert.equal(said(ten), "Zo lok je de 10 eruit. Dan is je aas de hoogste.", "the ten is the highest in manillen");
  assert.equal(said(ten, "fr"), "Ça fait tomber le 10. Vous serez maître avec votre as.");
  const trump = { reason: "lead_trump", tip: "7d" };
  assert.equal(said(trump), "Wie nog troef heeft, moet er een geven.", "nothing high to protect");
  assert.equal(said({ ...trump, hand: "Kh As" }), "Wie nog troef heeft, moet er een geven. Eerst troef, dan schoppenaas: wie er geen meer heeft, kan die niet aftroeven.", "the card with the fewest above it");
  assert.equal(said({ ...trump, hand: "As" }, "en"), "Whoever still has trumps must play one. Trumps first, then the ace of spades: whoever has none left cannot trump it.");
  assert.equal(said({ ...trump, hand: "As" }, "fr"), "Qui a encore des atouts doit en jouer un. D’abord atout, puis l’as de pique : qui n’en a plus ne peut pas couper.");
  assert.equal(said({ ...trump, hand: "Ad Th" }), "Wie nog troef heeft, moet er een geven.", "another trump needs no protection, and a ten is not high");
});

test("a low lead, and the highest card of a poor hand, get the sentence that the app picks for the hand", () => {
  const said = (situation, language = "nl") => answer(language, { chosen: situation.tip, contract: WIEZEN, trump: "d", hand: "Ks", ...situation }).why;
  const low = { reason: "lead_low", tip: "4h" };
  const bare = "In harten heb je niets hoogs te verliezen.";
  assert.equal(said({ ...low, hand: "Qh Jh 2d" }), "Je dame bewaar je voor later.", "the best of its suit, before anything about trump");
  assert.equal(said({ ...low, hand: "Jh" }), "Je boer bewaar je voor later.");
  assert.equal(said({ ...low, hand: "Th Ks 2d" }), bare, "a ten is not high in wiezen, and another heart stays");
  assert.equal(said({ ...low, hand: "Ks 2d" }), "Je enige harten. Daarna kan je troeven.");
  assert.equal(said({ ...low, hand: "Ks" }), bare, "there is no trump to use later");
  assert.equal(said({ ...low, tip: "4d", hand: "Ks" }), "In ruiten heb je niets hoogs te verliezen.", "a trump itself");
  assert.equal(said({ ...low, tip: "Qh", hand: "Jh Ks" }), "Je betere kaarten bewaar je voor later.", "the jack that stays is no better");
  const manillen = { ...low, contract: undefined, tip: "7h" };
  assert.equal(said({ ...manillen, hand: "Th Ah" }), "Je 10 bewaar je voor later.", "the ten goes over the ace");
  assert.equal(said({ ...manillen, hand: "Jh" }), "Je boer bewaar je voor later.", "a jack has a point");
  assert.equal(said({ ...manillen, hand: "9h Ks" }), bare);
  assert.equal(said({ ...low, hand: "Qh" }, "en"), "That saves your queen for later.");
  assert.equal(said({ ...low, hand: "Ks 2d" }, "en"), "Your only card in hearts. After that you can trump.");
  assert.equal(said({ ...low, hand: "Ks" }, "fr"), "À cœur, vous n’avez pas de haute carte à perdre.");
  const poor = { reason: "nothing_better", tip: "9h", hand: "8s" };
  const highest = "Een hogere kaart heb je niet.";
  assert.equal(said(poor), highest);
  assert.equal(said({ ...poor, hand: "2d" }), "Je troef bewaar je voor later.");
  assert.equal(said({ ...poor, tip: "9d", hand: "2d" }), highest, "it is a trump itself");
  const strong = { reason: "lead_strong", tip: "Qh", hand: "8s", fallen: "Ah" };
  assert.equal(said(strong), highest);
  assert.equal(said({ ...strong, hand: "8s 2d" }), "Je enige harten. Daarna kan je troeven.");
  assert.equal(said({ ...strong, hand: "9h 2d" }), "Je troef bewaar je voor later.", "another heart stays");
  assert.equal(said({ ...strong, hand: "9h 8s" }), highest, "and no trump");
  assert.equal(said({ ...strong, tip: "Qd", hand: "8s" }), highest, "it is a trump itself");
  assert.equal(said({ reason: "lead_lone", tip: "Qh", hand: "Ks" }), "Je enige harten. Daarna gooi je iets anders weg.");
});

test("a card on a trick gets the sentence that the app picks for the hand", () => {
  const said = (situation, language = "nl") => {
    const { why, more } = answer(language, { chosen: situation.tip, contract: WIEZEN, trump: "d", ...situation });
    return [why, more].filter(Boolean).join(" ");
  };
  // Lowie is the partner here, and played the first card.
  const over = { reason: "harder_to_beat", tip: "Qh", hand: "2h", table: "9h" };
  assert.equal(said(over), "Hoger dan je maat: zo raken ze er moeilijker over. Alleen de aas, de heer of een troef kan er nog over.");
  assert.equal(said(over, "en"), "Higher than your partner, so it is harder to beat. Only the ace, the king or a trump can still beat it.");
  assert.equal(said({ ...over, chosen: "3c" }), said(over), "next to another card too");
  assert.equal(said({ ...over, reason: "lowest_over_partner", hand: "Kh" }), "Je maat ligt voor. Lagere harten heb je niet.");
  assert.equal(said({ ...over, reason: "take_lead", table: "9h 3h 2h" }), "Ze kunnen er niet over. Zo kies jij de volgende kleur.");
  const points = { reason: "risk_points", contract: undefined, tip: "Ah", hand: "7h" };
  assert.equal(said({ ...points, table: "Th 8h" }), "Je maat ligt voor: waag wat punten. Wint je maat de slag, dan tellen die voor jullie samen.");
  assert.equal(said({ ...points, table: "Kh 8h" }), "Je maat ligt voor: waag wat punten. Alleen de 10 of een troef kan er nog over.", "the ace goes over the king, so Maria does not win this trick");
  const lost = { reason: "cannot_win", tip: "4h", table: "2h Kh" };
  assert.equal(said({ ...lost, hand: "7h" }), "Deze slag win je niet. Dit is je laagste harten.");
  assert.equal(said({ ...lost, hand: "Ks" }), "Deze slag win je niet. Zo ben je van harten af.");
  assert.equal(said({ ...lost, hand: "7h" }, "fr"), "Vous n’aurez pas ce pli. C’est votre plus petit cœur.");
  const spare = { reason: "spare", tip: "4c", table: "Kh Ah" };
  assert.equal(said({ ...spare, hand: "2d", allowed: "4c 2d" }), "Je troef bewaar je voor later.");
  assert.equal(said({ ...spare, hand: "2d", allowed: "4c 5c" }), "Die ben je het best kwijt.", "the trump may not be played");
  assert.equal(said({ ...spare, hand: "2d", allowed: "4c 2d", table: "" }), "Die ben je het best kwijt.", "nobody trumps a card that they lead");
  assert.equal(said({ ...spare, tip: "4d", hand: "2d", allowed: "4d 2d" }), "Die ben je het best kwijt.", "it is a trump itself");
});

test("a trick in a miserie is left to a player by name when it can only be that one", () => {
  const said = (situation, language = "nl") => answer(language, { reason: "let_them_take", tip: "4h", chosen: "4h", contract: { ...MISERIE, declarers: [1] }, ...situation }).why;
  const both = { ...MISERIE, declarers: [1, 3] };
  const isJefs = { table: "9h 3h 2h" };
  assert.equal(said(isJefs), "Laat de slag aan Jef.");
  assert.equal(said({ ...isJefs, contract: both }), "Laat de slag aan Jef.", "Lowie plays a miserie too, but does not have this trick");
  assert.equal(said({ table: "3h 9h", contract: both }), "Laat de slag aan Lowie.");
  const toCome = { reason: "miserie_to_come" };
  assert.equal(said(toCome), "Misschien moet Jef erover.");
  assert.equal(said({ ...toCome, contract: both }), "Misschien moeten ze erover.");
  assert.equal(said({ ...toCome, contract: { ...both, tricks: [0, 1, 0, 0] } }), "Misschien moet Lowie erover.", "Jef already took a trick");
  assert.equal(said({ ...toCome, contract: both, table: "3h" }), "Misschien moet Jef erover.", "Lowie has played");
  assert.equal(said({ ...toCome, contract: both, open: [{ seat: 1, cards: cards("9h 3h") }] }), "Misschien moet Lowie erover.", "Jef can stay under it with the three");
  assert.equal(said({ ...toCome, contract: both, fallen: "2h 3h", open: [{ seat: 2, cards: cards("Kh") }] }), "Misschien moeten ze erover.", "Lowie can stay under Maria's king when Jef has no hearts");
  assert.equal(said({ ...toCome, contract: both, fallen: "2h 3h", turned: "9h", dealer: 1 }), "Misschien moet Lowie erover.", "Jef surely goes over it, and may says too little for him");
  assert.equal(said({ ...toCome, contract: { ...MISERIE, declarers: [1, 2] }, table: "6h", turned: "5h", dealer: 2 }), "Misschien moet Jef erover.", "the six is the card to stay under, and Maria can with the five");
  assert.deepEqual(["en", "fr"].map((language) => said(toCome, language)), ["Jef may have to go over it.", "Jef devra peut-être monter."]);
  const surely = (jef, language = "nl", missing = {}) => said({ reason: "miserie_has_to", contract: both, open: [{ seat: 1, cards: cards(jef) }, { seat: 3, cards: cards("Th 8h") }], missing }, language);
  assert.deepEqual(["nl", "en", "fr"].map((language) => surely("9h 7h", language)), ["Jef moet erover.", "Jef has to go over it.", "Jef doit monter."], "after the nine of Jef, Lowie can stay under it");
  assert.equal(surely("7h", "nl", { 2: "h" }), "Lowie moet erover.", "both have to, and Lowie comes last");
  assert.equal(surely("7h"), "Jef moet erover.", "Maria may have the nine");
});

test("next to a card that is as good as the tip, the reason is about that card", () => {
  const said = (situation) => answer("nl", { contract: WIEZEN, trump: "d", ...situation });
  const high = said({ reason: "lead_high", tip: "Kh", chosen: "Qh" });
  assert.deepEqual([high.title, high.more], ["Goed! Die is even goed als de tip.", "Zo lok je de aas eruit. Dan is je heer de hoogste."], "the king stays now, and not the queen");
  assert.equal(said({ reason: "lead_low", tip: "4h", chosen: "4c", hand: "2d Ks" }).more, "Je enige klaveren. Daarna kan je troeven.");
  assert.equal(said({ reason: "lead_strong", tip: "Kh", chosen: "Qh" }).more, "", "the queen is not the highest card of this hand");
  assert.equal(said({ reason: "lead_low", tip: "Jh", chosen: "Qh" }).more, "", "no better card is left behind when the queen goes");
});

test("a card without a verdict comes with something that is true of it", () => {
  const facts = (situation, language = "nl") => answer(language, { contract: WIEZEN, trump: "d", ...situation }).facts;
  const lead = { tip: "4c", reason: "lead_low" };
  assert.equal(facts({ ...lead, chosen: "Kh" }), "Over hartenheer kan alleen nog de aas of een troef.");
  assert.equal(facts({ ...lead, chosen: "Kh" }, "en"), "Only the ace or a trump can still beat the king of hearts.");
  assert.equal(facts({ ...lead, chosen: "Kh" }, "fr"), "Pour battre le roi de cœur, il ne reste que l’as ou un atout.");
  assert.equal(facts({ ...lead, chosen: "9h" }), "Over harten 9 kunnen nog 5 harten.");
  assert.equal(facts({ ...lead, chosen: "Ah", trump: undefined }), "Over hartenaas kan niemand nog. Die slag is zeker van jou.");
  assert.equal(facts({ ...lead, chosen: "Kd" }), "Met ruitenheer trek je troef. Alleen de aas kan er nog over.");
  assert.equal(facts({ ...lead, chosen: "Ad" }), "Met ruitenaas trek je troef. Die slag is zeker van jou, nu of later.");
  assert.equal(facts({ ...lead, chosen: "Kd", missing: { 1: "d", 2: "d", 3: "d" } }), "Niemand anders heeft nog troef. Die slag is zeker van jou, nu of later.");
  const manillen = { ...lead, tip: "7c", contract: undefined };
  assert.equal(facts({ ...manillen, chosen: "Ah" }), "Hartenaas telt 4 punten. Alleen de 10 of een troef kan er nog over.");
  assert.equal(facts({ ...manillen, chosen: "Jh" }), "Hartenboer telt 1 punt. Er kunnen nog 4 harten over.");
  assert.equal(facts({ ...manillen, chosen: "9h" }), "Harten 9 telt geen punten. Er kunnen nog 5 harten over.");
  const follow = { tip: "5s", reason: "spare", table: "8h 4h 6h", chosen: "7c" };
  assert.equal(facts({ ...follow, hand: "3s" }), "Onder klaveren 7 hebben de anderen nog 5 klaveren.");
  assert.equal(facts({ ...follow, hand: "3s 2c 3c 4c" }, "en"), "The others still have the 6 and the 5 below the 7 of clubs.");
  assert.equal(facts({ ...follow, hand: "3s 2c 3c 4c" }, "fr"), "Le 7 de trèfle : les autres ont encore le 6 et le 5 au-dessous.");
  assert.equal(facts({ tip: "2s", reason: "spare", table: "8c 4h 6h", chosen: "7h", hand: "9h", fallen: "5h 3h 2h" }), "Onder harten 7 hebben de anderen niets meer.");
  assert.equal(facts({ ...follow, hand: "3d 3s" }), "Klaveren 7 is je laatste klaveren. Die kleur kan je daarna troeven.");
  assert.equal(facts({ ...follow, tip: "9h", chosen: "3h", table: "Kh", trump: undefined, open: [{ seat: 1, cards: cards("2h 5s") }] }), "Onder harten 3 hebben de anderen nog de 2.", "whatever Jef has to play now");
  assert.equal(facts({ ...follow, table: "8h 6h 4h", chosen: "9h", tip: "Th", reason: "win_trick" }), undefined, "one of two neighbours is as good as the other");
  const above = { ...follow, tip: "2h", reason: "leave_to_partner", chosen: "Th" };
  assert.equal(facts({ ...above, table: "8h" }), "Harten 10 gaat over harten 8 van Lowie, je maat. Er kunnen nog 4 harten over.");
  assert.equal(facts({ ...manillen, tip: "7h", reason: "leave_to_partner", chosen: "Kh", table: "8h Qh 9h" }), "Hartenheer gaat over hartendame van Maria, je maat.", "nobody plays after this");
  assert.equal(facts({ tip: "Kh", reason: "win_trick", chosen: "3d", table: "8h 4h 6h" }), "Met ruiten 3 is de slag van jou.");
});

test("a card that does the same as the tip is just as good, and the page does not set one against the other", () => {
  const kings = { tip: "Ac", reason: "go_over", chosen: "Kc", trump: "d", contract: { ...WIEZEN, declarers: [0, 1] }, table: "7c" };
  assert.deepEqual(answer("nl", kings), { title: "Goed! Die is even goed als de tip.", why: "Deze of klaverenaas, dat maakt hier niets uit.", more: "Zo ga je over klaveren 7 van Lowie. Alleen een troef kan er nog over." });
  const [english, french] = ["en", "fr"].map((language) => answer(language, kings));
  assert.deepEqual([english.title, english.why], ["Good! That is just as good as the tip.", "This one or the ace of clubs: here it makes no difference."]);
  assert.deepEqual([french.title, french.why], ["Bien ! Elle vaut la carte conseillée.", "Celle-ci ou l’as de trèfle, ici c’est pareil."]);
});

test("cards are alike when nobody can tell them apart", () => {
  const isAlike = (situation) => answer("nl", { reason: "lead_master", trump: "d", ...situation }).title.startsWith("Goed!");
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
  assert.equal(answer("nl", { ...aces, reason: "lead_master", trump: "d" }).more, "Niemand heeft nog hoger. Alleen een troef kan er nog over.");
});

test("whoever plays the tip hears which other cards are just as good", () => {
  const third = (name, language = "nl") => typed(wordsIn(language).answerTo(read(name).tip, read(name))).more;
  assert.equal(third("wiezen, with a partner"), "Alleen de 10 of de 9 kan er nog over. Harten 6 is even goed.");
  assert.equal(third("wiezen, with a partner", "en"), "Only the 10 or the 9 can still beat it. The 6 of hearts is just as good.");
  assert.equal(third("wiezen, with a partner", "fr"), "Pour battre cette carte, il ne reste que le 10 ou le 9. Le 6 de cœur convient tout aussi bien.");
  assert.equal(third("wiezen, against two"), "Hou je hoge kaarten voor een andere slag. Schoppen 3 en schoppen 4 zijn even goed.");
  assert.equal(third("a troel"), "Schoppen 4 is even goed.");
  assert.equal(third("manillen, your partner holds the trick"), "Wint je maat de slag, dan tellen die voor jullie samen.");
});

test("the page only speaks against a card with something that anybody can see, and names both cards", () => {
  const third = (situation, language = "nl") => {
    const { facts, more } = answer(language, { trump: "d", ...situation });
    return facts === undefined ? more : "";
  };
  const taking = { tip: "Qh", reason: "go_over", chosen: "7h", table: "9h" };
  assert.equal(third(taking), "Met hartendame ligt jouw kaart het hoogst, met harten 7 die van Lowie.");
  assert.equal(third({ ...taking, table: "8h 9h Jh", reason: "win_trick" }), "Met hartendame is de slag van jou, met harten 7 niet.");
  assert.equal(third({ ...taking, table: "Jh 8h", reason: "win_trick" }), "Hartendame telt 2 punten, harten 7 0.", "the trick is Maria's already");
  assert.equal(third({ ...taking, table: "9h Kh" }), "Hartendame telt 2 punten, harten 7 0.", "neither goes over the king");
  assert.equal(third({ ...taking, chosen: "Jh" }), "Hartendame telt 2 punten, hartenboer 1.", "nobody has a card between these two");
  assert.equal(third({ ...taking, tip: "Kh", chosen: "Jh" }), "Over hartenheer raken ze moeilijker dan over hartenboer.");
  assert.equal(third({ ...taking, tip: "Kh", reason: "harder_to_beat", table: "Jh 8h" }), "Hartenheer telt 3 punten, harten 7 0.", "the trick is Maria's, and the points go along");
  const points = { tip: "Jh", reason: "risk_points", chosen: "Qh", table: "9s Kh 8h" };
  assert.equal(third(points), "", "the other card brings more");
  assert.equal(third({ ...points, tip: "Qh", chosen: "Jh" }), "Hartendame telt 2 punten, hartenboer 1.");
  assert.equal(third({ ...points, reason: "give_little" }), "Hartenboer telt 1 punt, hartendame 2.");
  assert.equal(third({ ...points, reason: "give_little", tip: "Qh", chosen: "Jh" }), "", "more points do not make it better there");
  assert.equal(third({ ...points, reason: "give_little", table: "8h Jh 9h", tip: "7h", chosen: "Qh" }), "", "the queen would take the trick");
  assert.equal(third({ tip: "Ah", reason: "lead_master", chosen: "Kh", fallen: "Th" }), "Hartenaas telt 4 punten, hartenheer 3.", "nobody comes between these two");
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
    const { facts, more } = answer(language, { trump: "h", contract: WIEZEN, reason: "spare", ...situation });
    return facts === undefined ? more : "";
  };
  const trump = { tip: "2s", chosen: "4h", table: "Kc 9h" };
  assert.deepEqual(LANGUAGES.map((language) => third(trump, language)), ["Harten 4 is een troef.", "The 4 of hearts is a trump.", "Le 4 de cœur est un atout."], "the app already says that it saves a trump");
  const cheap = { ...trump, reason: "give_little" };
  assert.equal(third(cheap), "Harten 4 is een troef. Met schoppen 2 spaar je die.");
  assert.equal(third(cheap, "en"), "The 4 of hearts is a trump. With the 2 of spades you save it.");
  assert.equal(third(cheap, "fr"), "Le 4 de cœur est un atout. Avec le 2 de pique, vous le gardez.");
  assert.equal(third({ ...trump, table: "Kc" }), "", "the trump takes the trick");
  assert.equal(third({ ...trump, table: "Kc", reason: "leave_to_partner" }), "Harten 4 is een troef. Met schoppen 2 spaar je die.", "but it takes it from a partner");
  assert.equal(third({ ...trump, table: "" }), "", "a lead with a trump is not for nothing");
  assert.equal(third({ ...trump, tip: "2h" }), "Met harten 2 hou je harten 4, en die kan later nog over de 3.", "the tip is a trump too");
  const master = { tip: "2s", chosen: "Ks", table: "As", reason: "leave_to_partner" };
  assert.equal(third(master), "Schoppenheer is na deze slag de hoogste schoppen. Met schoppen 2 hou je die.");
  assert.equal(third(master, "en"), "After this trick the king of spades is the highest card in spades. With the 2 of spades you keep it.");
  assert.equal(third(master, "fr"), "Après ce pli, le roi de pique sera la plus haute carte à pique. Avec le 2 de pique, vous la gardez.");
  const queen = "Met schoppen 2 hou je schoppendame, en die kan later nog over 9 schoppen.";
  assert.equal(third({ ...master, chosen: "Qs" }), queen, "somebody has the king");
  assert.equal(third({ ...master, chosen: "Qs", hand: "Ks" }), queen, "the king is in the same hand");
  assert.equal(third({ ...master, chosen: "Qs", fallen: "Ks" }), "Schoppendame is na deze slag de hoogste schoppen. Met schoppen 2 hou je die.");
  assert.equal(third({ ...master, hand: "Qs" }), "Met schoppen 2 hou je schoppenheer, en die kan later nog over 9 schoppen.", "the queen is then the highest");
  assert.equal(third({ ...master, hand: "Js" }), "Schoppenheer is na deze slag de hoogste schoppen. Met schoppen 2 hou je die.", "somebody has the queen");
  assert.equal(third({ tip: "7s", chosen: "As", table: "Ts", contract: undefined }), "Schoppenaas is na deze slag de hoogste schoppen. Met schoppen 7 hou je die.", "in manillen the ten goes over the ace");
});

test("a card that could go over others later is not spent for nothing", () => {
  const third = (situation, language = "nl") => {
    const { facts, more } = answer(language, { trump: "d", contract: WIEZEN, reason: "spare", tip: "2h", chosen: "7h", table: "8h 4h 6h", ...situation });
    return facts === undefined ? more : "";
  };
  const kept = "Met harten 2 hou je harten 7, en die kan later nog over de 5 en de 3.";
  assert.equal(third({}), kept);
  assert.equal(third({}, "en"), "With the 2 of hearts you keep the 7 of hearts, which can still beat the 5 and the 3 later.");
  assert.equal(third({}, "fr"), "Avec le 2 de cœur, vous gardez le 7 de cœur, qui pourra encore battre le 5 et le 3.");
  assert.equal(third({ tip: "7h", chosen: "2h" }), "", "the lower one of the two");
  assert.equal(third({ tip: "3h" }), "Met harten 3 hou je harten 7, en die kan later nog over de 5 en de 2.");
  assert.equal(third({ tip: "3h", contract: undefined, chosen: "7c", table: "8h 9h Th" }), "", "nothing is under either of them");
  const shown = (names) => ({ tip: "4h", table: "Kh", trump: undefined, open: [{ seat: 1, cards: cards(names) }] });
  assert.equal(third(shown("5h 2s")), "Met harten 4 hou je harten 7, en die kan later nog over de 6, de 3 en de 2.", "Jef has to play the 5 now");
  assert.equal(third(shown("5h Th")), "Met harten 4 hou je harten 7, en die kan later nog over 4 harten.", "Jef can choose");
  assert.equal(third({ ...shown("5h 2s"), table: "Kh 8h Th" }), "Met harten 4 hou je harten 7, en die kan later nog over 4 harten.", "Jef has played");
  const partner = { reason: "leave_to_partner", chosen: "Th", contract: { ...WIEZEN, declarers: [0, 1] } };
  assert.equal(third(partner), "Met harten 2 hou je harten 10, en die kan later nog over 4 harten.", "the trick is Jef's, and nobody plays after this");
  assert.equal(third({ ...partner, table: "8h", contract: WIEZEN }), "", "with the 10 it would be harder to beat for who still has to play");
  assert.equal(third({ chosen: "Th" }), "", "the 10 would take the trick from Jef, who is not on this side");
  assert.equal(third({ reason: "go_over", tip: "2d", chosen: "7c", table: "8h" }), "", "the tip takes the trick, and the 7 does not");
  const taking = { reason: "win_trick", tip: "9h", chosen: "Kh" };
  assert.equal(third(taking), "Met harten 9 hou je hartenheer, en die kan later nog over 7 harten.", "both take the trick");
  assert.equal(third({ ...taking, contract: undefined, table: "8h 7h 8s" }), "", "in manillen the king brings points");
  const other = { tip: "2s", chosen: "7c" };
  assert.equal(third(other), "Met schoppen 2 hou je klaveren 7, en die kan later nog over 5 klaveren.", "nothing is under the 2 of spades");
  assert.equal(third({ ...other, tip: "3s" }), "", "the 3 of spades can go over a card too");
  assert.equal(third({ ...other, contract: undefined, tip: "7s", chosen: "Jc", table: "9h 8h 7h" }), "Met schoppen 7 hou je klaverenboer, en die kan later nog over de 9, de 8 en de 7.");
  assert.equal(third({ ...other, contract: undefined, tip: "7s", chosen: "Jc", table: "9h Th 7h" }), "", "the jack would be a point for a partner");
  assert.equal(third({ ...other, contract: undefined, tip: "Js", chosen: "9c", table: "Kh 8h 7h", fallen: "9s 8s 7s" }), "", "the 9 gives the others a point less");
});

test("in a miserie the last line is about staying under the others", () => {
  const third = (situation) => {
    const { facts, more } = answer("nl", { contract: MISERIE, ...situation });
    return facts === undefined ? more : "";
  };
  const defended = { ...MISERIE, declarers: [3] };
  assert.equal(third({ tip: "9h", reason: "duck", chosen: "5h", table: "Kh" }), "Met harten 9 hou je harten 5 nog, en die is later veiliger.");
  assert.equal(third({ tip: "9h", reason: "duck", chosen: "5h", table: "Kh", contract: defended }), "", "only for whoever plays the miserie");
  assert.equal(third({ tip: "9h", reason: "duck", chosen: "5h", table: "Kh", contract: { ...MISERIE, tricks: [1, 0, 0, 0] } }), "", "with a trick that miserie is lost");
  assert.equal(third({ tip: "9h", reason: "spare", chosen: "Kh", table: "Qh", contract: { ...defended, tricks: [0, 0, 0, 1] } }), "", "nobody has to leave Lowie the trick after that");
  assert.equal(third({ tip: "9h", reason: "duck", chosen: "Kh", table: "Qh" }), "Met hartenheer ligt jouw kaart het hoogst, met harten 9 die van Lowie.");
  assert.equal(third({ tip: "9h", reason: "let_them_take", chosen: "Kh", table: "Qh", contract: defended }), "Met hartenheer ligt jouw kaart het hoogst, met harten 9 die van Lowie.", "Lowie plays the miserie");
  assert.equal(third({ tip: "9h", reason: "let_them_take", chosen: "Kh", table: "Qh", contract: { ...MISERIE, declarers: [1] } }), "", "Lowie defends too");
  assert.equal(third({ tip: "Kh", reason: "let_them_take", chosen: "9h", table: "Qh" }), "", "the tip takes the trick, which is not what makes it better");
  assert.equal(third({ tip: "5h", reason: "lead_safe", chosen: "9h" }), "Met harten 5 haal je de slag minder gauw dan met harten 9.");
  const suits = { tip: "5h", reason: "lead_safe", chosen: "9c" };
  assert.equal(third(suits), "Over harten 5 kunnen nog 9 harten. Over klaveren 9 kunnen nog 5 klaveren.");
  assert.equal(third({ ...suits, chosen: "Kc" }), "Over harten 5 kunnen nog 9 harten. Over klaverenheer kan alleen nog de aas.");
  assert.equal(third({ ...suits, chosen: "Kc", fallen: "2c 3c 4c 5c 6c 7c 8c 9c Tc Jc Qc" }), "", "whoever has a club can only go over the king");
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
  const without = (language) => (({ facts, ...others }) => others)(answer(language, low));
  assert.deepEqual(without("nl"), { title: "Dat kan ook.", wouldPlay: "KrosKaart zou klaveren 4 spelen.", why: "In klaveren heb je niets hoogs te verliezen.", more: "" });
  assert.deepEqual(without("en"), { title: "That works too.", wouldPlay: "KrosKaart would play the 4 of clubs.", why: "You have nothing high to lose in clubs.", more: "" });
  assert.deepEqual(without("fr"), { title: "C’est possible aussi.", wouldPlay: "KrosKaart jouerait le 4 de trèfle.", why: "À trèfle, vous n’avez pas de haute carte à perdre.", more: "" });
  const trump = { tip: "7d", reason: "lead_trump", hand: "Ah Ks", trump: "d", contract: WIEZEN };
  assert.equal(answer("nl", { ...trump, chosen: "3c" }).why, "Wie nog troef heeft, moet er een geven. Eerst troef, dan hartenaas: wie er geen meer heeft, kan die niet aftroeven.");
  assert.match(answer("nl", { ...trump, chosen: "Ks" }).why, /dan schoppenheer: wie er geen meer heeft, kan die niet aftroeven\.$/, "the high card that was tapped, and not the one of another suit");
  const partner = answer("nl", { tip: "2h", reason: "leave_to_partner", chosen: "7h", hand: "Kh", trump: "d", contract: { ...WIEZEN, declarers: [0, 1] }, table: "8h 4h 6h" });
  assert.equal(partner.why, "De slag is al van Jef, je maat.", "what would fit any hand is left out");
  const over = answer("nl", { tip: "Kh", reason: "go_over", chosen: "9h", trump: "d", contract: WIEZEN, table: "7h" });
  assert.deepEqual(over, { title: "Tip van KrosKaart: hartenheer.", why: "Zo ga je over harten 7 van Lowie.", more: "Over hartenheer raken ze moeilijker dan over harten 9." });
});

test("every answer to every card of the examples is whole sentences, and one without a verdict has a fact", () => {
  let [answers, open] = [0, 0];
  for (const language of LANGUAGES) {
    for (const [name] of examples) {
      const hand = read(name);
      for (const each of hand.allowed) {
        const { title, facts, wouldPlay, why, more } = wordsIn(language).answerTo(each, hand);
        const isOpen = facts !== undefined;
        assert.equal(isOpen, wouldPlay !== undefined);
        for (const sentence of [title, why, ...(isOpen ? [facts, wouldPlay] : []), ...(more ? [more] : [])]) {
          assert.match(sentence, /^\p{Lu}[^%]+\.$/u, `${language} ${name}`);
          assert.doesNotMatch(sentence, /undefined|NaN/);
        }
        if (isOpen) open++;
        answers++;
      }
    }
  }
  assert.ok(answers > 100 && open > 30, `${answers} answers, ${open} without a verdict`);
});
