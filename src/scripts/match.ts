// The match at the top of the page. It is kept as the list of its points; everything else follows from that list.
import { scoreOf, type Score, type Side } from "./padel";
import { TEXT } from "./texts";

export const NAMES: Record<Side, string> = { us: "Emma & Noah", them: "Lotte & Finn" };
export const SIDES: readonly Side[] = ["us", "them"];

export type Change = { kind: "load" | "undo" | "restart" } | { kind: "score"; side: Side };
type Listener = (score: Score, change: Change) => void;

export class Match {
  private points: readonly Side[];
  private readonly listeners: Listener[] = [];
  score: Score;

  constructor(private readonly start: readonly Side[]) {
    this.points = start;
    this.score = scoreOf(start);
  }

  get history(): readonly Side[] {
    return this.points;
  }

  /** Calls the listener now and after every change. */
  subscribe(listener: Listener): void {
    this.listeners.push(listener);
    listener(this.score, { kind: "load" });
  }

  add(side: Side): void {
    if (!this.score.winner) this.set([...this.points, side], { kind: "score", side });
  }

  undo(): void {
    if (this.points.length) this.set(this.points.slice(0, -1), { kind: "undo" });
  }

  restart(): void {
    this.set(this.start, { kind: "restart" });
  }

  private set(points: readonly Side[], change: Change): void {
    this.points = points;
    this.score = scoreOf(points);
    for (const listener of this.listeners) listener(this.score, change);
  }
}

/** The finished sets as the app writes them: 6-4   3-6. */
export function setsText(score: Score): string {
  return score.sets.map(({ us, them }) => `${us}-${them}`).join("   ");
}

/** The most important thing to know before the next point, or null. Same order as in the app. */
export function bannerText(score: Score): string | null {
  const { match } = TEXT;
  if (score.winner) return null;
  if (score.changeEnds) return match.changeEnds;
  if (score.pressure) return score.pressure.kind === "match-point" ? match.matchPoint : match.setPoint;
  if (score.isGoldenPoint) return match.goldenPoint;
  return score.isTiebreak ? match.tiebreak : null;
}
