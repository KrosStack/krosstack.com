// Lays the hand of the link on the table at /kroskaart/. The visitor chooses a card, sees what the app would play, and can
// send the answer back. The hand stands behind the # of the link, so it never reaches the server.
import { drawCard, drawSuit } from "../kroskaart/card";
import { handIn } from "../kroskaart/code";
import { SEATS, SUITS, rankOf, suitOf, type Card, type Hand, type Seat } from "../kroskaart/hand";
import type { Language } from "../kroskaart/texts";
import { inHandOrder, isOurs } from "../kroskaart/trick";
import { wordsIn } from "../kroskaart/words";
import { showForDevice } from "./device";
import { one } from "./dom";
import { calm } from "./motion";
import { prepareShare } from "./share";

const FIGURES = import.meta.glob<string>("../kroskaart/courts/*.webp", { eager: true, query: "?url", import: "default" });
/** So many cards fit next to each other with room for a finger on each. */
const IN_A_ROW = 6;
const FLIGHT_MS = 260;

const { words, texts, nameOf, indexOf, cardName, suitName, whoPlays, situation, trumpIs, trumpFrom, othersHave, demand, rulesOf, openHand, answerTo } = wordsIn(document.documentElement.lang as Language);
const table = one(document, "[data-hand]");
const poster = one(document, "[data-poster]");

showForDevice(document);
// Another link opened in the same tab only changes what stands behind the #.
addEventListener("hashchange", () => location.reload());
const hand = handIn(location.hash);
if (hand) lay(hand);
else one(poster, "[data-no-cards]").hidden = location.hash.length < 2;
document.documentElement.classList.remove("asked");

function figureOf(card: Card): string | undefined {
  const court = "jqk"[rankOf(card) - 9];
  return court && FIGURES[`../kroskaart/courts/${"shcd"[suitOf(card)]}${court}.webp`];
}

function cardOf(tag: "button" | "div", card: Card): HTMLElement {
  const element = document.createElement(tag);
  element.className = "card";
  element.append(drawCard(card, indexOf(card), figureOf(card)));
  return element;
}

/** Sentences behind each other. A line breaks between two of them where it can. */
function write(place: string, sentences: string[]): void {
  for (const sentence of sentences) {
    const element = document.createElement("span");
    element.textContent = sentence;
    one(table, place).append(element, " ");
  }
}

function lay(hand: Hand): void {
  document.title = `${words.share_question} KrosKaart`;
  document.documentElement.dataset.game = hand.contract ? "wiezen" : "manillen";
  one(table, "[data-who]").textContent = whoPlays(hand);
  write("[data-situation]", situation(hand));
  for (const seat of SEATS) {
    const side = one(table, `[data-seat="${seat}"]`);
    side.classList.add(isOurs(seat, hand.contract) ? "ours" : "theirs");
    one(side, "b").textContent = nameOf(seat);
    const played = hand.table.find((each) => each.seat === seat);
    if (!played) continue;
    const card = cardOf("div", played.card);
    card.setAttribute("role", "img");
    card.setAttribute("aria-label", `${nameOf(seat)}: ${cardName(played.card)}`);
    one(side, ".spot").append(card);
  }
  const trump = one(table, "[data-trump]");
  const trumpName = one(trump, "[data-trump-is]");
  trumpName.textContent = hand.trump === null ? trumpIs(hand) : words.trump_word;
  if (hand.trump !== null) {
    trumpName.before(drawSuit(hand.trump));
    trumpName.setAttribute("role", "img");
    trumpName.setAttribute("aria-label", trumpIs(hand));
  }
  one(trump, "[data-trump-from]").textContent = trumpFrom(hand);
  trump.hidden = !trumpIs(hand);
  const reason = demand(hand);
  if (reason) write("[data-demand]", [reason, texts.whiteCards]);
  one(table, "[data-open]").append(...hand.open.map(({ seat, cards }) => openCards(seat, inHandOrder(cards, { contract: hand.contract, trump: null }))));
  layKnown(hand);
  layRules(hand);
  layCards(hand);
  poster.hidden = true;
  table.hidden = false;
}

/** What everybody at the table knows by now: the cards that fell, a line for each suit from high to low, and what others have. */
function layKnown(hand: Hand): void {
  const others = othersHave(hand);
  if (!hand.fallen.length && !others.length) return;
  const known = one(table, "[data-known]");
  if (!hand.fallen.length) one(known, "summary").textContent = texts.known;
  for (const suit of SUITS.keys()) {
    const cards = inHandOrder(hand.fallen, hand).filter((card) => suitOf(card) === suit);
    if (!cards.length) continue;
    const line = document.createElement("li");
    line.className = suit % 2 ? "red" : "";
    line.setAttribute("aria-label", `${suitName(suit)}: ${cards.map(indexOf).join(" ")}`);
    line.append(drawSuit(suit), cards.map(indexOf).join(" "));
    one(known, "ul").append(line);
  }
  write("[data-others]", others);
  known.hidden = false;
}

/** The game in a few words, for a friend who was sent a hand and never played it. */
function layRules(hand: Hand): void {
  const rules = one(table, "[data-rules]");
  one(rules, "summary").textContent = texts.unknownGame[hand.contract ? "wiezen" : "manillen"];
  for (const [word, meaning] of rulesOf(hand)) {
    const term = document.createElement("dt");
    term.textContent = word;
    const description = document.createElement("dd");
    description.textContent = meaning;
    one(rules, "dl").append(term, description);
  }
}

/** The hand of somebody who plays an open miserie, small and complete. */
function openCards(seat: Seat, cards: Card[]): HTMLElement {
  const part = document.createElement("div");
  const title = document.createElement("p");
  title.textContent = openHand(seat);
  const list = document.createElement("ul");
  for (const card of cards) {
    const item = document.createElement("li");
    item.className = suitOf(card) % 2 ? "red" : "";
    item.setAttribute("aria-label", cardName(card));
    item.append(indexOf(card), drawSuit(suitOf(card)));
    list.append(item);
  }
  part.append(title, list);
  return part;
}

function layCards(hand: Hand): void {
  const place = one(table, "[data-cards]");
  const cards = inHandOrder(hand.cards, hand);
  const buttons = new Map<HTMLElement, Card>();
  const inFirstRow = cards.length > IN_A_ROW ? Math.ceil(cards.length / 2) : cards.length;
  for (const part of [cards.slice(0, inFirstRow), cards.slice(inFirstRow)]) {
    if (!part.length) continue;
    const row = document.createElement("div");
    row.className = "row";
    for (const card of part) {
      const button = cardOf("button", card);
      button.setAttribute("aria-label", cardName(card));
      if (!hand.allowed.includes(card)) button.setAttribute("aria-disabled", "true");
      buttons.set(button, card);
      row.append(button);
    }
    place.append(row);
  }
  countCards(place);
  const say = one(table, "[data-say]");
  place.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>(".card");
    const card = button ? buttons.get(button) : undefined;
    if (!button || card === undefined || place.classList.contains("played")) return;
    if (button.hasAttribute("aria-disabled")) {
      say.textContent = texts.notAllowed;
      return;
    }
    place.classList.add("played");
    for (const each of buttons.keys()) (each as HTMLButtonElement).disabled = true;
    for (const [each, other] of buttons) each.classList.toggle("tip", other === hand.tip);
    play(button, card, hand);
    countCards(place);
  });
}

/** Tells every row how many cards it has, because the cards share its width. */
function countCards(place: HTMLElement): void {
  for (const row of place.querySelectorAll<HTMLElement>(".row")) row.style.setProperty("--cards", String(row.childElementCount));
}

/** Puts the chosen card on the table, and only then says what the app would play. */
function play(button: HTMLElement, card: Card, hand: Hand): void {
  const from = button.getBoundingClientRect();
  const spot = one(table, '[data-seat="0"] .spot');
  const mine = cardOf("div", card);
  mine.setAttribute("role", "img");
  mine.setAttribute("aria-label", `${nameOf(0)}: ${cardName(card)}`);
  spot.replaceChildren(mine);
  button.remove();
  if (!calm.matches) {
    const to = mine.getBoundingClientRect();
    mine.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }], { duration: FLIGHT_MS, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" });
  }
  one(table, "[data-ask]").hidden = true;
  one(table, "[data-app]").hidden = false;
  const answer = one(table, "[data-answer]");
  const { title, facts = "", wouldPlay = "", why, more } = answerTo(card, hand);
  const lines = { "[data-tip]": title, "[data-facts]": facts, "[data-would-play]": wouldPlay, "[data-why]": why, "[data-more]": more };
  for (const [place, line] of Object.entries(lines)) {
    // A line does not break between a suit and its number.
    one(answer, place).textContent = line.replace(/ (?=\d)/g, "\u00a0");
    one(answer, place).hidden = !line;
  }
  const message = texts.answer(cardName(card));
  one(answer, "[data-message]").textContent = message;
  prepareShare(one(answer, "[data-share]"), one(answer, "[data-by-hand]"), message, texts.copied);
  answer.hidden = false;
  // The card that had the focus is gone, so whoever hears the page goes on with the answer. The browser jumps there when
  // the tip is off the screen, and leaves the page where it is when it is not.
  one(answer, "[data-tip]").focus();
}
