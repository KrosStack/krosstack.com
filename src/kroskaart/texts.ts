// What the page of KrosKaart says. The sentences about the game are the app's own (words.json, see the README), and those
// below only exist on the page. Dutch, English and French, as in the app.
import { SEATS, SUITS, TEN, mayHave, pointsOf, rankOf, stillWith, suitOf, tricksBefore, type Card, type Contract, type Hand, type Reason, type Seat } from "./hand.ts";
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
  /** Only for the page: two of three readers took the app's line without the word points for the score of the game. */
  score: (ours: number, theirs: number) => string;
  /** Under a hand, next to the way to the store. */
  fromApp: string;
  askYourself: string;
  play: string;
  onlyAndroid: string;
  tap: string;
  whiteCards: string;
  notAllowed: string;
  lead: (trick: number) => string;
  led: (trick: number, name: string) => string;
  /** Next to the trump suit: where it comes from. */
  chosenBy: (name: string, isYou: boolean) => string;
  turnedBy: (name: string, rank: string) => string;
  fourthAce: (name: string) => string;
  fourAces: (name: string) => string;
  /** What fell in the tricks before this one, and who can no longer follow. */
  fallen: string;
  /** The same in the first trick, when nothing has fallen. */
  known: string;
  missing: (name: string, suits: string[]) => string;
  still: (name: string, cards: string) => string;
  taken: (tricks: number) => string;
  /** The sender is always one of them, and the only one when the other three play. */
  against: (names: string, isAlone: boolean) => string;
  partOfTrick: string;
  sameTip: string;
  otherTip: (card: string) => string;
  /** For a card that does just the same as the tip. */
  asGood: string;
  noDifference: (tip: string) => string;
  /** For a card that does about as well, on two lines. */
  alsoFine: (tip: string) => string;
  /** Instead of what follows from going over, when nobody can do that any more. */
  /** Instead of what `more` says, when nobody can go over the card. */
  unbeatable: Partial<Record<Reason, string>>;
  /** Under the tip itself: the other cards that do just the same. */
  equals: (cards: string, isOne: boolean) => string;
  /** What tells the tip from the chosen card. Readers only understood a tip when a line named both. */
  wins: (tip: string, card: string) => string;
  highest: (card: string, other: string, whose: string) => string;
  drawsTrumps: (tip: string, card: string) => string;
  master: (tip: string, card: string) => string;
  points: (tip: string, tipPoints: number, card: string, cardPoints: number) => string;
  keeps: (tip: string, card: string) => string;
  harderToBeat: (tip: string, card: string) => string;
  /** For a miserie, where a trick is bad and everybody wants to be left with low cards. */
  winsLess: (tip: string, card: string) => string;
  betterGone: (tip: string, card: string) => string;
  saferLater: (tip: string, card: string) => string;
  /** For when the cards themselves do not tell. */
  littleDifference: (tip: string, card: string) => string;
  didBetter: (tip: string, card: string) => string;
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
    score: (ours, theirs) => `Punten deze gift: wij\u00a0${ours}, zij\u00a0${theirs}.`,
    fromApp: "Deze kaarten komen uit KrosKaart.",
    askYourself: "Zo’n vraag sturen doe je vanuit de app.",
    play: "Gratis op Google Play",
    onlyAndroid: "Alleen voor Android",
    tap: "Tik op de kaart die jij zou spelen.",
    whiteCards: "Alleen de witte mogen.",
    notAllowed: "Die kaart mag hier niet.",
    lead: (trick) => `Slag ${trick}: jij komt uit.`,
    led: (trick, name) => `Slag ${trick}: ${name} kwam uit.`,
    chosenBy: (name) => `${name} koos`,
    turnedBy: (name, rank) => `${name} draaide ${rank}`,
    fourthAce: (name) => `aas bij ${name}`,
    fourAces: (name) => `4 azen bij ${name}`,
    fallen: "Zie wat al gevallen is",
    known: "Zie wat je van de anderen weet",
    missing: (name, suits) => `${name} heeft geen ${suits.join(" of ")} meer.`,
    still: (name, cards) => `${name} heeft ${cards} nog.`,
    taken: (tricks) => `Al gehaald: ${tricks}.`,
    against: (names, isAlone) => `${names} ${isAlone ? "speelt" : "spelen"} tegen.`,
    partOfTrick: "Op tafel",
    sameTip: "Goed! Dat is ook de tip van KrosKaart.",
    otherTip: (card) => `Tip van KrosKaart: ${card}.`,
    asGood: "Goed! Die is even goed als de tip.",
    noDifference: (tip) => `Deze of ${tip}, dat maakt hier niets uit.`,
    alsoFine: (tip) => `Dat kan ook.\nDe tip is ${tip}.`,
    keeps: (tip, card) => `Met ${tip} hou je ${card} nog.`,
    harderToBeat: (tip, card) => `Over ${tip} raken ze moeilijker dan over ${card}.`,
    unbeatable: { go_over: "Daar kan niemand nog over.", lead_master: "Die slag is zeker van jou." },
    saferLater: (tip, card) => `Met ${tip} hou je ${card} nog, en die is later veiliger.`,
    winsLess: (tip, card) => `Met ${tip} haal je de slag minder gauw dan met ${card}.`,
    littleDifference: (tip, card) => `Tussen ${tip} en ${card} scheelt het hier weinig.`,
    didBetter: (tip, card) => `Met ${tip} loopt het gemiddeld beter af dan met ${card}.`,
    equals: (cards, isOne) => `${capital(cards)} ${isOne ? "is" : "zijn"} even goed.`,
    wins: (tip, card) => `Met ${tip} is de slag van jou, met ${card} niet.`,
    highest: (card, other, whose) => `Met ${card} ligt jouw kaart het hoogst, met ${other} die van ${whose}.`,
    drawsTrumps: (tip, card) => `Met ${tip} vraag je troef, met ${card} niet.`,
    master: (tip, card) => `Hoger dan ${tip} heeft niemand nog, hoger dan ${card} wel.`,
    points: (tip, tipPoints, card, cardPoints) => `${capital(tip)} telt ${tipPoints}\u00a0${tipPoints === 1 ? "punt" : "punten"}, ${card} ${cardPoints}.`,
    betterGone: (tip, card) => `${capital(tip)} is hoger dan ${card}, dus die ben je liever kwijt.`,
    more: {
      lead_master: "Alleen een troef kan er nog over.",
      lead_trump: "Hoe minder troeven ze hebben, hoe veiliger je hoge kaarten.",
      lead_low: "",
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
      partner_to_come: "Wint je maat de slag, dan tellen die voor jullie samen.",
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
    score: (ours, theirs) => `Points this deal: us\u00a0${ours}, them\u00a0${theirs}.`,
    fromApp: "These cards come from KrosKaart.",
    askYourself: "You send a question like this from the app.",
    play: "Free on Google Play",
    onlyAndroid: "Only for Android",
    tap: "Tap the card you would play.",
    whiteCards: "Only the white ones are allowed.",
    notAllowed: "You cannot play that card here.",
    lead: (trick) => `Trick ${trick}: you lead.`,
    led: (trick, name) => `Trick ${trick}: ${name} led.`,
    chosenBy: (name) => `${name} chose`,
    turnedBy: (name, rank) => `${name} turned ${rank}`,
    fourthAce: (name) => `ace with ${name}`,
    fourAces: (name) => `4 aces with ${name}`,
    fallen: "See what has been played",
    known: "See what you know of the others",
    missing: (name, suits) => `${name} has no ${suits.join(" or ")} left.`,
    still: (name, cards) => `${name} still has ${cards}.`,
    taken: (tricks) => `Taken so far: ${tricks}.`,
    against: (names) => `${names} defend.`,
    partOfTrick: "On the table",
    sameTip: "Good! That is KrosKaart’s tip too.",
    otherTip: (card) => `KrosKaart’s tip: ${card}.`,
    asGood: "Good! That is just as good as the tip.",
    noDifference: (tip) => `This one or ${tip}: here it makes no difference.`,
    alsoFine: (tip) => `That works too.\nThe tip is ${tip}.`,
    keeps: (tip, card) => `With ${tip} you still have ${card}.`,
    harderToBeat: (tip, card) => `${capital(tip)} is harder to beat than ${card}.`,
    unbeatable: { go_over: "Nobody can beat that any more.", lead_master: "That trick is certainly yours." },
    saferLater: (tip, card) => `With ${tip} you still have ${card}, which is safer later on.`,
    winsLess: (tip, card) => `${capital(tip)} is less likely to take the trick than ${card}.`,
    littleDifference: (tip, card) => `Here there is little between ${tip} and ${card}.`,
    didBetter: (tip, card) => `On average, ${tip} works out better than ${card}.`,
    equals: (cards, isOne) => `${capital(cards)} ${isOne ? "is" : "are"} just as good.`,
    wins: (tip, card) => `With ${tip} the trick is yours, with ${card} it is not.`,
    highest: (card, other, whose) => `With ${card} your card is the highest, with ${other} it is ${whose}’s.`,
    drawsTrumps: (tip, card) => `With ${tip} you lead trumps, with ${card} you don’t.`,
    master: (tip, card) => `Nobody has a higher card than ${tip} left, but somebody does have one above ${card}.`,
    points: (tip, tipPoints, card, cardPoints) => `${capital(tip)} counts ${tipPoints}\u00a0${tipPoints === 1 ? "point" : "points"}, ${card} ${cardPoints}.`,
    betterGone: (tip, card) => `${capital(tip)} is higher than ${card}, so you would rather be rid of it.`,
    more: {
      lead_master: "Only a trump can still beat it.",
      lead_trump: "The fewer trumps they have, the safer your high cards.",
      lead_low: "",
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
      partner_to_come: "If your partner wins the trick, they count for both of you.",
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
    score: (ours, theirs) => `Points de la donne\u00a0: nous\u00a0${ours}, eux\u00a0${theirs}.`,
    fromApp: "Ces cartes viennent de KrosKaart.",
    askYourself: "On envoie une question comme celle-ci depuis l’appli.",
    play: "Gratuit sur Google Play",
    onlyAndroid: "Seulement pour Android",
    tap: "Touchez la carte que vous joueriez.",
    whiteCards: "Seules les blanches sont permises.",
    notAllowed: "Cette carte n’est pas permise ici.",
    lead: (trick) => `Pli\u00a0${trick}\u00a0: à vous d’entamer.`,
    led: (trick, name) => `Pli\u00a0${trick}\u00a0: ${name} a entamé.`,
    chosenBy: (name, isYou) => (isYou ? "votre choix" : `choix de ${name}`),
    turnedBy: (name, rank) => `retourne de ${name}\u00a0: ${rank}`,
    fourthAce: (name) => `as chez ${name}`,
    fourAces: (name) => `4 as chez ${name}`,
    fallen: "Voir les cartes déjà jouées",
    known: "Voir ce qu’on sait des autres",
    missing: (name, suits) => `${name} n’a plus de ${suits.join(" ni de ")}.`,
    still: (name, cards) => `${name} a encore ${cards}.`,
    taken: (tricks) => `Déjà faits\u00a0: ${tricks}.`,
    against: (names) => `${names} défendez.`,
    partOfTrick: "Sur la table",
    sameTip: "Bien\u00a0! C’est aussi le conseil de KrosKaart.",
    otherTip: (card) => `Conseil de KrosKaart\u00a0: ${card}.`,
    asGood: "Bien\u00a0! Elle vaut la carte conseillée.",
    noDifference: (tip) => `Celle-ci ou ${tip}, ici c’est pareil.`,
    alsoFine: (tip) => `C’est possible aussi.\nLe conseil\u00a0: ${tip}.`,
    keeps: (tip, card) => `Avec ${tip}, vous gardez ${card}.`,
    harderToBeat: (tip, card) => `${capital(tip)} est plus difficile à battre que ${card}.`,
    unbeatable: { go_over: "Plus personne ne peut la battre.", lead_master: "Ce pli est à vous, c’est sûr." },
    saferLater: (tip, card) => `Avec ${tip}, vous gardez ${card}, qui risque moins par la suite.`,
    winsLess: (tip, card) => `Avec ${tip}, vous risquez moins de prendre le pli qu’avec ${card}.`,
    littleDifference: (tip, card) => `Entre ${tip} et ${card}, la différence est petite ici.`,
    didBetter: (tip, card) => `En moyenne, ${tip} réussit mieux que ${card}.`,
    equals: (cards, isOne) => `${capital(cards)} ${isOne ? "convient" : "conviennent"} tout aussi bien.`,
    wins: (tip, card) => `Avec ${tip}, le pli est à vous, avec ${card} non.`,
    highest: (card, other, whose) => `Avec ${card}, votre carte est la plus haute, avec ${other}, c’est celle de ${whose}.`,
    drawsTrumps: (tip, card) => `Avec ${tip}, vous jouez atout, avec ${card} non.`,
    master: (tip, card) => `Personne n’a plus haut que ${tip}, mais bien plus haut que ${card}.`,
    points: (tip, tipPoints, card, cardPoints) => `${capital(tip)} compte ${tipPoints}\u00a0${tipPoints > 1 ? "points" : "point"}, ${card} ${cardPoints}.`,
    betterGone: (tip, card) => `Entre ${tip} et ${card}, mieux vaut garder la plus petite carte.`,
    more: {
      lead_master: "Seul un atout peut encore la battre.",
      lead_trump: "Moins ils ont d’atouts, moins vos fortes cartes risquent d’être coupées.",
      lead_low: "",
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
      partner_to_come: "Si votre partenaire gagne le pli, ils comptent pour vous deux.",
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
const MARIA = 2;
/** What stands on the corner of a card, and what a card is called, for the four above the ten. */
const COURTS = ["jack", "queen", "king", "ace"] as const;
const QUEEN = 10;

type Game = Pick<Hand, "contract" | "trump">;
/** In manillen the ten goes over the ace. */
const strength = (card: Card, { contract }: Game) => (!contract && rankOf(card) === TEN ? TEN + 5 : rankOf(card));
/** A jack or higher in wiezen, as the app has it. In manillen the king, the ace and the ten. */
const isHigh = (card: Card, game: Game) => strength(card, game) > (game.contract ? TEN : QUEEN);

/** Whether a card is worth holding on to more than another. In wiezen that only matters for a trump or a jack and up. */
function isWorthMore(card: Card, other: Card, game: Game): boolean {
  const isTrump = suitOf(card) === game.trump;
  if (isTrump !== (suitOf(other) === game.trump)) return isTrump;
  if (suitOf(card) === suitOf(other)) return strength(card, game) > strength(other, game);
  return game.contract ? isHigh(card, game) && strength(card, game) > strength(other, game) : pointsOf(card) > pointsOf(other);
}
/** Whether a card goes over another one that lies on the table. */
const beats = (card: Card, other: Card, game: Game) =>
  suitOf(card) === suitOf(other) ? strength(card, game) > strength(other, game) : suitOf(card) === game.trump;
/** The highest card on the table, and who played it. */
const highestOf = (hand: Hand) => hand.table.reduce((best, each) => (beats(each.card, best.card, hand) ? each : best));
/** What may still come after the sender in this trick. */
const toCome = (hand: Hand) => SEATS.slice(1, SEATS.length - hand.table.length).flatMap((seat) => mayHave(seat, hand));
const canBeBeaten = (card: Card, hand: Hand) => toCome(hand).some((other) => beats(other, card, hand));
/** Whether everybody can see that an open hand has to go over a card, because all that it has of that suit is higher. */
const isOpenlyBeaten = (card: Card, hand: Hand) =>
  hand.open.some(({ seat, cards }) => {
    const following = cards.filter((other) => suitOf(other) === suitOf(card));
    return seat < SEATS.length - hand.table.length && following.length > 0 && following.every((other) => beats(other, card, hand));
  });

/** In these contracts the last card that was dealt makes trump. In the others the player chooses it. */
const IS_TURNED: readonly Contract["type"][] = ["together", "alone", "solo_slim"];
const isTrumpTurned = ({ type }: Contract, turned: Card, trump: number | null) => IS_TURNED.includes(type) && suitOf(turned) === trump;

/** With these the points of the card are for the side of whoever plays it, or may well be. */
const GAINS: readonly Reason[] = ["win_trick", "go_over", "feed_partner", "risk_points", "partner_to_come"];
/** With these they are for the other side. */
const GIVES: readonly Reason[] = ["give_little", "cheapest"];
/** With these a miserie is helped when a high card goes. */
const SHEDS: readonly Reason[] = ["shed_high", "spare", "duck"];

/** What the page adds to these reasons is about a card that stays in the hand, and this is that card. */
const STAYS: Partial<Record<Reason, (card: Card, hand: Hand) => boolean>> = {
  lead_trump: (card, hand) => suitOf(card) !== hand.trump && isHigh(card, hand),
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
    if (type === "alone" && declarers[0] === MARIA) return words.contract_alone_she;
    if (type !== "miserie" && type !== "open_miserie") return words[me ? `contract_${type}_you` as const : `contract_${type}` as const];
    const many = declarers.length > 1;
    return words[`contract_${type}_${me ? (many ? "many_you" : "you") : many ? "many" : "one"}`];
  }

  /** What else somebody has to know before they can choose a card, sentence by sentence. */
  function situation(hand: Hand): string[] {
    const { points, contract, table } = hand;
    const parts: string[] = [];
    if (contract && !contract.declarers.includes(0)) {
      const defenders = SEATS.filter((seat) => !contract.declarers.includes(seat)).map(nameOf);
      parts.push(texts.against(joined(defenders), defenders.length === 1));
    }
    if (points && points[0] + points[1] > 0) parts.push(texts.score(...points));
    const trick = tricksBefore(hand) + 1;
    parts.push(table.length ? texts.led(trick, nameOf(table[0].seat)) : texts.lead(trick));
    return parts;
  }

  /** "Klaveren troef", or that there is none. In a miserie that goes without saying. */
  const trumpIs = ({ trump, contract }: Hand) => (trump !== null ? capital(fill(words.trump_is, suit(trump))) : contract ? "" : words.no_trump);

  /** Where trump comes from, as everybody at the table saw. */
  function trumpFrom({ trump, contract, dealer, turned }: Hand): string {
    const chosenBy = (seat: Seat) => texts.chosenBy(nameOf(seat), seat === 0);
    if (!contract) return chosenBy(dealer);
    const { type, declarers, target, caller } = contract;
    if (target === 0) return "";
    // The fourth ace makes trump. Whoever has all four plays with the highest heart, for one trick more.
    if (type === "troel") return target > 8 ? texts.fourAces(nameOf(caller!)) : texts.fourthAce(nameOf(declarers.find((seat) => seat !== caller)!));
    return isTrumpTurned(contract, turned!, trump) ? texts.turnedBy(nameOf(dealer), rankName(turned!)) : chosenBy(declarers[0]);
  }

  /** "de 7", "the 7" or "le 7", on one line */
  function rankName(card: Card): string {
    if (language === "fr") return bareName(card).split(" de ")[0].replace(" ", "\u00a0");
    const rank = rankOf(card) > TEN ? words[`rank_${COURTS[rankOf(card) - TEN - 1]}`] : String(rankOf(card) + 2);
    return `${language === "nl" ? "de" : "the"}\u00a0${rank}`;
  }

  /** What everybody knows about the cards of the others: who can no longer follow, and who still has a card that they showed. */
  function othersHave(hand: Hand): string[] {
    const missing = hand.missing.map(({ seat, suits }) => texts.missing(nameOf(seat), suits.map(suit)));
    // In the first trick the sign of trump already tells who turned it.
    const isTold = (card: Card) => !hand.fallen.length && card === hand.turned && isTrumpTurned(hand.contract!, card, hand.trump);
    const still = SEATS.slice(1).map((seat) => ({ seat, cards: stillWith(seat, hand).filter((card) => !isTold(card)) })).filter(({ cards }) => cards.length);
    return [...missing, ...still.map(({ seat, cards }) => texts.still(nameOf(seat), joined(cards.map(cardName))))];
  }

  /** Why some cards are not allowed, in the words that the app has above the hand. Nothing when all of them are. */
  function demand({ cards, allowed: plays, table, trump }: Hand): string {
    const allowed = [...plays.keys()];
    if (allowed.length === cards.length) return "";
    if (!table.length) return `${fill(words.ask_lead_with, bareName(allowed[0]))}.`;
    const led = suitOf(table[0].card);
    const held = (which: number | null) => cards.filter((card) => suitOf(card) === which).length;
    if (held(led)) return `${fill(allowed.length < held(led) ? words.ask_higher : words.ask_follow, suit(led))}.`;
    if (!allowed.some((card) => suitOf(card) === trump)) return `${words.ask_discard}.`;
    return `${allowed.length < held(trump) ? words.ask_trump_higher : words.ask_trump}.`;
  }

  /** What the page adds to the app's reason, when that is true for this hand. */
  function moreAbout(reason: Reason, hand: Hand): string {
    const unbeatable = texts.unbeatable[reason];
    if (unbeatable && !canBeBeaten(hand.tip, hand)) return unbeatable;
    const stays = STAYS[reason];
    return !stays || hand.cards.some((card) => card !== hand.tip && stays(card, hand)) ? texts.more[reason] : "";
  }

  /** What the cards themselves tell about the tip and another card, or nothing when that says little. */
  function difference(card: Card, reason: Reason, hand: Hand): string {
    const { tip, trump, contract, table } = hand;
    const names = [cardName(tip), cardName(card)] as const;
    const isMiserie = contract?.target === 0;
    // Whoever leads has the trick until somebody goes over it.
    const best = table.length ? highestOf(hand) : undefined;
    const [takes, wouldTake] = [tip, card].map((each) => !best || beats(each, best.card, hand));
    if (best) {
      if (takes && !wouldTake) return table.length === 3 ? texts.wins(...names) : texts.highest(...names, nameOf(best.seat));
      if (isMiserie && wouldTake && !takes) return texts.highest(names[1], names[0], nameOf(best.seat));
    }
    const others = toCome(hand);
    const [above, aboveCard] = [tip, card].map((each) => new Set(others.filter((other) => suitOf(other) === suitOf(each) && beats(other, each, hand))).size);
    const isSameSuit = suitOf(tip) === suitOf(card);
    const isHigher = strength(tip, hand) > strength(card, hand);
    if (isMiserie) {
      if (isHigher) return isSameSuit ? texts.saferLater(...names) : SHEDS.includes(reason) ? texts.betterGone(...names) : "";
      return takes && above > aboveCard && !isOpenlyBeaten(card, hand) ? texts.winsLess(...names) : "";
    }
    const [mine, other] = contract ? [0, 0] : [pointsOf(tip), pointsOf(card)];
    const points = texts.points(names[0], mine, names[1], other);
    if ((GAINS.includes(reason) && mine > other) || (GIVES.includes(reason) && mine < other)) return points;
    if (isWorthMore(card, tip, hand)) return texts.keeps(...names);
    if (takes && isSameSuit && above < aboveCard) return texts.harderToBeat(...names);
    if (table.length) return "";
    if (!isSameSuit && suitOf(tip) === trump && others.some((each) => suitOf(each) === trump)) return texts.drawsTrumps(...names);
    if (!above && aboveCard) return texts.master(...names);
    // Nobody comes between these two, so the one that counts for more brings more.
    return reason === "lead_master" && mine > other ? points : "";
  }

  /** What somebody reads after playing a card: a title, the app's reason, and what else there is to say about that card. */
  function answerTo(card: Card, hand: Hand): string[] {
    const tip = hand.allowed.get(hand.tip)!;
    const { result } = hand.allowed.get(card)!;
    const names = [cardName(hand.tip), cardName(card)] as const;
    const why = words[`why_${tip.reason}`];
    if (card === hand.tip) return [texts.sameTip, why, [moreAbout(tip.reason, hand), equalsOf(hand)].filter(Boolean).join(" ")];
    if (result === "same") return [texts.asGood, texts.noDifference(names[0]), why];
    const known = difference(card, tip.reason, hand);
    if (result === "close") return [texts.alsoFine(names[0]), why, known || texts.littleDifference(...names)];
    return [texts.otherTip(names[0]), why, known || texts.didBetter(...names)];
  }

  function equalsOf({ allowed, tip }: Hand): string {
    const equals = [...allowed].filter(([card, { result }]) => card !== tip && result === "same").map(([card]) => cardName(card));
    return equals.length ? texts.equals(joined(equals), equals.length === 1) : "";
  }

  return { words, texts, nameOf, indexOf, cardName, suitName: suit, whoPlays, situation, trumpIs, trumpFrom, othersHave, demand, answerTo, openHand: (seat: Seat) => fill(words.open_hand, nameOf(seat)) };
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
