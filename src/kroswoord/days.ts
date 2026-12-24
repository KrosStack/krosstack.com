// The puzzles of KrosWoord by date. days.json comes from the app's own code: the letters lie in the order in which the
// app shows them, and a word is only there as a hash, because this repository is public.
import days from "./days.json";
import { isLetter } from "./house";

export interface Step {
  /** The loose letters, in the order in which everybody gets them. */
  letters: string;
  /** Which of them the word before does not have; the first word has none. */
  fresh: number | null;
  /** `wordHash` of every word that is right. */
  accepted: string[];
}

export interface Day {
  /** The day of the puzzle, such as 2026-12-24. */
  date: string;
  steps: Step[];
}

export const DAYS: readonly Day[] = days;

for (const { date, steps } of DAYS) {
  const letters = steps.map((step) => step.letters).join("");
  if (![...letters].every(isLetter)) throw new Error(`The puzzle of ${date} has a letter that cannot be drawn`);
}

/** Each day as a page of its own: its address, the puzzle and its number, counted from 1 as in the app. */
export const dayPaths = () => DAYS.map((day, i) => ({ params: { date: day.date }, props: { day, number: i + 1 } }));

/** A day of the calendar without a time, so no time zone can move it. */
const calendarDay = (date: string) => new Date(`${date}T00:00:00Z`);

export const weekdayOf = (date: string) => calendarDay(date).getUTCDay();

/** `long` is "donderdag 24 december"; `short` is "24/12", as the app writes it in a shared result. */
export function written(date: string): { long: string; short: string } {
  const day = calendarDay(date);
  return {
    long: new Intl.DateTimeFormat("nl-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(day),
    short: `${day.getUTCDate()}/${day.getUTCMonth() + 1}`,
  };
}

/** The first letters as the shared text and the preview name them: "R G E B". */
export const firstLetters = (day: Day) => [...day.steps[0].letters.toUpperCase()].join(" ");

export const question = (day: Day) => `Welk woord maak jij van ${firstLetters(day)}?`;
