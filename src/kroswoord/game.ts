// The rules of KrosWoord for one word: which letter lies in which window. What it looks like is in scripts/kroswoord.ts.

/** Which loose letter is in each window, or null for an empty window. Letters are counted as the puzzle gives them. */
export type Windows = readonly (number | null)[];

export const emptyWindows = (count: number): Windows => Array.from({ length: count }, () => null);

/** Puts a letter in the first empty window. A letter that is already in one, or a full word, changes nothing. */
export function place(windows: Windows, letter: number): Windows {
  const free = windows.indexOf(null);
  return free < 0 || windows.includes(letter) ? windows : windows.map((each, i) => (i === free ? letter : each));
}

export const takeBack = (windows: Windows, letter: number): Windows => windows.map((each) => (each === letter ? null : each));

/** The word in the windows, or null while one is empty. */
export function wordIn(windows: Windows, letters: string): string | null {
  return windows.includes(null) ? null : windows.map((letter) => letters[letter as number]).join("");
}

const HASH_LENGTH = 10;

/** How days.json writes a word that is right: the start of the SHA-256 of "2026-12-24:woord". */
export async function wordHash(date: string, word: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${date}:${word}`));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, HASH_LENGTH);
}

/** `75` becomes `1:15`, and an hour or more becomes `1:02:03`, as in the app. */
export function timeText(seconds: number): string {
  const two = (value: number) => String(value).padStart(2, "0");
  const [hours, minutes, rest] = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), Math.floor(seconds % 60)];
  return hours > 0 ? `${hours}:${two(minutes)}:${two(rest)}` : `${minutes}:${two(rest)}`;
}

/** The square closest to the wall of each weekday, from Sunday to Saturday. */
const WALLS = ["🟫", "🟦", "🟥", "🟩", "🟧", "🟪", "🟨"];
/** The letter that a word has more than the one above it: blue, or yellow on the blue house of Monday. */
const newOn = (wall: string) => (wall === "🟦" ? "🟨" : "🟦");

/** A letter that the page gave, as a hint in the app. */
const GIVEN = "⬛";

export interface Result {
  /** The date as "24/12". */
  day: string;
  weekday: number;
  /** The number of letters of each word. */
  words: readonly number[];
  /** For each word, whether the page gave its first letter. */
  helped: readonly boolean[];
  seconds: number;
  address: string;
}

/**
 * The answer to the friend who sent the puzzle. The squares are those of the app (ShareText.kt in its repository), but
 * the app asks for the first word and this message starts with the result: the reader asked that question.
 */
export function replyText({ day, weekday, words, helped, seconds, address }: Result): string {
  const wall = WALLS[weekday];
  const house = words.map((letters, i) => {
    const own = helped[i] ? letters - 1 : letters;
    return (helped[i] ? GIVEN : "") + (i === 0 ? wall.repeat(own) : wall.repeat(own - 1) + newOn(wall));
  });
  const hints = helped.filter(Boolean).length;
  const help = hints === 0 ? "zonder hints" : hints === 1 ? "met 1 hint" : `met ${hints} hints`;
  return [`Alle vijf in ${timeText(seconds)}, ${help}`, ...house, `KrosWoord ${day}`, address].join("\n");
}

/** No clock on earth is further ahead of UTC. */
const FURTHEST_AHEAD_MS = 14 * 60 * 60 * 1000;

/**
 * Whether this day has begun anywhere on earth. The visitor's own clock does not count: a friend further east may have
 * sent the puzzle just after their midnight.
 */
export function hasBegun(date: string, nowMs: number): boolean {
  return date <= new Date(nowMs + FURTHEST_AHEAD_MS).toISOString().slice(0, 10);
}
