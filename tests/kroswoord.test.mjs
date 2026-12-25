// KrosWoord on the website: the rules of a word, the data that comes from the app, and the built pages in dist/ (run
// `npm run build` first). A shared link must show the same letters as the app, and never the answer.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { emptyWindows, hasBegun, helpWith, place, replyText, takeBack, timeText, wordHash, wordIn } from "../src/kroswoord/game.ts";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const DAYS = JSON.parse(readFileSync(new URL("../src/kroswoord/days.json", import.meta.url), "utf8"));
const DAY_MS = 24 * 60 * 60 * 1000;
/** A puzzle that everybody could play already, as the app shows it. */
const PLAYED = {
  date: "2026-12-24",
  letters: ["rgeb", "engbr"],
  words: ["berg", "breng", "bergen", "geboren", "bezorgen"],
};
const addressOf = (date) => `/kroswoord/${date}/`;
const page = (date) => readFileSync(join(DIST, "kroswoord", date, "index.html"), "utf8");
const sorted = (letters) => [...letters].sort().join("");

test("a letter goes into the first empty window and comes back out", () => {
  const two = place(place(emptyWindows(3), 2), 0);
  assert.deepEqual(two, [2, 0, null]);
  assert.equal(place(two, 2), two, "a letter lies in one window at a time");
  assert.equal(wordIn(two, "abc"), null);
  assert.deepEqual(place(takeBack(two, 2), 1), [1, 0, null]);
  assert.equal(wordIn(place(two, 1), "abc"), "cab");
  const full = place(two, 1);
  assert.equal(place(full, 3), full, "a full word takes no more letters");
});

test("a time reads as in the app", () => {
  assert.deepEqual([0, 75.9, 3723].map(timeText), ["0:00", "1:15", "1:02:03"]);
});

test("a reply starts with the result, and its squares are those of the app", () => {
  const result = { day: "24/12", weekday: 4, words: [4, 5, 6, 7, 8], hints: 0, seconds: 98, address: "https://krosstack.com/kroswoord/2026-12-24/" };
  assert.equal(
    replyText(result),
    [
      "Alle vijf in 1:38, zonder hints",
      "🟧🟧🟧🟧",
      "🟧🟧🟧🟧🟦",
      "🟧🟧🟧🟧🟧🟦",
      "🟧🟧🟧🟧🟧🟧🟦",
      "🟧🟧🟧🟧🟧🟧🟧🟦",
      "KrosWoord 24/12",
      "https://krosstack.com/kroswoord/2026-12-24/",
    ].join("\n"),
  );
  const [, , second] = replyText({ ...result, weekday: 1 }).split("\n");
  assert.equal(second, "🟦🟦🟦🟦🟨", "the blue house of Monday");
  for (const [hints, line] of [[1, "Alle vijf in 1:38, met 1 hint"], [2, "Alle vijf in 1:38, met 2 hints"]]) {
    assert.equal(replyText({ ...result, hints }), replyText(result).replace("Alle vijf in 1:38, zonder hints", line));
  }
});

test("who is stuck keeps the letters that are right, and hears the next one", async () => {
  const letters = "ebgr";
  const windowsWith = (word) => [...word].reduce((windows, letter) => place(windows, [...letters].indexOf(letter)), emptyWindows(4));
  const help = async (word) => {
    const { stays, next } = await helpWith(windowsWith(word), letters, async (each) => ["berg", "greb"].includes(each));
    return [stays.map((letter) => (letter === null ? "." : letters[letter])).join(""), next];
  };
  assert.deepEqual(await help("gre"), ["gre.", "b"], "another right word than the app's");
  assert.deepEqual(await help("b"), ["b...", "e"]);
  assert.deepEqual(await help("bgr"), ["b...", "e"], "what is wrong goes back");
  assert.deepEqual(await help("begr"), ["be..", "r"], "a full word that is wrong");
  assert.deepEqual(await help("ebg"), ["....", null]);
  assert.deepEqual(await help(""), ["....", null]);
  const withHole = takeBack(windowsWith("ber"), 0);
  assert.deepEqual(await helpWith(withHole, letters, async (word) => word === "berg"), { stays: withHole, next: "e" });
});

test("equal letters are tried once, so help comes at once for a long word too", async () => {
  let tried = 0;
  const isRight = async (word) => {
    tried++;
    return word === "zeeen";
  };
  assert.deepEqual(await helpWith(place(emptyWindows(5), 1), "ezene", isRight), { stays: [1, null, null, null, null], next: "e" });
  assert.equal(tried, 4, "the N in one of four windows");
});

test("the help stops looking soon after it has found a word, and finds the last one too", async () => {
  const triedFor = async (right) => {
    let tried = 0;
    const isRight = async (word) => {
      tried++;
      return word === right;
    };
    const { next } = await helpWith(place(emptyWindows(8), 0), "abcdefgh", isRight);
    return [next, tried];
  };
  const [next, tried] = await triedFor("abcdefhg");
  assert.equal(next, "b");
  assert.ok(tried < 1000, `${tried} of 5040 words`);
  assert.deepEqual(await triedFor("ahgfedcb"), ["h", 5040]);
});

test("there is a puzzle for every day from the app's first one on", () => {
  assert.equal(DAYS[0].date, "2026-12-14");
  assert.ok(DAYS.length > 365, `${DAYS.length} days`);
  DAYS.forEach(({ date }, i) => assert.equal(Date.parse(date), Date.parse(DAYS[0].date) + i * DAY_MS, date));
});

test("every word has the letters of the one before and one more", () => {
  for (const { date, steps } of DAYS) {
    assert.equal(steps.length, 5, date);
    steps.forEach(({ letters, fresh, first, accepted }, i) => {
      assert.ok(first.length === 1 && letters.includes(first), `${date}, word ${i + 1} starts with ${first}`);
      assert.ok(accepted.length > 0 && accepted.every((hash) => /^[0-9a-f]{10}$/.test(hash)), `${date}, word ${i + 1}`);
      if (i === 0) assert.equal(fresh, null, date);
      else assert.equal(sorted(letters.slice(0, fresh) + letters.slice(fresh + 1)), sorted(steps[i - 1].letters), `${date}, word ${i + 1}`);
    });
  }
});

test("the letters lie as in the app, and the words of the app are right", async () => {
  const { steps } = DAYS.find(({ date }) => date === PLAYED.date);
  PLAYED.letters.forEach((letters, i) => assert.equal(steps[i].letters, letters));
  for (const [i, word] of PLAYED.words.entries()) {
    assert.ok(steps[i].accepted.includes(await wordHash(PLAYED.date, word)), word);
    assert.equal(steps[i].first, word[0]);
    assert.ok(!steps[i].accepted.includes(await wordHash(PLAYED.date, steps[i].letters)), steps[i].letters);
  }
});

test("a chat gets the day and a picture, and nobody gets the answer", () => {
  for (const { date } of DAYS) {
    const html = page(date);
    const title = `KrosWoord van ${new Date(date).toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}`;
    assert.ok(html.includes(`<title>${title}</title>`), date);
    assert.ok(html.includes(`<meta property="og:title" content="${title}"`), date);
    assert.ok(html.includes(`<meta property="og:image" content="https://krosstack.com/kroswoord/${date}/preview.png"`), date);
    assert.ok(existsSync(join(DIST, "kroswoord", date, "preview.png")), date);
  }
  const html = page(PLAYED.date).toLowerCase();
  for (const word of PLAYED.words) assert.ok(!html.includes(word), word);
});

test("a puzzle opens as soon as its day has begun somewhere on earth, and not before", () => {
  const begins = Date.UTC(2026, 11, 23, 10); // Midnight on the first islands of 24 December, at UTC+14.
  assert.equal(hasBegun("2026-12-24", begins - 1), false);
  assert.equal(hasBegun("2026-12-24", begins), true);
  assert.equal(hasBegun("2026-12-24", begins + 30 * DAY_MS), true);
});

/**
 * The page at this address and every script and style it loads, also through another one: the page comes first. It has to
 * load a file of each of these kinds, so that nothing is left out unseen.
 */
function partsOf(address, kinds) {
  const parts = [readFileSync(join(DIST, address, "index.html"), "utf8")];
  const seen = new Set();
  for (const part of parts) {
    for (const [, file] of part.matchAll(/([\w.-]+\.(?:js|css))\b/g)) {
      const path = join(DIST, "_astro", file);
      if (seen.has(file) || !existsSync(path)) continue;
      seen.add(file);
      parts.push(readFileSync(path, "utf8"));
    }
  }
  for (const kind of kinds) assert.ok([...seen].some((file) => file.endsWith(kind)), `${kind} of ${address} among ${[...seen]}`);
  return parts;
}

test("every part that the page marks for its script is used by it", () => {
  const [html, ...loaded] = partsOf(addressOf(PLAYED.date), [".js", ".css"]);
  const code = loaded.join("\n");
  const marks = new Set([...html.matchAll(/\s(data-(?!astro)[a-z-]+)/g)].map((match) => match[1]));
  assert.ok(marks.has("data-android") && marks.has("data-apple"), "an iPhone gets another ending than Android");
  for (const mark of marks) {
    const inScript = mark.slice("data-".length).replace(/-(.)/g, (_, letter) => letter.toUpperCase());
    assert.ok(code.includes(`[${mark}`) || code.includes(`dataset.${inScript}`), mark);
  }
});

for (const [address, kinds] of [["/kroswoord/", [".css"]], [addressOf(PLAYED.date), [".js", ".css"]]]) test(`${address} keeps nothing on the device and asks no other server for anything`, () => {
  const source = partsOf(address, kinds).join("\n");
  for (const way of ["localStorage", "sessionStorage", "indexedDB", "cookie=", "fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket"]) {
    assert.ok(!source.includes(way), way);
  }
  // Both are only links that somebody has to tap.
  const hosts = new Set([...source.matchAll(/(?:https?:|["'(=])\/\/([\w.-]+)/g)].map((match) => match[1]));
  assert.deepEqual([...hosts].sort(), ["krosstack.com", "play.google.com"]);
  const loaded = [...source.matchAll(/<(?:script|img|link)\b[^>]*?\s(?:src|href)="((?:https?:)?\/\/[^"]*)"/g), ...source.matchAll(/(?:url\(|@import\s*)["']?((?:https?:)?\/\/[^"')]*)/g)];
  assert.deepEqual(loaded.map((match) => match[1]), [`https://krosstack.com${address}`], "only the page's own address");
});
