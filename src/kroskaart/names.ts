// The words of the app in one language, and what the page calls a card, a suit and a player.
import { SUITS, TEN, rankOf, suitOf, type Card, type Seat } from "./hand.ts";
import { TEXTS, type Language } from "./texts.ts";
import WORDS from "./words.json" with { type: "json" };

type Words = (typeof WORDS)["nl"];

/** The names around the table, the same in every language. */
const PLAYERS = ["", "Jef", "Maria", "Lowie"];
/** What stands on the corner of a card, and what a card is called, for the four above the ten. */
const COURTS = ["jack", "queen", "king", "ace"] as const;

/** Fills in an Android text: %1$s is the first value and %2$d the second. */
export const fill = (text: string, ...values: (string | number)[]) => text.replace(/%(\d)\$[sd]/g, (_, place) => String(values[Number(place) - 1]));

export type Names = ReturnType<typeof namesIn>;

export function namesIn(language: Language) {
  const words: Words = WORDS[language];
  const texts = TEXTS[language];
  const nameOf = (seat: Seat) => (seat === 0 ? words.you : PLAYERS[seat]);
  /** "Jij, Maria en Lowie" */
  const joined = (names: string[]) => (names.length > 1 ? fill(words.and, names.slice(0, -1).join(", "), names[names.length - 1]) : names[0]);
  /** "de heer, de dame of de boer" */
  const either = (names: string[]) => (names.length > 1 ? texts.or(names.slice(0, -1).join(", "), names[names.length - 1]) : names[0]);
  const suitName = (which: number) => words[`suit_${SUITS[which]}`];

  const rankWord = (card: Card) => (rankOf(card) > TEN ? words[`rank_${COURTS[rankOf(card) - TEN - 1]}`] : String(rankOf(card) + 2));
  const indexOf = (card: Card) => (rankOf(card) > TEN ? words[`card_${COURTS[rankOf(card) - TEN - 1]}`] : String(rankOf(card) + 2));

  /** "ruiten 7" and "ruitendame", "the 7 of diamonds", "le 7 de carreau", as inside a sentence. */
  const cardName = (card: Card) => (language === "en" ? `the ${bareName(card)}` : bareName(card));

  /** For a sentence of the app that has the English article itself. */
  function bareName(card: Card): string {
    const of = suitName(suitOf(card));
    if (language === "nl") return rankOf(card) > TEN ? `${of}${rankWord(card)}` : `${of} ${rankWord(card)}`;
    if (language === "en") return `${rankWord(card)} of ${of}`;
    if (rankOf(card) === TEN + 4) return `l’${rankWord(card)} de ${of}`;
    return `${rankOf(card) === TEN + 2 ? "la" : "le"} ${rankWord(card)} de ${of}`;
  }

  /** "de 7", "the 7" or "le 7", on one line */
  function rankName(card: Card): string {
    if (language === "fr") return bareName(card).split(" de ")[0].replace(" ", "\u00a0");
    return `${language === "nl" ? "de" : "the"}\u00a0${rankWord(card)}`;
  }

  return { words, texts, nameOf, joined, either, suitName, indexOf, cardName, bareName, rankName };
}
