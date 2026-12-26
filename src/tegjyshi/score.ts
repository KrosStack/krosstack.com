// The points of whoever sent a hand. The app writes them behind the # of the link, so they stay on the visitor's device,
// and the page says them with the app's own sentence. Anybody can change a link: only a number that the game can give
// counts, and nothing else of the link is ever shown.
import type { Game } from "./games";
import type { Language } from "./texts";

/** The fewest and the most points that one hand of the day can give, from the rules in the engine of the app. */
const LIMITS: Record<Game, readonly [number, number]> = {
  // The place among four, 3 is the first.
  murlan: [0, 3],
  // 13 in cards, 3 for the most cards, and of the 24 cards that somebody plays 23 can make a xing: 21 of 10 and 2 of 20.
  xing: [0, 266],
  // 2 for the most cards, 1 for the most clubs, 1 for the two of clubs and 1 for the ten of diamonds.
  spathi: [0, 5],
  // The first deal: every bad card (-58) takes five tricks of 2, and only eight tricks can be without a bad card.
  katesh: [-48, 16],
  // Everything still in the hand (-580); or 48 cards and four twos that never count for more than an ace, 15.
  five_hundred: [-580, 780],
};

/** The points in "#12" or "#-8", or null when it is anything else. */
export function pointsIn(hash: string, game: Game): number | null {
  if (!/^#(?:0|-?[1-9]\d{0,2})$/.test(hash)) return null;
  const points = Number(hash.slice(1));
  const [fewest, most] = LIMITS[game];
  return points >= fewest && points <= most ? points : null;
}

/** The address of a page without the points behind its #, and without what an app has added to it. */
export function withoutPoints(address: string): string {
  const { origin, pathname } = new URL(address);
  return origin + pathname;
}

const PLACES = {
  sq: ["Mbeta në fund.", "Zura vendin e tretë.", "Zura vendin e dytë.", "Zura vendin e parë."],
  en: ["I came last.", "I came third.", "I came second.", "I came first."],
} as const;

/** What the sender says about their points, word for word as in the app. */
export function scoreText(points: number, game: Game, language: Language): string {
  if (game === "murlan") return PLACES[language][points];
  const plus = game === "katesh" && points > 0 ? "+" : "";
  const written = points < 0 ? `−${-points}` : `${plus}${points}`;
  if (language === "sq") return `Bëra ${written} pikë.`;
  return `I made ${written} ${Math.abs(points) === 1 ? "point" : "points"}.`;
}
