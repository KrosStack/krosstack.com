// KrosWoord on the website: the rules of a word, the data that comes from the app, and the built pages in dist/ (run
// `npm run build` first). A shared link must show the same letters as the app, and never the answer.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { emptyWindows, place, shareText, takeBack, timeText, wordHash, wordIn } from "../src/kroswoord/game.ts";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const DAYS = JSON.parse(readFileSync(new URL("../src/kroswoord/days.json", import.meta.url), "utf8"));
const DAY_MS = 24 * 60 * 60 * 1000;
/** A puzzle that everybody could play already, as the app shows it. */
const PLAYED = {
  date: "2026-12-24",
  letters: ["rgeb", "engbr"],
  words: ["berg", "breng", "bergen", "geboren", "bezorgen"],
};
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

test("a result reads as in the app, with another colour for the new letter", () => {
  const result = { question: "Welk woord maak jij van R G E B?", day: "24/12", weekday: 4, words: [4, 5, 6, 7, 8], seconds: 98, address: "https://krosstack.com/kroswoord/2026-12-24/" };
  assert.equal(
    shareText(result),
    [
      "Welk woord maak jij van R G E B?",
      "🟧🟧🟧🟧",
      "🟧🟧🟧🟧🟦",
      "🟧🟧🟧🟧🟧🟦",
      "🟧🟧🟧🟧🟧🟧🟦",
      "🟧🟧🟧🟧🟧🟧🟧🟦",
      "KrosWoord 24/12: alle vijf in 1:38, zonder hints",
      "https://krosstack.com/kroswoord/2026-12-24/",
    ].join("\n"),
  );
  assert.equal(shareText({ ...result, weekday: 1, words: [4, 5] }).split("\n")[2], "🟦🟦🟦🟦🟨", "the blue house of Monday");
});

test("there is a puzzle for every day from the app's first one on", () => {
  assert.equal(DAYS[0].date, "2026-12-14");
  assert.ok(DAYS.length > 365, `${DAYS.length} days`);
  DAYS.forEach(({ date }, i) => assert.equal(Date.parse(date), Date.parse(DAYS[0].date) + i * DAY_MS, date));
});

test("every word has the letters of the one before and one more", () => {
  for (const { date, steps } of DAYS) {
    assert.equal(steps.length, 5, date);
    steps.forEach(({ letters, fresh, accepted }, i) => {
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
    assert.ok(!steps[i].accepted.includes(await wordHash(PLAYED.date, steps[i].letters)), steps[i].letters);
  }
});

test("a chat gets the question and a picture, and nobody gets the answer", () => {
  for (const { date, steps } of DAYS) {
    const html = page(date);
    const question = `Welk woord maak jij van ${[...steps[0].letters.toUpperCase()].join(" ")}?`;
    assert.ok(html.includes(`<title>${question}</title>`), date);
    assert.ok(html.includes(`<meta property="og:title" content="${question}"`), date);
    assert.ok(html.includes(`<meta property="og:image" content="https://krosstack.com/kroswoord/${date}/preview.png"`), date);
    assert.ok(existsSync(join(DIST, "kroswoord", date, "preview.png")), date);
  }
  const html = page(PLAYED.date).toLowerCase();
  for (const word of PLAYED.words) assert.ok(!html.includes(word), word);
});

test("the pages keep nothing on the device and ask no other server for anything", () => {
  const scripts = readdirSync(join(DIST, "_astro")).filter((file) => file.endsWith(".js") && page(PLAYED.date).includes(file));
  assert.ok(scripts.length > 0);
  const source = page(PLAYED.date) + scripts.map((file) => readFileSync(join(DIST, "_astro", file), "utf8")).join("\n");
  for (const way of ["localStorage", "sessionStorage", "indexedDB", "cookie", "fetch(", "XMLHttpRequest", "sendBeacon"]) {
    assert.ok(!source.includes(way), way);
  }
  const loaded = [...page(PLAYED.date).matchAll(/<(?:script|img|link)\b[^>]*?\s(?:src|href)="(https?:[^"]*)"/g)].map((match) => match[1]);
  assert.deepEqual(loaded, [`https://krosstack.com/kroswoord/${PLAYED.date}/`], "only the page's own address");
});
