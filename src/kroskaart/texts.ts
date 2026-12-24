// What the page of KrosKaart says. The sentences about the game are the app's own (words.json, see the README), and those
// below only exist on the page. Dutch, English and French, as in the app.
import { SUITS, rankOf, suitOf, type Card, type Contract, type Hand, type Reason, type Seat } from "./hand.ts";
import WORDS from "./words.json" with { type: "json" };

export const LANGUAGES = ["nl", "en", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];
type Words = (typeof WORDS)["nl"];

export const homeOf = (language: Language) => (language === "nl" ? "/kroskaart/" : `/kroskaart/${language}/`);

interface PageTexts {
  /** As Open Graph writes it. */
  locale: string;
  title: string;
  description: string;
  chatDescription: string;
  picture: string;
  poster: string;
  posterApple: string;
  play: string;
  onlyAndroid: string;
  tap: string;
  whiteCards: string;
  notAllowed: string;
  lead: string;
  led: (name: string) => string;
  taken: (tricks: number) => string;
  /** The sender is always one of them, and the only one when the other three play. */
  against: (names: string, isAlone: boolean) => string;
  partOfTrick: string;
  sameTip: string;
  otherTip: (card: string) => string;
  /** What follows from the app's own reason, for somebody who does not see it at once. `STAYS` tells when it is true. */
  more: Record<Reason, string>;
  answer: (card: string) => string;
  send: string;
  sendTo: string;
  copied: string;
  byHand: string;
  noCards: string;
  noScript: string;
}

export const TEXTS: Record<Language, PageTexts> = {
  nl: {
    locale: "nl_BE",
    title: "KrosKaart: manillen en wiezen",
    description: "Manillen met een maat, wiezen samen of alleen. Tegen de computer, ook zonder internet. Gratis voor Android.",
    chatDescription: "Tik op je kaart en zie wat KrosKaart zou spelen.",
    picture: "Manillen op geel met een vrouw, wiezen op blauw met een heer",
    poster: "Speel tegen de computer, ook zonder internet.",
    posterApple: "Alleen voor Android, niet voor iPhone. Kreeg je een vraag? Antwoord gewoon in de chat.",
    play: "Gratis op Google Play",
    onlyAndroid: "Alleen voor Android",
    tap: "Tik op de kaart die jij zou spelen.",
    whiteCards: "Alleen de witte mogen.",
    notAllowed: "Die kaart mag hier niet.",
    lead: "Jij komt uit.",
    led: (name) => `${name} kwam uit.`,
    taken: (tricks) => `Al gehaald: ${tricks}.`,
    against: (names, isAlone) => `${names} ${isAlone ? "speelt" : "spelen"} tegen.`,
    partOfTrick: "Op tafel",
    sameTip: "Goed! Dat is ook de tip van KrosKaart.",
    otherTip: (card) => `Tip van KrosKaart: ${card}.`,
    more: {
      lead_master: "Die slag haal je bijna zeker.",
      lead_trump: "Daarna kunnen ze je hoge kaarten niet meer aftroeven.",
      lead_low: "Je beste kaarten hou je voor later.",
      lead_high: "Wat je dan nog hebt, is meer waard.",
      win_trick: "Na jou speelt niemand meer.",
      go_over: "Wie na jou komt, moet nog hoger.",
      feed_partner: "Die tellen voor jullie samen.",
      leave_to_partner: "Hou je hoge kaarten voor een andere slag.",
      give_little: "Je beste kaarten hou je voor later.",
      duck: "In een miserie mag je er geen halen.",
      cannot_duck: "",
      let_them_take: "Eén slag, en hun miserie is verloren.",
      shed_high: "Later zit die misschien in de weg.",
      risk_points: "Wint je maat de slag, dan tellen die voor jullie samen.",
      cheapest: "Elke andere kaart die je mag spelen, is minstens evenveel punten waard.",
      spare: "",
      no_choice: "Dit is de enige kaart die je mag spelen.",
      save_high: "Daar win je later misschien een slag mee.",
      lead_safe: "Dan neemt iemand anders waarschijnlijk de slag.",
    },
    answer: (card) => `Ik zou ${card} spelen.`,
    send: "Stuur je antwoord terug",
    sendTo: "Alleen deze zin. Je kiest zelf naar wie.",
    copied: "Gekopieerd, plak het in je chat",
    byHand: "Delen lukt niet in deze browser. Kopieer dit:",
    noCards: "In deze link staan geen kaarten. Vraag hem nog eens.",
    noScript: "Zonder JavaScript kan deze pagina je kaarten niet tonen.",
  },
  en: {
    locale: "en_GB",
    title: "KrosKaart: Manille and Whist",
    description: "Manille with a partner, Whist together or alone. Against the computer, also without internet. Free for Android.",
    chatDescription: "Tap your card and see what KrosKaart would play.",
    picture: "Manille on yellow with a queen, Whist on blue with a king",
    poster: "Play against the computer, also without internet.",
    posterApple: "Only for Android, not for iPhone. Did you get a question? Just answer it in the chat.",
    play: "Free on Google Play",
    onlyAndroid: "Only for Android",
    tap: "Tap the card you would play.",
    whiteCards: "Only the white ones are allowed.",
    notAllowed: "You cannot play that card here.",
    lead: "You lead.",
    led: (name) => `${name} led.`,
    taken: (tricks) => `Taken so far: ${tricks}.`,
    against: (names) => `${names} defend.`,
    partOfTrick: "On the table",
    sameTip: "Good! That is KrosKaart’s tip too.",
    otherTip: (card) => `KrosKaart’s tip: ${card}.`,
    more: {
      lead_master: "That trick is almost certainly yours.",
      lead_trump: "After that they cannot trump your high cards.",
      lead_low: "You keep your best cards for later.",
      lead_high: "What you have left is then worth more.",
      win_trick: "Nobody plays after you.",
      go_over: "Whoever comes after you has to go higher.",
      feed_partner: "They count for both of you.",
      leave_to_partner: "Keep your high cards for another trick.",
      give_little: "You keep your best cards for later.",
      duck: "In a misère you may not take any.",
      cannot_duck: "",
      let_them_take: "One trick, and their misère is lost.",
      shed_high: "It may be in your way later.",
      risk_points: "If your partner wins the trick, they count for both of you.",
      cheapest: "The other cards you may play are worth at least as many points.",
      spare: "",
      no_choice: "It is the only card you may play.",
      save_high: "They may win you a trick later.",
      lead_safe: "Someone else will then probably take the trick.",
    },
    answer: (card) => `I would play ${card}.`,
    send: "Send your answer back",
    sendTo: "Only this sentence. You choose who gets it.",
    copied: "Copied, paste it in your chat",
    byHand: "This browser cannot share. Copy this:",
    noCards: "There are no cards in this link. Ask for it again.",
    noScript: "Without JavaScript this page cannot show your cards.",
  },
  fr: {
    locale: "fr_BE",
    title: "KrosKaart\u00a0: manille et whist",
    description: "La manille avec un partenaire, le whist à deux ou seul. Contre l’ordinateur, même sans internet. Gratuit pour Android.",
    chatDescription: "Touchez votre carte et voyez ce que KrosKaart jouerait.",
    picture: "La manille sur fond jaune avec une dame, le whist sur fond bleu avec un roi",
    poster: "Jouez contre l’ordinateur, même sans internet.",
    posterApple: "Seulement pour Android, pas pour iPhone. On vous a posé une question\u00a0? Répondez dans la discussion.",
    play: "Gratuit sur Google Play",
    onlyAndroid: "Seulement pour Android",
    tap: "Touchez la carte que vous joueriez.",
    whiteCards: "Seules les blanches sont permises.",
    notAllowed: "Cette carte n’est pas permise ici.",
    lead: "À vous d’entamer.",
    led: (name) => `${name} a entamé.`,
    taken: (tricks) => `Déjà faits\u00a0: ${tricks}.`,
    against: (names) => `${names} défendez.`,
    partOfTrick: "Sur la table",
    sameTip: "Bien\u00a0! C’est aussi le conseil de KrosKaart.",
    otherTip: (card) => `Conseil de KrosKaart\u00a0: ${card}.`,
    more: {
      lead_master: "Ce pli est presque sûrement à vous.",
      lead_trump: "Ensuite, ils ne pourront plus couper vos fortes cartes.",
      lead_low: "Vous gardez vos meilleures cartes pour plus tard.",
      lead_high: "Ce qu’il vous reste vaudra plus.",
      win_trick: "Personne ne joue après vous.",
      go_over: "Les suivants devront monter plus haut.",
      feed_partner: "Ils comptent pour vous deux.",
      leave_to_partner: "Gardez vos fortes cartes pour un autre pli.",
      give_little: "Vous gardez vos meilleures cartes pour plus tard.",
      duck: "En misère, il ne faut faire aucun pli.",
      cannot_duck: "",
      let_them_take: "Un seul pli, et leur misère est perdue.",
      shed_high: "Plus tard, elle pourrait vous gêner.",
      risk_points: "Si votre partenaire gagne le pli, ils comptent pour vous deux.",
      cheapest: "Les autres cartes permises valent au moins autant de points.",
      spare: "",
      no_choice: "C’est la seule carte permise.",
      save_high: "Elles vous feront peut-être gagner un pli plus tard.",
      lead_safe: "Quelqu’un d’autre prendra alors sans doute le pli.",
    },
    answer: (card) => `Je jouerais ${card}.`,
    send: "Renvoyer votre réponse",
    sendTo: "Seulement cette phrase. Vous choisissez à qui.",
    copied: "Copié, collez-le dans votre discussion",
    byHand: "Ce navigateur ne peut pas partager. Copiez ceci\u00a0:",
    noCards: "Il n’y a pas de cartes dans ce lien. Redemandez-le.",
    noScript: "Sans JavaScript, cette page ne peut pas montrer vos cartes.",
  },
};

/** Fills in an Android text: %1$s is the first value and %2$d the second. */
const fill = (text: string, ...values: (string | number)[]) => text.replace(/%(\d)\$[sd]/g, (_, place) => String(values[Number(place) - 1]));
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The names around the table, the same in every language. */
const PLAYERS = ["", "Jef", "Maria", "Lowie"];
export const SEATS: Seat[] = [0, 1, 2, 3];
/** What stands on the corner of a card, and what a card is called, for the four above the ten. */
const COURTS = ["jack", "queen", "king", "ace"] as const;
const TEN = 8;
const QUEEN = 10;

type Game = Pick<Hand, "contract" | "trump">;
/** In manillen the ten goes over the ace. */
const strength = (card: Card, { contract }: Game) => (!contract && rankOf(card) === TEN ? TEN + 5 : rankOf(card));
/** A jack or higher in wiezen, as the app has it. In manillen the king, the ace and the ten. */
const isHigh = (card: Card, game: Game) => strength(card, game) > (game.contract ? TEN : QUEEN);

/** What the page adds to these reasons is about a card that stays in the hand, and this is that card. */
const STAYS: Partial<Record<Reason, (card: Card, hand: Hand) => boolean>> = {
  lead_trump: (card, hand) => suitOf(card) !== hand.trump && isHigh(card, hand),
  lead_low: (card, hand) => strength(card, hand) > strength(hand.tip, hand),
  lead_high: (card, hand) => suitOf(card) === suitOf(hand.tip),
  leave_to_partner: (card, hand) => isHigh(card, hand) && strength(card, hand) > strength(hand.tip, hand),
  give_little: (card, hand) => strength(card, hand) > strength(hand.tip, hand),
  shed_high: () => true,
};

/** Everything about a hand that takes the app's words in one language. */
export function wordsIn(language: Language) {
  const words: Words = WORDS[language];
  const texts = TEXTS[language];
  const nameOf = (seat: Seat) => (seat === 0 ? words.you : PLAYERS[seat]);
  /** "Jij, Maria en Lowie" */
  const joined = (names: string[]) => (names.length > 1 ? fill(words.and, names.slice(0, -1).join(", "), names[names.length - 1]) : names[0]);
  const suit = (which: number) => words[`suit_${SUITS[which]}`];

  const indexOf = (card: Card) => (rankOf(card) > TEN ? words[`card_${COURTS[rankOf(card) - TEN - 1]}`] : String(rankOf(card) + 2));

  /** "ruiten 7" and "ruitendame", "the 7 of diamonds", "le 7 de carreau", as inside a sentence. */
  const cardName = (card: Card) => (language === "en" ? `the ${bareName(card)}` : bareName(card));

  /** For a sentence of the app that has the English article itself. */
  function bareName(card: Card): string {
    const rank = rankOf(card) > TEN ? words[`rank_${COURTS[rankOf(card) - TEN - 1]}`] : String(rankOf(card) + 2);
    const of = suit(suitOf(card));
    if (language === "nl") return rankOf(card) > TEN ? `${of}${rank}` : `${of} ${rank}`;
    if (language === "en") return `${rank} of ${of}`;
    if (rankOf(card) === TEN + 4) return `l’${rank} de ${of}`;
    return `${rankOf(card) === TEN + 2 ? "la" : "le"} ${rank} de ${of}`;
  }

  /** Who plays for what, and how far they are. */
  function whoPlays({ contract, cards }: Hand): string {
    if (!contract) return words.picture_teams;
    const me = contract.declarers.includes(0);
    const others = contract.declarers.filter((seat) => seat !== 0).map(nameOf);
    const named = `${fill(contractWords(contract, me), ...(others.length ? [joined(others)] : []), contract.target)}.`;
    // The app writes "Jij en Jef en Lowie", because it expects one other.
    const play = me && others.length > 1 ? named.replace(fill(words.and, words.you, joined(others)), joined([words.you, ...others])) : named;
    const taken = contract.declarers.reduce<number>((sum, seat) => sum + contract.tricks[seat], 0);
    return contract.target === 0 || cards.length === 13 ? play : `${play} ${texts.taken(taken)}`;
  }

  function contractWords({ type, declarers }: Contract, me: boolean): string {
    if (type !== "miserie" && type !== "open_miserie") return words[me ? `contract_${type}_you` as const : `contract_${type}` as const];
    const many = declarers.length > 1;
    return words[`contract_${type}_${me ? (many ? "many_you" : "you") : many ? "many" : "one"}`];
  }

  /** What else somebody has to know before they can choose a card. */
  function situation({ trump, points, contract, table }: Hand): string {
    const parts: string[] = [];
    if (contract && !contract.declarers.includes(0)) {
      const defenders = SEATS.filter((seat) => !contract.declarers.includes(seat)).map(nameOf);
      parts.push(texts.against(joined(defenders), defenders.length === 1));
    }
    // A suit that is trump stands on the table. In a miserie there is none, which goes without saying.
    if (!contract && trump === null) parts.push(`${words.no_trump}.`);
    if (points && points[0] + points[1] > 0) parts.push(fill(words.share_deal_points, ...points));
    parts.push(table.length ? texts.led(nameOf(table[0].seat)) : texts.lead);
    return parts.join(" ");
  }

  const trumpIs = (trump: number) => capital(fill(words.trump_is, suit(trump)));

  /** Why some cards are not allowed, in the words that the app has above the hand. Nothing when all of them are. */
  function demand({ cards, allowed, table, trump }: Hand): string {
    if (allowed.length === cards.length) return "";
    if (!table.length) return `${fill(words.ask_lead_with, bareName(allowed[0]))}.`;
    const led = suitOf(table[0].card);
    const held = (which: number | null) => cards.filter((card) => suitOf(card) === which).length;
    if (held(led)) return `${fill(allowed.length < held(led) ? words.ask_higher : words.ask_follow, suit(led))}.`;
    if (!allowed.some((card) => suitOf(card) === trump)) return `${words.ask_discard}.`;
    return `${allowed.length < held(trump) ? words.ask_trump_higher : words.ask_trump}.`;
  }

  /** The app's reason for the tip, and what the page adds to it when that is true for this hand. */
  function why(hand: Hand): readonly [string, string] {
    const stays = STAYS[hand.reason];
    const isTrue = !stays || hand.cards.some((card) => card !== hand.tip && stays(card, hand));
    return [words[`why_${hand.reason}`], isTrue ? texts.more[hand.reason] : ""];
  }

  return { words, texts, nameOf, indexOf, cardName, whoPlays, situation, trumpIs, demand, why, openHand: (seat: Seat) => fill(words.open_hand, nameOf(seat)) };
}

/** Whether a seat is on the side of whoever sent the hand. */
export function isOurs(seat: Seat, contract?: Contract): boolean {
  if (!contract) return seat % 2 === 0;
  // In a miserie everybody who says it plays for themselves.
  if (contract.target === 0 && contract.declarers.includes(0)) return seat === 0;
  return contract.declarers.includes(seat) === contract.declarers.includes(0);
}

/** The cards from left to right as the app holds them: trump first in wiezen, and the ten on top in manillen. */
export function inHandOrder(cards: readonly Card[], game: Game): Card[] {
  const place = (card: Card) => (game.contract && suitOf(card) === game.trump ? -1 : suitOf(card));
  return [...cards].sort((a, b) => place(a) - place(b) || strength(b, game) - strength(a, game));
}
