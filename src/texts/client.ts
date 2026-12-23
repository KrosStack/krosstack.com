// The texts the scripts need while the page is used. Words in {braces} are filled in by the script.
import type { Side } from "../scripts/padel";

/** The shapes the contact form can take. Each belongs to one plan. */
export type Shape = "browser" | "monitor" | "phone-web" | "phone" | "pair" | "all";
export type Have = "nothing" | "sheets" | "software";
export type Required = "name" | "email" | "message";

export interface ClientTexts {
  /** The words on the screens. What KrosCourt itself shows is written as in the app (its strings.xml). */
  match: {
    point: string;
    undoLast: string;
    end: string;
    done: string;
    undo: string;
    side: Record<Side, string>;
    result: Record<Side, string>;
    won: string;
    lost: string;
    winners: string;
    sport: string;
    stats: { pointsWon: string; breaks: string; bestRun: string };
    changeEnds: string;
    matchPoint: string;
    setPoint: string;
    goldenPoint: string;
    tiebreak: string;
  };
  /** The line under the headline that follows the match. */
  commentary: { invite: string; goldenPoint: string; matchPoint: string; setPoint: string; game: string; set: string; match: string };
  map: { one: string; more: string };
  plans: Record<Shape, { name: string; line: string }>;
  ask: Record<Have, string>;
  form: {
    missing: string;
    fields: Record<Required, string>;
    sending: string;
    sent: string;
    unverified: string;
    failed: string;
    busy: string;
  };
}

export function fill(text: string, words: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => String(words[name] ?? whole));
}
