// The words of the Te Gjyshi pages, in the two languages of the app. Where the app says the same, it is the app's sentence.
import type { read } from "./cards";
import type { Game } from "./games";

export const LANGUAGES = ["sq", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

/** The name of the app, the same in both languages. */
export const NAME = "Te Gjyshi";

/** The rug and the cards of the page that belongs to no day. */
export const HOME: { game: Game; cards: string[] } = { game: "murlan", cards: ["Ah", "As", "Ad", "Ac"] };

const GAME_NAMES: Record<Game, string> = { murlan: "murlan", xing: "xing", spathi: "spathi", katesh: "5 katësh", five_hundred: "pesëqindësh" };

interface Texts {
  /** What the language calls itself. */
  language: string;
  locale: string;
  /** The title of the page that belongs to no day, and what stands on its rug. */
  homeTitle: string;
  kind: string;
  months: string[];
  /** The dare, without its question mark: a game and the cards may follow. */
  canYou: string;
  inGame: (game: string) => string;
  withThese: string;
  handOfTheDay: string;
  /** What to do in a game, in a few words. */
  goals: Record<Game, string>;
  sameForAll: string;
  until: (day: string) => string;
  /** Readers of a shared hand asked whether they need the app, and what it costs. */
  inTheApp: string;
  getTheApp: string;
  onGooglePlay: string;
  /** The app opens with its games, and whoever installs it for this hand has to find it. */
  turnBack: (day: string) => string;
  onlyAndroid: string;
  sendOn: string;
  isOver: string;
  newEveryDay: string;
  cardGames: string;
  today: string;
  forAndroid: string;
  yourCards: string;
  ranks: Record<string, string>;
  suits: Record<string, string>;
  card: (rank: string, suit: string) => string;
  jokers: { red: string; black: string };
  about: string;
  madeBy: string;
  soleTrader: (owner: string) => string;
  belgium: string;
  nothingKept: string;
  privacy: string;
  policy: string;
}

export const TEXTS: Record<Language, Texts> = {
  sq: {
    language: "Shqip",
    locale: "sq_AL",
    homeTitle: "Te Gjyshi: lojëra me letra, falas për Android",
    kind: "Lojëra me letra",
    months: ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"],
    canYou: "A më mund",
    inGame: (game) => `në ${game}`,
    withThese: "me këto letra",
    handOfTheDay: "Dora e ditës",
    goals: {
      murlan: "Mbaroji letrat para të tjerëve.",
      xing: "Merre tavolinën me letrën e njëjtë.",
      spathi: "Merr letra me të njëjtën vlerë ose me shumën.",
      katesh: "Derri −16, çupat −4, kupat −2, çdo dorë +2.",
      five_hundred: "Shtro treshe e rreshta.",
    },
    sameForAll: "Të njëjtat letra për të gjithë.",
    until: (day) => `Ke kohë deri më ${day}.`,
    inTheApp: "Luhet në aplikacion, falas.",
    getTheApp: "Merr aplikacionin",
    onGooglePlay: "në Google Play",
    turnBack: (day) => `Në aplikacion hap “Dhurata” dhe pastaj “Dora e ditës”. Pas datës ${day}, kthe kalendarin aty te ajo ditë.`,
    onlyAndroid: "Vetëm për Android, jo për iPhone.",
    sendOn: "Dërgoja një shoku me Android",
    isOver: "Kjo dorë nuk luhet më",
    newEveryDay: "Çdo ditë ka një dorë të re.",
    cardGames: "Lojëra me letra, falas për Android.",
    today: "Shiko dorën e sotme",
    forAndroid: "falas për Android.",
    yourCards: "Letrat",
    ranks: { J: "fant", Q: "çupë", K: "mbret", A: "as" },
    suits: { s: "maç", h: "kupë", c: "spathi", d: "karo" },
    card: (rank, suit) => `${rank} ${suit}`,
    jokers: { red: "xhol i kuq", black: "xhol i zi" },
    about: "Murlan, xing, spathi, 5 katësh dhe pesëqindësh. Çdo ditë ka një dorë të re. Të njëjtat letra për të gjithë.",
    madeBy: "Te Gjyshi është bërë nga",
    // An Albanian name takes a -t when something is of that person.
    soleTrader: (owner) => `biznes individual i ${owner}t`,
    belgium: "Belgjikë",
    nothingKept: "Këtu nuk ka as cookies, as reklama.",
    privacy: "Privatësia e kësaj faqeje",
    policy: "privatësia e lojës",
  },
  en: {
    language: "English",
    locale: "en_GB",
    homeTitle: "Te Gjyshi: card games, free for Android",
    kind: "Card games",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    canYou: "Can you beat me",
    inGame: (game) => `at ${game}`,
    withThese: "with these cards",
    handOfTheDay: "Hand of the day",
    goals: {
      murlan: "Get rid of your cards before the others do.",
      xing: "Take the pile with a matching card.",
      spathi: "Take cards of the same value or that add up to it.",
      katesh: "The pig −16, queens −4, hearts −2, every trick +2.",
      five_hundred: "Lay down sets and runs.",
    },
    sameForAll: "The same cards for everyone.",
    until: (day) => `You have until ${day}.`,
    inTheApp: "You play it in the app, for free.",
    getTheApp: "Get the app",
    onGooglePlay: "on Google Play",
    turnBack: (day) => `In the app, open “Gifts” and then “Hand of the day”. After ${day}, turn the calendar there back to that day.`,
    onlyAndroid: "Only for Android, not for iPhone.",
    sendOn: "Send it to a friend with Android",
    isOver: "This hand is over",
    newEveryDay: "There is a new hand every day.",
    cardGames: "Card games, free for Android.",
    today: "See today’s hand",
    forAndroid: "free for Android.",
    yourCards: "The cards",
    ranks: { J: "jack", Q: "queen", K: "king", A: "ace" },
    suits: { s: "spades", h: "hearts", c: "clubs", d: "diamonds" },
    card: (rank, suit) => `${rank} of ${suit}`,
    jokers: { red: "red joker", black: "black joker" },
    about: "Murlan, xing, spathi, 5 katësh and pesëqindësh. There is a new hand every day. The same cards for everyone.",
    madeBy: "Te Gjyshi is made by",
    soleTrader: (owner) => `sole trader ${owner}`,
    belgium: "Belgium",
    nothingKept: "There are no cookies and no ads here.",
    privacy: "Privacy of this website",
    policy: "privacy of the game",
  },
};

export const gameName = (game: Game) => GAME_NAMES[game];

/** The first letter as a capital, for a name at the start of a sentence. */
export const capitalised = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/** Where the pages of a language stand. Albanian is the language of the app. */
export const homeOf = (language: Language) => (language === "sq" ? "/tegjyshi/" : `/tegjyshi/${language}/`);

/** The name of a card, as the app reads it aloud. */
export function cardName(card: ReturnType<typeof read>, texts: Texts): string {
  if (!card.suit) return card.isRed ? texts.jokers.red : texts.jokers.black;
  return texts.card(texts.ranks[card.rank] ?? card.rank, texts.suits[card.suit]);
}
