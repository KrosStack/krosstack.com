// The sentences that only exist on the page of KrosKaart. Those of the app itself are in words.json, see the README. Dutch,
// English and French, as in the app.
import type { Reason } from "./hand.ts";

export const LANGUAGES = ["nl", "en", "fr"] as const;
export type Language = (typeof LANGUAGES)[number];

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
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
  turnedBy: (name: string, rank: string, isYou: boolean) => string;
  fourthAce: (name: string, ace: string, isYou: boolean) => string;
  fourAces: (name: string, isYou: boolean) => string;
  /** What fell in the tricks before this one, and who can no longer follow. */
  fallen: string;
  /** The same in the first trick, when nothing has fallen. */
  known: string;
  missing: (name: string, suits: string[]) => string;
  still: (name: string, cards: string) => string;
  /** Says how everybody knows, because two of two readers could not tell. */
  stillTurned: (name: string, card: string) => string;
  taken: (tricks: number) => string;
  /** The sender is always one of them, and the only one when the other three play. */
  against: (names: string, isAlone: boolean) => string;
  partOfTrick: string;
  sameTip: string;
  otherTip: (card: string) => string;
  /** For a card that does just the same as the tip. */
  asGood: string;
  noDifference: (tip: string) => string;
  /** For any other card. It does not say that the card is worse: no reader took that without a reason in the cards. */
  alsoFine: string;
  wouldPlay: (tip: string) => string;
  /** What is true of a card, whatever the tip is. Readers took "Dat kan ook" alone for no answer. Without a name it is about
      the card of the sentence before. */
  drawsTrump: (card: string) => string;
  onlyYouHaveTrump: string;
  counts: (card: string, points: number) => string;
  goesOver: (card: string, other: string, whose: string, isPartner: boolean) => string;
  takesTrick: (card: string) => string;
  onlyBeatenBy: (others: string, card?: string) => string;
  beatenByMany: (count: number, suit: string, card?: string) => string;
  unbeaten: (card?: string) => string;
  sureTrick: string;
  sureLater: string;
  aTrump: string;
  somethingBelow: (card: string, others: string) => string;
  many: (count: number, suit: string) => string;
  nothingBelow: (card: string) => string;
  lastOfSuit: (card: string, suit: string) => string;
  or: (first: string, last: string) => string;
  /** The app's reasons with the cards they are about. Without those, readers took them for lines that fit any card. */
  goingOver: (other: string, whose: string) => string;
  drawsOut: (others: string) => string;
  heldBy: (name: string) => string;
  thenHighest: (card: string, suit: string) => string;
  noLongerTrumped: (card: string) => string;
  partnerLeads: (name: string, card: string) => string;
  partnerTakes: (name: string) => string;
  /** Under the tip itself: the other cards that do just the same. */
  equals: (cards: string, isOne: boolean) => string;
  /** Why the chosen card is worse, as anybody can see in the cards. Readers only understood that from a line that named both. */
  wins: (tip: string, card: string) => string;
  highest: (card: string, other: string, whose: string) => string;
  trumpKept: (tip: string, card: string) => string;
  highestKept: (tip: string, card: string, suit: string) => string;
  savedFor: (tip: string, card: string, others: string) => string;
  master: (tip: string, card: string) => string;
  points: (tip: string, tipPoints: number, card: string, cardPoints: number) => string;
  harderToBeat: (tip: string, card: string) => string;
  /** For a miserie, where a trick is bad and everybody wants to be left with low cards. */
  winsLess: (tip: string, card: string) => string;
  betterGone: (tip: string, card: string) => string;
  saferLater: (tip: string, card: string) => string;
  /** What follows from the app's own reason, for somebody who does not see it at once. `STAYS` tells when it is true. */
  more: Partial<Record<Reason, string>>;
  /** For a friend who was sent a hand of a game they do not know: the question that opens it, and a few words with their meaning. */
  unknownGame: Record<"manillen" | "wiezen", string>;
  rules: Record<"trick" | "trump" | "order" | "points" | "troel" | "goal", string>;
  trickIs: string;
  trumpIs: (suit: string) => string;
  orderIs: Record<"manillen" | "wiezen", string>;
  pointsAre: string;
  /** Who plays together in a troel, and there with all four aces in one hand. */
  troelIs: Record<"threeAces" | "fourAces", string>;
  /** Names whoever plays, and how many tricks they need: a solo has no number at the top of the page. */
  goalIs: (names: string, tricks: number, isYou: boolean, isMany: boolean) => string;
  goalOfMiserie: string;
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
    askYourself: "Zelf zo’n vraag sturen? Dat kan in de app.",
    play: "Gratis op Google Play",
    onlyAndroid: "Alleen voor Android",
    tap: "Tik op de kaart die jij zou spelen.",
    whiteCards: "Alleen de witte mogen.",
    notAllowed: "Die kaart mag hier niet.",
    lead: (trick) => `Slag ${trick}: jij komt uit.`,
    led: (trick, name) => `Slag ${trick}: ${name} kwam uit.`,
    chosenBy: (name) => `${name} koos`,
    turnedBy: (name, rank) => `${name} draaide ${rank}`,
    fourthAce: (name, ace) => `${name} had ${ace}`,
    fourAces: (name) => `${name} had 4 azen`,
    fallen: "Zie wat al gevallen is",
    known: "Zie wat je van de anderen weet",
    missing: (name, suits) => `${name} heeft geen ${suits.join(" of ")} meer.`,
    still: (name, cards) => `${name} heeft ${cards} nog.`,
    stillTurned: (name, card) => `${name} draaide ${card} en heeft die nog.`,
    taken: (tricks) => `Al gehaald: ${tricks}.`,
    against: (names, isAlone) => `${names} ${isAlone ? "speelt" : "spelen"} tegen.`,
    partOfTrick: "Op tafel",
    sameTip: "Goed! Dat is ook de tip van KrosKaart.",
    otherTip: (card) => `Tip van KrosKaart: ${card}.`,
    asGood: "Goed! Die is even goed als de tip.",
    noDifference: (tip) => `Deze of ${tip}, dat maakt hier niets uit.`,
    alsoFine: "Dat kan ook.",
    wouldPlay: (tip) => `KrosKaart zou ${tip} spelen.`,
    drawsTrump: (card) => `Met ${card} trek je troef.`,
    onlyYouHaveTrump: "Niemand anders heeft nog troef.",
    counts: (card, points) => `${capital(card)} telt ${points || "geen"}\u00a0${points === 1 ? "punt" : "punten"}.`,
    goesOver: (card, other, whose, isPartner) => `${capital(card)} gaat over ${other} van ${whose}${isPartner ? ", je maat" : ""}.`,
    takesTrick: (card) => `Met ${card} is de slag van jou.`,
    onlyBeatenBy: (others, card) => (card ? `Over ${card} kan alleen nog ${others}.` : `Alleen ${others} kan er nog over.`),
    beatenByMany: (count, suit, card) => (card ? `Over ${card} kunnen nog ${count}\u00a0${suit}.` : `Er kunnen nog ${count}\u00a0${suit} over.`),
    unbeaten: (card) => (card ? `Over ${card} kan niemand nog.` : "Daar kan niemand nog over."),
    sureTrick: "Die slag is zeker van jou.",
    sureLater: "Die slag is zeker van jou, nu of later.",
    aTrump: "een troef",
    somethingBelow: (card, others) => `Onder ${card} hebben de anderen nog ${others}.`,
    many: (count, suit) => `${count}\u00a0${suit}`,
    nothingBelow: (card) => `Onder ${card} hebben de anderen niets meer.`,
    lastOfSuit: (card, suit) => `${capital(card)} is je laatste ${suit}. Die kleur kan je daarna troeven.`,
    or: (first, last) => `${first} of ${last}`,
    goingOver: (other, whose) => `Zo ga je over ${other} van ${whose}.`,
    drawsOut: (others) => `Zo probeer je ${others} uit te lokken.`,
    heldBy: (name) => `Die heeft ${name}.`,
    thenHighest: (card, suit) => `Valt die, dan is ${card} de hoogste ${suit}.`,
    noLongerTrumped: (card) => `Eerst troef, dan ${card}: wie er geen meer heeft, kan die niet aftroeven.`,
    partnerLeads: (name, card) => `${name}, je maat, ligt voor met ${card}.`,
    partnerTakes: (name) => `De slag is al van ${name}, je maat.`,
    harderToBeat: (tip, card) => `Over ${tip} raken ze moeilijker dan over ${card}.`,
    saferLater: (tip, card) => `Met ${tip} hou je ${card} nog, en die is later veiliger.`,
    winsLess: (tip, card) => `Met ${tip} haal je de slag minder gauw dan met ${card}.`,
    equals: (cards, isOne) => `${cards} ${isOne ? "is" : "zijn"} even goed.`,
    wins: (tip, card) => `Met ${tip} is de slag van jou, met ${card} niet.`,
    highest: (card, other, whose) => `Met ${card} ligt jouw kaart het hoogst, met ${other} die van ${whose}.`,
    trumpKept: (tip, card) => `${capital(card)} is een troef. Met ${tip} spaar je die.`,
    highestKept: (tip, card, suit) => `${capital(card)} is na deze slag de hoogste ${suit}. Met ${tip} hou je die.`,
    savedFor: (tip, card, others) => `Met ${tip} hou je ${card}, en die kan later nog over ${others}.`,
    master: (tip, card) => `Hoger dan ${tip} heeft niemand nog, hoger dan ${card} wel.`,
    points: (tip, tipPoints, card, cardPoints) => `${capital(tip)} telt ${tipPoints}\u00a0${tipPoints === 1 ? "punt" : "punten"}, ${card} ${cardPoints}.`,
    betterGone: (tip, card) => `${capital(tip)} is hoger dan ${card}, dus die ben je liever kwijt.`,
    more: {
      win_trick: "Na jou speelt niemand meer.",
      feed_partner: "Die tellen voor jullie samen.",
      leave_to_partner: "Hou je hoge kaarten voor een andere slag.",
      give_little: "Je beste kaarten hou je voor later.",
      duck: "In een miserie mag je er geen halen.",
      let_them_take: "Eén slag, en hun miserie is verloren.",
      shed_high: "Later zit die misschien in de weg.",
      risk_points: "Wint je maat de slag, dan tellen die voor jullie samen.",
      cheapest: "Elke andere kaart die je mag spelen, is minstens evenveel punten waard.",
      no_choice: "Dit is de enige kaart die je mag spelen.",
      save_high: "Daar win je later misschien een slag mee.",
      lead_safe: "Dan neemt iemand anders waarschijnlijk de slag.",
      partner_to_come: "Wint je maat de slag, dan tellen die voor jullie samen.",
    },
    unknownGame: { manillen: "Ken je manillen niet?", wiezen: "Ken je wiezen niet?" },
    rules: { trick: "Slag", trump: "Troef", order: "Van hoog naar laag", points: "Punten", troel: "Troel", goal: "Wie wint?" },
    trickIs: "Iedereen legt één kaart. Wie uitkomt, legt de eerste. Heb je die kleur, dan moet je volgen. De hoogste haalt de slag.",
    trumpIs: (suit) => `${capital(suit)} gaat hier over elke andere kleur.`,
    orderIs: { manillen: "10, aas, heer, dame, boer, 9, 8, 7.", wiezen: "Aas, heer, dame, boer, 10, en zo verder tot 2." },
    pointsAre: "Een 10 telt 5, een aas 4, een heer 3, een dame 2 en een boer 1. Wie de slag haalt, krijgt wat erin ligt. De meeste punten winnen.",
    troelIs: {
      threeAces: "Wie drie azen heeft, speelt samen met wie de vierde heeft. De kleur van die vierde is troef.",
      fourAces: "Wie vier azen heeft, speelt samen met wie de hoogste harten heeft. Harten is troef.",
    },
    goalIs: (names, tricks, _, isMany) =>
      `${names} ${isMany ? "moeten" : "moet"} ${tricks === 13 ? "alle 13" : `minstens ${tricks} van de 13`} slagen halen. De anderen proberen dat te beletten.`,
    goalOfMiserie: "Wie miserie speelt, mag geen enkele slag halen. De anderen proberen er een te geven. Er is geen troef.",
    answer: (card) => `Ik zou ${card} spelen.`,
    send: "Stuur je antwoord terug",
    sendTo: "Alleen die zin gaat mee.",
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
    askYourself: "Want to send one yourself? You can in the app.",
    play: "Free on Google Play",
    onlyAndroid: "Only for Android",
    tap: "Tap the card you would play.",
    whiteCards: "Only the white ones are allowed.",
    notAllowed: "You cannot play that card here.",
    lead: (trick) => `Trick ${trick}: you lead.`,
    led: (trick, name) => `Trick ${trick}: ${name} led.`,
    chosenBy: (name) => `${name} chose`,
    turnedBy: (name, rank) => `${name} turned ${rank}`,
    fourthAce: (name, ace) => `${name} had ${ace}`,
    fourAces: (name) => `${name} had 4 aces`,
    fallen: "See what has been played",
    known: "See what you know of the others",
    missing: (name, suits) => `${name} has no ${suits.join(" or ")} left.`,
    still: (name, cards) => `${name} still has ${cards}.`,
    stillTurned: (name, card) => `${name} turned ${card} and still has it.`,
    taken: (tricks) => `Taken so far: ${tricks}.`,
    against: (names) => `${names} defend.`,
    partOfTrick: "On the table",
    sameTip: "Good! That is KrosKaart’s tip too.",
    otherTip: (card) => `KrosKaart’s tip: ${card}.`,
    asGood: "Good! That is just as good as the tip.",
    noDifference: (tip) => `This one or ${tip}: here it makes no difference.`,
    alsoFine: "That works too.",
    wouldPlay: (tip) => `KrosKaart would play ${tip}.`,
    drawsTrump: (card) => `With ${card} you draw trumps.`,
    onlyYouHaveTrump: "Nobody else has a trump left.",
    counts: (card, points) => `${capital(card)} counts ${points || "no"}\u00a0${points === 1 ? "point" : "points"}.`,
    goesOver: (card, other, whose, isPartner) => `${capital(card)} beats ${other} that ${whose}${isPartner ? ", your partner," : ""} played.`,
    takesTrick: (card) => `With ${card} the trick is yours.`,
    onlyBeatenBy: (others, card) => `Only ${others} can still beat ${card ?? "it"}.`,
    beatenByMany: (count, suit, card) => `There are still ${count}\u00a0${suit} that can beat ${card ?? "it"}.`,
    unbeaten: (card) => `Nobody can beat ${card ?? "it"} any more.`,
    sureTrick: "That trick is certainly yours.",
    sureLater: "That trick is certainly yours, now or later.",
    aTrump: "a trump",
    somethingBelow: (card, others) => `The others still have ${others} below ${card}.`,
    many: (count, suit) => `${count}\u00a0${suit}`,
    nothingBelow: (card) => `The others have nothing left below ${card}.`,
    lastOfSuit: (card, suit) => `${capital(card)} is the last of your ${suit}. After that you can trump them.`,
    or: (first, last) => `${first} or ${last}`,
    goingOver: (other, whose) => `That beats ${other} that ${whose} played.`,
    drawsOut: (others) => `It may draw out ${others}.`,
    heldBy: (name) => `${name} has it.`,
    thenHighest: (card, suit) => `Once it falls, ${card} is the highest card in ${suit}.`,
    noLongerTrumped: (card) => `Trumps first, then ${card}: whoever has none left cannot trump it.`,
    partnerLeads: (name, card) => `${name}, your partner, is ahead with ${card}.`,
    partnerTakes: (name) => `${name}, your partner, already has this trick.`,
    harderToBeat: (tip, card) => `${capital(tip)} is harder to beat than ${card}.`,
    saferLater: (tip, card) => `With ${tip} you still have ${card}, which is safer later on.`,
    winsLess: (tip, card) => `${capital(tip)} is less likely to take the trick than ${card}.`,
    equals: (cards, isOne) => `${cards} ${isOne ? "is" : "are"} just as good.`,
    wins: (tip, card) => `With ${tip} the trick is yours, with ${card} it is not.`,
    highest: (card, other, whose) => `With ${card} your card is the highest, with ${other} it is ${whose}’s.`,
    trumpKept: (tip, card) => `${capital(card)} is a trump. With ${tip} you save it.`,
    highestKept: (tip, card, suit) => `After this trick ${card} is the highest card in ${suit}. With ${tip} you keep it.`,
    savedFor: (tip, card, others) => `With ${tip} you keep ${card}, which can still beat ${others} later.`,
    master: (tip, card) => `Nobody has a higher card than ${tip} left, but somebody does have one above ${card}.`,
    points: (tip, tipPoints, card, cardPoints) => `${capital(tip)} counts ${tipPoints}\u00a0${tipPoints === 1 ? "point" : "points"}, ${card} ${cardPoints}.`,
    betterGone: (tip, card) => `${capital(tip)} is higher than ${card}, so you would rather be rid of it.`,
    more: {
      win_trick: "Nobody plays after you.",
      feed_partner: "They count for both of you.",
      leave_to_partner: "Keep your high cards for another trick.",
      give_little: "You keep your best cards for later.",
      duck: "In a misère you may not take any.",
      let_them_take: "One trick, and their misère is lost.",
      shed_high: "It may be in your way later.",
      risk_points: "If your partner wins the trick, they count for both of you.",
      cheapest: "The other cards you may play are worth at least as many points.",
      no_choice: "It is the only card you may play.",
      save_high: "They may win you a trick later.",
      lead_safe: "Someone else will then probably take the trick.",
      partner_to_come: "If your partner wins the trick, they count for both of you.",
    },
    unknownGame: { manillen: "New to Manille?", wiezen: "New to Whist?" },
    rules: { trick: "Trick", trump: "Trump", order: "From high to low", points: "Points", troel: "Trull", goal: "Who wins?" },
    trickIs: "Everybody plays one card. Whoever leads plays the first. If you have that suit, you have to follow it. The highest card takes the trick.",
    trumpIs: (suit) => `Here ${suit} beat every other suit.`,
    orderIs: { manillen: "10, ace, king, queen, jack, 9, 8, 7.", wiezen: "Ace, king, queen, jack, 10, and so on down to 2." },
    pointsAre: "A 10 counts 5, an ace 4, a king 3, a queen 2 and a jack 1. Whoever takes the trick gets what is in it. The most points win.",
    troelIs: {
      threeAces: "Whoever has three aces plays together with whoever has the fourth. The suit of that fourth ace is trumps.",
      fourAces: "Whoever has four aces plays together with whoever has the highest heart. Hearts are trumps.",
    },
    goalIs: (names, tricks, isYou, isMany) => `${names} ${isYou || isMany ? "have" : "has"} to take ${tricks === 13 ? "all 13" : `at least ${tricks} of the 13`} tricks. The others try to stop that.`,
    goalOfMiserie: "Whoever plays misère may not take a single trick. The others try to give them one. There is no trump.",
    answer: (card) => `I would play ${card}.`,
    send: "Send your answer back",
    sendTo: "Only that sentence is sent.",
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
    askYourself: "Envie d’en envoyer une\u00a0? C’est possible dans l’appli.",
    play: "Gratuit sur Google Play",
    onlyAndroid: "Seulement pour Android",
    tap: "Touchez la carte que vous joueriez.",
    whiteCards: "Seules les blanches sont permises.",
    notAllowed: "Cette carte n’est pas permise ici.",
    lead: (trick) => `Pli\u00a0${trick}\u00a0: à vous d’entamer.`,
    led: (trick, name) => `Pli\u00a0${trick}\u00a0: ${name} a entamé.`,
    chosenBy: (name, isYou) => (isYou ? "votre choix" : `choix de ${name}`),
    turnedBy: (name, rank, isYou) => `${isYou ? "votre retourne" : `retourne de ${name}`}\u00a0: ${rank}`,
    fourthAce: (name, ace, isYou) => `${name} ${isYou ? "aviez" : "avait"} ${ace}`,
    fourAces: (name, isYou) => `${name} ${isYou ? "aviez" : "avait"} 4 as`,
    fallen: "Voir les cartes déjà jouées",
    known: "Voir ce qu’on sait des autres",
    missing: (name, suits) => `${name} n’a plus de ${suits.join(" ni de ")}.`,
    still: (name, cards) => `${name} a encore ${cards}.`,
    stillTurned: (name, card) => `${name} a retourné ${card} et l’a encore.`,
    taken: (tricks) => `Déjà faits\u00a0: ${tricks}.`,
    against: (names) => `${names} défendez.`,
    partOfTrick: "Sur la table",
    sameTip: "Bien\u00a0! C’est aussi le conseil de KrosKaart.",
    otherTip: (card) => `Conseil de KrosKaart\u00a0: ${card}.`,
    asGood: "Bien\u00a0! Elle vaut la carte conseillée.",
    noDifference: (tip) => `Celle-ci ou ${tip}, ici c’est pareil.`,
    alsoFine: "C’est possible aussi.",
    wouldPlay: (tip) => `KrosKaart jouerait ${tip}.`,
    drawsTrump: (card) => `Avec ${card}, vous faites tomber les atouts.`,
    onlyYouHaveTrump: "Personne d’autre n’a encore d’atout.",
    counts: (card, points) => (points ? `${capital(card)} compte ${points}\u00a0${points > 1 ? "points" : "point"}.` : `${capital(card)} ne compte aucun point.`),
    goesOver: (card, other, whose, isPartner) => `${capital(card)} bat ${other} de ${whose}${isPartner ? ", votre partenaire" : ""}.`,
    takesTrick: (card) => `Avec ${card}, le pli est à vous.`,
    onlyBeatenBy: (others, card) => `Pour battre ${card ?? "cette carte"}, il ne reste ${others.startsWith("un ") ? "qu’" : "que "}${others}.`,
    beatenByMany: (count, suit, card) => `Il reste ${count}\u00a0cartes à ${suit} qui peuvent battre ${card ?? "celle-ci"}.`,
    unbeaten: (card) => `Plus personne ne peut battre ${card ?? "cette carte"}.`,
    sureTrick: "Ce pli est à vous, c’est sûr.",
    sureLater: "Ce pli est à vous, maintenant ou plus tard.",
    aTrump: "un atout",
    somethingBelow: (card, others) => `${capital(card)}\u00a0: les autres ont encore ${others} au-dessous.`,
    many: (count, suit) => `${count}\u00a0cartes à ${suit}`,
    nothingBelow: (card) => `${capital(card)}\u00a0: les autres n’ont plus rien au-dessous.`,
    lastOfSuit: (card, suit) => `${capital(card)} est votre dernière carte à ${suit}. Ensuite, vous pourrez couper cette couleur.`,
    or: (first, last) => `${first} ou ${last}`,
    goingOver: (other, whose) => `Vous battez ${other} de ${whose}.`,
    drawsOut: (others) => `Vous essayez de faire sortir ${others}.`,
    heldBy: (name) => `C’est ${name} qui l’a.`,
    thenHighest: (card, suit) => `Une fois cette carte tombée, ${card} sera la plus haute à ${suit}.`,
    noLongerTrumped: (card) => `D’abord atout, puis ${card} : qui n’en a plus ne peut pas couper.`,
    partnerLeads: (name, card) => `${name}, votre partenaire, tient le pli avec ${card}.`,
    partnerTakes: (name) => `Le pli est déjà à ${name}, votre partenaire.`,
    harderToBeat: (tip, card) => `${capital(tip)} est plus difficile à battre que ${card}.`,
    saferLater: (tip, card) => `Avec ${tip}, vous gardez ${card}, qui risque moins par la suite.`,
    winsLess: (tip, card) => `Avec ${tip}, vous risquez moins de prendre le pli qu’avec ${card}.`,
    equals: (cards, isOne) => `${cards} ${isOne ? "convient" : "conviennent"} tout aussi bien.`,
    wins: (tip, card) => `Avec ${tip}, le pli est à vous, avec ${card} non.`,
    highest: (card, other, whose) => `Avec ${card}, votre carte est la plus haute, avec ${other}, c’est celle de ${whose}.`,
    trumpKept: (tip, card) => `${capital(card)} est un atout. Avec ${tip}, vous le gardez.`,
    highestKept: (tip, card, suit) => `Après ce pli, ${card} sera la plus haute carte à ${suit}. Avec ${tip}, vous la gardez.`,
    savedFor: (tip, card, others) => `Avec ${tip}, vous gardez ${card}, qui pourra encore battre ${others}.`,
    master: (tip, card) => `Personne n’a plus haut que ${tip}, mais on peut encore battre ${card}.`,
    points: (tip, tipPoints, card, cardPoints) => `${capital(tip)} compte ${tipPoints}\u00a0${tipPoints > 1 ? "points" : "point"}, ${card} ${cardPoints}.`,
    betterGone: (tip, card) => `Entre ${tip} et ${card}, mieux vaut garder la plus petite carte.`,
    more: {
      win_trick: "Personne ne joue après vous.",
      feed_partner: "Ils comptent pour vous deux.",
      leave_to_partner: "Gardez vos fortes cartes pour un autre pli.",
      give_little: "Vous gardez vos meilleures cartes pour plus tard.",
      duck: "En misère, il ne faut faire aucun pli.",
      let_them_take: "Un seul pli, et leur misère est perdue.",
      shed_high: "Plus tard, elle pourrait vous gêner.",
      risk_points: "Si votre partenaire gagne le pli, ils comptent pour vous deux.",
      cheapest: "Les autres cartes permises valent au moins autant de points.",
      no_choice: "C’est la seule carte permise.",
      save_high: "Elles vous feront peut-être gagner un pli plus tard.",
      lead_safe: "Quelqu’un d’autre prendra alors sans doute le pli.",
      partner_to_come: "Si votre partenaire gagne le pli, ils comptent pour vous deux.",
    },
    unknownGame: { manillen: "Vous ne connaissez pas la manille\u00a0?", wiezen: "Vous ne connaissez pas le whist\u00a0?" },
    rules: { trick: "Pli", trump: "Atout", order: "De haut en bas", points: "Points", troel: "Trou", goal: "Qui gagne\u00a0?" },
    trickIs: "Chacun joue une carte. Qui entame joue la première. Si vous avez cette couleur, vous devez la suivre. La plus haute prend le pli.",
    trumpIs: (suit) => `Ici, ${suit} bat toutes les autres couleurs.`,
    orderIs: { manillen: "10, as, roi, dame, valet, 9, 8, 7.", wiezen: "As, roi, dame, valet, 10, et ainsi de suite jusqu’au 2." },
    pointsAre: "Un 10 compte 5, un as 4, un roi 3, une dame 2 et un valet 1. Qui prend le pli prend ses points. Le plus de points gagne.",
    troelIs: {
      threeAces: "Qui a trois as joue avec qui a le quatrième. La couleur de ce quatrième as est l’atout.",
      fourAces: "Qui a les quatre as joue avec qui a le plus haut cœur. L’atout est cœur.",
    },
    goalIs: (names, tricks, isYou, isMany) =>
      `${names} ${isYou ? "devez" : isMany ? "doivent" : "doit"} faire ${tricks === 13 ? "les 13" : `au moins ${tricks} des 13`} plis. Les autres essaient de l’empêcher.`,
    goalOfMiserie: "Qui joue misère ne peut faire aucun pli. Les autres essaient de lui en donner un. Il n’y a pas d’atout.",
    answer: (card) => `Je jouerais ${card}.`,
    send: "Renvoyer votre réponse",
    sendTo: "Seule cette phrase est envoyée.",
    copied: "Copié, collez-le dans votre discussion",
    byHand: "Ce navigateur ne peut pas partager. Copiez ceci\u00a0:",
    noCards: "Il n’y a pas de cartes dans ce lien. Redemandez-le.",
    noScript: "Sans JavaScript, cette page ne peut pas montrer vos cartes.",
  },
};
