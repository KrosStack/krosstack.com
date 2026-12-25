// The hand of every day in Te Gjyshi, as the app deals it to everybody. hands.json comes from the app's own engine, see
// tools/ExportTeGjyshi.kt.
import { GAMES, type Game } from "./games";
import hands from "./hands.json";

export interface Hand {
  /** The day of the hand, such as 2026-12-23. */
  date: string;
  game: Game;
  /** The cards as on their corners, in the order in which the app shows them: "4h", "10d", "Ks", or "bj" and "rj" for the jokers. */
  cards: string[];
}

const isGame = (game: string): game is Game => (GAMES as readonly string[]).includes(game);

export const HANDS: readonly Hand[] = hands.map(({ date, game, cards }) => {
  if (!isGame(game)) throw new Error(`${date} has the unknown game ${game}`);
  return { date, game, cards: cards.split(" ") };
});

/** So many days after its own a hand can still be played, as in the app. */
export const DAYS_BACK = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The last day on which the hand of `date` can be played. */
export const lastDay = (date: string) => new Date(Date.parse(date) + DAYS_BACK * DAY_MS).toISOString().slice(0, 10);

/** The day and the month (from 1) of a date. */
export function dayAndMonth(date: string): { day: number; month: number } {
  const [, month, day] = date.split("-").map(Number);
  return { day, month };
}

/** Each hand as a page of its own. */
export const handPaths = () => HANDS.map((hand) => ({ params: { date: hand.date }, props: { hand } }));
