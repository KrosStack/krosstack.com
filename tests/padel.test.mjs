// The score counter of the homepage's match (src/scripts/padel.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { scoreOf } from "../src/scripts/padel.ts";

const games = (winners) => [...winners].flatMap((winner) => Array(4).fill(winner));
/** "u" is a point for us, "t" one for them. */
const points = (text) => [...text].map((letter) => (letter === "u" ? "us" : "them"));
const playedGames = (text) => games(points(text));

test("a match starts at 0-0 with us serving", () => {
  const score = scoreOf([]);
  assert.deepEqual(score.labels, { us: "0", them: "0" });
  assert.deepEqual([score.us.games, score.them.games, score.sets.length], [0, 0, 0]);
  assert.deepEqual([score.server, score.lastOutcome, score.pressure, score.winner], ["us", "none", null, null]);
});

test("points count 15, 30, 40, and the next one wins the game", () => {
  const labels = ["u", "uu", "uuu"].map((text) => scoreOf(points(text)).labels.us);
  assert.deepEqual(labels, ["15", "30", "40"]);
  const won = scoreOf(points("uuuu"));
  assert.deepEqual([won.us.games, won.labels, won.lastOutcome, won.server], [1, { us: "0", them: "0" }, "game", "them"]);
});

test("at 40-40 one golden point decides the game", () => {
  const deuce = scoreOf(points("uuuttt"));
  assert.equal(deuce.isGoldenPoint, true);
  assert.deepEqual(deuce.labels, { us: "40", them: "40" });
  assert.equal(scoreOf(points("uuutttt")).them.games, 1);
});

test("a game won while the other side serves is a break", () => {
  const score = scoreOf(playedGames("tt")); // We served the first of the two.
  assert.deepEqual([score.them.breaks, score.us.breaks], [1, 0]);
  assert.deepEqual([score.them.pointsWon, score.them.bestRun], [8, 8]);
});

test("ends change after every odd game", () => {
  const changes = ["u", "ut", "utu", "utut"].map((text) => scoreOf(playedGames(text)).changeEnds);
  assert.deepEqual(changes, [true, false, true, false]);
});

test("a set needs six games and two more than the other side", () => {
  assert.equal(scoreOf(playedGames("ututututut" + "u")).sets.length, 0, "6-5");
  assert.deepEqual(scoreOf(playedGames("ututututut" + "uu")).sets, [{ us: 7, them: 5 }]);
  assert.deepEqual(scoreOf(playedGames("uuutttuuu")).sets, [{ us: 6, them: 3 }]);
});

test("at 6-6 a tiebreak to seven, with two points between, decides the set", () => {
  const sixAll = playedGames("ututututut" + "ut");
  const start = scoreOf(sixAll);
  assert.deepEqual([start.isTiebreak, start.isGoldenPoint, start.labels], [true, false, { us: "0", them: "0" }]);
  assert.deepEqual(scoreOf([...sixAll, ...points("uuutttu")]).labels, { us: "4", them: "3" });
  // The first server serves once, then the serve changes every two points; ends change every six points.
  const servers = ["", "u", "ut", "utu", "utut"].map((text) => scoreOf([...sixAll, ...points(text)]).server);
  assert.deepEqual(servers, ["us", "them", "them", "us", "us"]);
  assert.equal(scoreOf([...sixAll, ...points("ututut")]).changeEnds, true);
  assert.equal(scoreOf([...sixAll, ...points("utututututut" + "u")]).sets.length, 0, "7-6 is not enough");
  assert.deepEqual(scoreOf([...sixAll, ...points("utututututut" + "uu")]).sets, [{ us: 7, them: 6 }]);
});

test("the side one point away from the set or the match is named, the server first", () => {
  assert.deepEqual(scoreOf([...playedGames("uuuuu"), ...points("uuu")]).pressure, { kind: "set-point", side: "us" });
  assert.deepEqual(scoreOf([...playedGames("uuuuuu" + "uuuuu"), ...points("uuu")]).pressure, { kind: "match-point", side: "us" });
  assert.equal(scoreOf([...playedGames("uuuuu"), ...points("uu")]).pressure, null);
  // One set each, 6-6 and 6-6 in the last tiebreak would need two points; at 5-5 and 40-40 nobody is one point away.
  assert.equal(scoreOf([...playedGames("ututututut"), ...points("uuuttt")]).pressure, null);
});

test("two sets win the match, and nothing counts after that", () => {
  const all = playedGames("uuuuuu" + "tttttt" + "uuuuuu");
  const won = scoreOf(all);
  assert.deepEqual([won.winner, won.lastOutcome, won.us.setsWon, won.them.setsWon], ["us", "match", 2, 1]);
  assert.deepEqual([won.pressure, won.changeEnds, won.us.games], [null, false, 6]);
  assert.deepEqual(scoreOf([...all, ...points("tttt")]), won);
});
