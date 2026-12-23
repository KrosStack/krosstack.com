// The score of a padel match, worked out from the list of its points: best of three sets, one golden point at 40-40, a
// tiebreak at 6-6. It counts as the KrosCourt app does.

export type Side = "us" | "them";
export type Outcome = "none" | "point" | "game" | "set" | "match";
export type Pressure = { kind: "set-point" | "match-point"; side: Side };

export interface SideScore {
  games: number;
  setsWon: number;
  pointsWon: number;
  /** Games won while the other side served. */
  breaks: number;
  /** Most points won in a row. */
  bestRun: number;
}

export interface Score {
  us: SideScore;
  them: SideScore;
  /** What the scoreboard shows in the current game: 0, 15, 30, 40 or a tiebreak number. */
  labels: Record<Side, string>;
  /** The finished sets, in games. */
  sets: readonly Record<Side, number>[];
  server: Side;
  /** The biggest thing the last point decided. */
  lastOutcome: Outcome;
  isGoldenPoint: boolean;
  isTiebreak: boolean;
  /** True when the players have to change ends before the next point. */
  changeEnds: boolean;
  /** The side that wins the set or the match if it wins the next point. */
  pressure: Pressure | null;
  winner: Side | null;
}

export const SETS_TO_WIN = 2;
const GAMES_PER_SET = 6;
const POINTS_PER_GAME = 4;
const POINTS_PER_TIEBREAK = 7;
const TIEBREAK_CHANGES_ENDS_EVERY = 6;
const LABELS = ["0", "15", "30", "40"];

export const other = (side: Side): Side => (side === "us" ? "them" : "us");

/** A match while its points are counted. */
class Count {
  readonly points = { us: 0, them: 0 };
  readonly games = { us: 0, them: 0 };
  readonly pointsWon = { us: 0, them: 0 };
  readonly breaks = { us: 0, them: 0 };
  readonly bestRun = { us: 0, them: 0 };
  sets: Record<Side, number>[] = [];
  isTiebreak = false;
  /** Serves the current game, or the first point of the current tiebreak. */
  gameServer: Side = "us";
  lastOutcome: Outcome = "none";
  changeEnds = false;
  winner: Side | null = null;
  private run = { side: "us" as Side, length: 0 };

  constructor(points: readonly Side[]) {
    for (const side of points) this.add(side);
  }

  setsWon(side: Side): number {
    return this.sets.filter((set) => set[side] > set[other(side)]).length;
  }

  get server(): Side {
    if (!this.isTiebreak) return this.gameServer;
    // The first server serves one point, then the serve changes every two points.
    const played = this.points.us + this.points.them;
    return Math.floor((played + 1) / 2) % 2 === 0 ? this.gameServer : other(this.gameServer);
  }

  private add(side: Side): void {
    if (this.winner) return;
    this.points[side]++;
    this.pointsWon[side]++;
    this.run = { side, length: this.run.side === side ? this.run.length + 1 : 1 };
    this.bestRun[side] = Math.max(this.bestRun[side], this.run.length);
    const [mine, theirs] = [this.points[side], this.points[other(side)]];
    // The golden point makes a one point lead enough in a game.
    const gameIsWon = this.isTiebreak ? mine >= POINTS_PER_TIEBREAK && mine - theirs >= 2 : mine >= POINTS_PER_GAME;
    if (gameIsWon) return this.winGame(side);
    this.lastOutcome = "point";
    this.changeEnds = this.isTiebreak && (mine + theirs) % TIEBREAK_CHANGES_ENDS_EVERY === 0;
  }

  private winGame(side: Side): void {
    if (!this.isTiebreak && this.gameServer !== side) this.breaks[side]++;
    this.games[side]++;
    const [mine, theirs] = [this.games[side], this.games[other(side)]];
    const setIsWon = this.isTiebreak || (mine >= GAMES_PER_SET && mine - theirs >= 2);
    if (setIsWon) this.sets = [...this.sets, { ...this.games }];
    if (setIsWon && this.setsWon(side) === SETS_TO_WIN) {
      // The final score stays on the board.
      this.winner = side;
      this.lastOutcome = "match";
      this.changeEnds = false;
      return;
    }
    this.lastOutcome = setIsWon ? "set" : "game";
    this.changeEnds = (mine + theirs) % 2 === 1;
    if (setIsWon) Object.assign(this.games, { us: 0, them: 0 });
    Object.assign(this.points, { us: 0, them: 0 });
    this.isTiebreak = !setIsWon && mine === GAMES_PER_SET && theirs === GAMES_PER_SET;
    this.gameServer = other(this.gameServer);
  }
}

export function scoreOf(points: readonly Side[]): Score {
  const count = new Count(points);
  const { isTiebreak, sets, server, lastOutcome, changeEnds, winner } = count;
  const label = (side: Side) => (isTiebreak ? String(count.points[side]) : (LABELS[count.points[side]] ?? ""));
  const sideScore = (side: Side): SideScore => ({
    games: count.games[side],
    setsWon: count.setsWon(side),
    pointsWon: count.pointsWon[side],
    breaks: count.breaks[side],
    bestRun: count.bestRun[side],
  });
  return {
    us: sideScore("us"),
    them: sideScore("them"),
    labels: { us: label("us"), them: label("them") },
    sets,
    server,
    lastOutcome,
    isGoldenPoint: !winner && !isTiebreak && count.points.us === POINTS_PER_GAME - 1 && count.points.them === POINTS_PER_GAME - 1,
    isTiebreak,
    changeEnds,
    pressure: winner ? null : pressureOn(points, count),
    winner,
  };
}

function pressureOn(points: readonly Side[], count: Count): Pressure | null {
  // The server is checked first, so when both sides are one point away the server is named.
  for (const side of [count.server, other(count.server)]) {
    const next = new Count([...points, side]);
    if (next.winner) return { kind: "match-point", side };
    if (next.sets.length > count.sets.length) return { kind: "set-point", side };
  }
  return null;
}
