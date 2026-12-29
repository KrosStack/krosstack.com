// Te Gjyshi on the website: the hands that come from the app, and the built pages in dist/ (run `npm run build` first).
// A shared link must show the same cards as the app, and the same last day.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import sharp from "sharp";
import { line } from "../src/tegjyshi/letters.ts";
import { pointsIn, scoreText, withoutPoints } from "../src/tegjyshi/score.ts";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const HANDS = JSON.parse(readFileSync(new URL("../src/tegjyshi/hands.json", import.meta.url), "utf8"));
const DAY_MS = 24 * 60 * 60 * 1000;
const HOMES = { sq: "tegjyshi", en: "tegjyshi/en" };
/** How many cards a player can hold at the start of each game. Murlan deals all 54 cards to four players. */
const DEALT = { murlan: [13, 14], xing: [4], spathi: [4], katesh: [13], five_hundred: [8] };
/** The five days that the app's own SavedDataTest pins, from 2026-12-23 on. */
const PINNED = [
  ["murlan", "2s 6s 8s 9s Js 4h Qh Ah 7c Ac 7d 9d Kd"],
  ["xing", "9h Ac 10d Ad"],
  ["spathi", "7s 4h Qh 4c"],
  ["katesh", "3s 4s 9s 10s Js 7h 8h Kh 3c 8c 5d Jd Kd"],
  ["five_hundred", "4s Js 8h 4c 9c 10c 7d 8d"],
];
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const SUITS = ["s", "h", "c", "d"];
const byValue = (ranks) => ranks.flatMap((rank) => SUITS.map((suit) => rank + suit));
const bySuit = SUITS.flatMap((suit) => RANKS.map((rank) => rank + suit));
/** All cards from left to right as the app would hold them. A two is high in murlan, and an ace is low in spathi. */
const ORDER = {
  murlan: [...byValue([...RANKS.slice(1), "2"]), "bj", "rj"],
  xing: byValue(RANKS),
  spathi: byValue(["A", ...RANKS.slice(0, -1)]),
  katesh: bySuit,
  five_hundred: bySuit,
};
const SHARED = "2026-12-23";
const page = (language, date) => readFileSync(join(DIST, HOMES[language], date, "index.html"), "utf8");
const sorted = (cards) => cards.split(" ").sort();

test("the five days that the app pins have the same cards here", () => {
  const from = HANDS.findIndex(({ date }) => date === SHARED);
  assert.deepEqual(
    HANDS.slice(from, from + PINNED.length).map(({ game, cards }) => [game, sorted(cards)]),
    PINNED.map(([game, cards]) => [game, sorted(cards)]),
  );
});

test("the cards of a hand lie in the order of the app", () => {
  for (const { date, game, cards } of HANDS) {
    const held = new Set(cards.split(" "));
    assert.equal(cards, ORDER[game].filter((card) => held.has(card)).join(" "), `${date}, ${game}`);
  }
  assert.equal(HANDS.find(({ date }) => date === "2026-12-30").cards, "As 5s Qs Qh");
});

test("there is a whole hand for every day", () => {
  assert.ok(HANDS.length > 365, `${HANDS.length} days`);
  HANDS.forEach(({ date, game, cards }, i) => {
    assert.equal(Date.parse(date), Date.parse(HANDS[0].date) + i * DAY_MS, date);
    const all = cards.split(" ");
    assert.ok(DEALT[game].includes(all.length), `${date}, ${game}: ${all.length} cards`);
    assert.equal(new Set(all).size, all.length, `${date} has a card twice`);
    for (const card of all) assert.match(card, /^(?:(?:[2-9]|10|[JQKA])[shcd]|[rb]j)$/, date);
  });
});

test("a chat gets the day, the last day and a picture, in the language of the link", () => {
  const months = { sq: "dhjetor", en: "December" };
  const titles = { sq: "Dora e ditës: murlan, 23 dhjetor", en: "Hand of the day: murlan, 23 December" };
  for (const language of Object.keys(HOMES)) {
    const html = page(language, SHARED);
    const address = `https://krosstack.com/${HOMES[language]}/${SHARED}/`;
    assert.ok(html.includes(`<html lang="${language}"`), language);
    assert.ok(html.includes(`<meta property="og:title" content="${titles[language]}"`), language);
    assert.match(html, new RegExp(`<meta property="og:description" content="[^"]*30 ${months[language]}\\.`), "seven days later");
    assert.ok(html.includes(`<meta property="og:url" content="${address}"`), language);
    assert.ok(html.includes(`<meta property="og:image" content="${address}preview.jpg"`), language);
  }
  for (const { date } of HANDS) for (const home of Object.values(HOMES)) assert.ok(existsSync(join(DIST, home, date, "preview.jpg")), `${home}/${date}`);
});

test("the page says that the hand is played in the app, and that it is free", () => {
  assert.match(page("sq", SHARED), /Luhet në aplikacion, falas\./);
  assert.match(page("en", SHARED), /You play it in the app, for free\./);
});

test("the goal is that of the one deal that a hand of the day is", () => {
  assert.match(page("en", "2026-12-26"), /5 katësh: the pig −16, queens −4, hearts −2, every trick \+2\./);
  assert.match(page("sq", "2026-12-26"), /5 katësh: derri −16, çupat −4, kupat −2, çdo dorë \+2\./);
  assert.match(page("sq", "2026-12-27"), /Pesëqindësh: shtro treshe e rreshta\./);
});

test("the dare is asked while the hand can be played, and no longer after that", () => {
  const html = page("en", SHARED);
  for (const [state, hidden, words] of [["open", "", "<span>Can you beat me</span> <span>at murlan\\?</span>"], ["over", " hidden", "This hand is over"], ["open", "", "with these cards"], ["over", " hidden", "See today’s hand"]]) {
    assert.match(html, new RegExp(`data-${state}(?:="[^"]*")?${hidden}[^>]*>${words}<`), words);
  }
});

test("the sender's points are said as the app says them", () => {
  const said = [
    [3, "murlan", "I came first.", "Zura vendin e parë."],
    [0, "murlan", "I came last.", "Mbeta në fund."],
    [12, "xing", "I made 12 points.", "Bëra 12 pikë."],
    [1, "spathi", "I made 1 point.", "Bëra 1 pikë."],
    [14, "katesh", "I made +14 points.", "Bëra +14 pikë."],
    [-8, "katesh", "I made −8 points.", "Bëra −8 pikë."],
    [0, "katesh", "I made 0 points.", "Bëra 0 pikë."],
  ];
  for (const [points, game, en, sq] of said) assert.deepEqual([scoreText(points, game, "en"), scoreText(points, game, "sq")], [en, sq]);
});

test("a link can only change the points to others that the game can give", () => {
  assert.deepEqual(["#3", "#0", "#4", "#-1"].map((hash) => pointsIn(hash, "murlan")), [3, 0, null, null]);
  assert.deepEqual([pointsIn("#12", "xing"), pointsIn("#-8", "katesh")], [12, -8]);
  // The fewest and the most that the app's own engine gave in thousands of hands.
  const played = { murlan: [0, 3], xing: [0, 86], spathi: [0, 5], katesh: [-46, 12], five_hundred: [-110, 295] };
  for (const [game, range] of Object.entries(played)) assert.deepEqual(range.map((points) => pointsIn(`#${points}`, game)), range, game);
  assert.deepEqual([pointsIn("#6", "spathi"), pointsIn("#-49", "katesh"), pointsIn("#17", "katesh"), pointsIn("#267", "xing")], [null, null, null, null]);
  for (const hash of ["", "#", "#012", "#+12", "#-0", "#1e1", "#12 ", "#1.5", "#9999", "#%31", "#12&x", "#<b>12</b>", "#١٢"]) assert.equal(pointsIn(hash, "xing"), null, hash);
});

test("a hand that somebody sends on goes without the points of the one who sent it", () => {
  for (const extra of ["#12", "?fbclid=1#-8", ""]) assert.equal(withoutPoints(`https://krosstack.com/tegjyshi/2026-12-23/${extra}`), "https://krosstack.com/tegjyshi/2026-12-23/");
  assert.match(partsOf("en", SHARED)[0], /navigator\.share\(\{text:[^,]+,url:(?!location)/);
});

test("Android may open the link of a hand in the app, and no other page", () => {
  const [{ relation, target }, ...others] = JSON.parse(readFileSync(join(DIST, ".well-known", "assetlinks.json"), "utf8"));
  assert.deepEqual([relation, target.namespace, target.package_name, others], [["delegate_permission/common.handle_all_urls"], "android_app", "be.krosstack.tegjyshi", []]);
  // One key for Android 8 to 16, and two for Android 17.
  assert.equal(new Set(target.sha256_cert_fingerprints).size, 3);
  for (const key of target.sha256_cert_fingerprints) assert.match(key, /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/);
  // The app takes every address below its two homes that begins with a 2.
  for (const home of Object.values(HOMES)) for (const name of readdirSync(join(DIST, home)).filter((each) => each.startsWith("2"))) assert.match(name, /^\d{4}-\d\d-\d\d$/, home);
});

test("the page has a place for the points, and says how to find a hand of an earlier day", () => {
  assert.match(page("en", SHARED), /<p data-open data-score[^>]*>with these cards<\/p>/);
  assert.match(page("en", SHARED), /data-open data-android[^>]*>In the app, open “Gifts” and then “Hand of the day”\. After 23 December, turn the calendar there back to that day\.</);
});

test("an iPhone gets the last day too, and hears that the app is only for Android", () => {
  const html = page("en", SHARED);
  assert.match(html, /data-apple hidden[^>]*>You have until 30 December\.</);
  assert.match(html, /data-apple hidden[^>]*>Only for Android, not for iPhone\.</);
});

test("the picture has the size that the page promises", async () => {
  for (const place of ["", SHARED]) {
    for (const [language, home] of Object.entries(HOMES)) {
      const { width, height, format } = await sharp(join(DIST, home, place, "preview.jpg")).metadata();
      const html = page(language, place);
      const promised = ["width", "height"].map((side) => Number(html.match(new RegExp(`og:image:${side}" content="(\\d+)"`))?.[1]));
      assert.deepEqual([format, width, height], ["jpeg", ...promised], `${home}/${place}`);
    }
  }
});

test("a hand shows its own cards, from left to right", () => {
  const faces = fileURLToPath(new URL("../src/tegjyshi/faces/", import.meta.url));
  const names = [...SUITS, "bj", "rj"];
  assert.deepEqual(readdirSync(faces).sort(), names.map((name) => `${name}.webp`).sort());
  const nameOf = (address) => names.find((name) => readFileSync(join(faces, `${name}.webp`)).equals(readFileSync(join(DIST, address))));
  // The second day has both jokers.
  const dates = [SHARED, "2027-01-12", ...HANDS.slice(0, 40).map(({ date }) => date)];
  const shapeOf = (rank) => line({ text: rank, x: 0, baseline: 0, size: 1, fill: "" }).match(/<path.*\/>/)[0];
  for (const date of dates) {
    const svg = page("en", date).match(/<svg class="hand"[^>]*>([^]*?)<\/svg>/)[1];
    // Every card begins with its shadow.
    const shown = svg.split(/(?=<g transform="translate\([^"]+"><rect x="-0\.6")/);
    const places = shown.map((card) => card.match(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/).slice(1).map(Number));
    const isCovered = (i) => places[i + 1]?.[1] === places[i][1] && places[i + 1][0] - places[i][0] < 100 * places[i][2];
    const cards = HANDS.find((hand) => hand.date === date).cards.split(" ");
    assert.equal(shown.length, cards.length, date);
    cards.forEach((card, i) => {
      const pictures = [...shown[i].matchAll(/<image [^>]*href="([^"]+)"/g)].map((match) => nameOf(match[1]));
      if (card === "bj" || card === "rj") {
        assert.deepEqual(pictures, [card], date);
        assert.ok(!shown[i].includes("<path"), `${date}: ${card}`);
        return;
      }
      // A card that the next one covers has only the small sign.
      const suit = card.slice(-1);
      assert.deepEqual(pictures, isCovered(i) ? [suit] : [suit, suit], `${date}: ${card}`);
      assert.ok(shown[i].includes(shapeOf(card.slice(0, -1))), `${date}: ${card} has another value`);
      assert.equal(shown[i].match(/<g fill="(#\w+)"/)[1], "hd".includes(suit) ? "#cb1520" : "#17161a", `${date}: ${card}`);
    });
  }
});

test("the picture for a chat has printed cards on it", async () => {
  // A face that can't be read leaves a blank card behind, and no error. This hand has a nine of hearts and two diamonds.
  const { data, info } = await sharp(join(DIST, HOMES.en, "2026-12-24", "preview.jpg")).extract({ left: 0, top: 300, width: 1200, height: 330 }).raw().toBuffer({ resolveWithObject: true });
  let red = 0;
  for (let i = 0; i < data.length; i += info.channels) if (data[i] > 160 && data[i + 1] < 70 && data[i + 2] < 70) red++;
  assert.ok(red > 0.02 * info.width * info.height, `${red} red dots`);
});

test("every card of a hand is read aloud", () => {
  const label = (language) => page(language, SHARED).match(/role="img" aria-label="([^"]*)"/)?.[1].split(": ")[1].split(", ");
  assert.equal(label("en").length, 13);
  assert.ok(label("en").includes("queen of hearts") && label("en").includes("ace of clubs"), label("en").join());
  assert.equal(label("sq").length, 13);
  assert.ok(label("sq").includes("çupë kupë") && label("sq").includes("as spathi"), label("sq").join());
});

/** The page of a hand, which has its small script in it, and every other script and style that it loads. */
function partsOf(language, date) {
  const html = page(language, date);
  const loaded = [...new Set([...html.matchAll(/\/_astro\/([\w.@-]+\.(?:js|css))/g)].map((match) => match[1]))];
  assert.match(html, /<script type="module">(?:(?!<\/script>)[^])*userAgent/, "the script that knows the day and the device");
  assert.ok(loaded.some((file) => file.endsWith(".css")), loaded.join());
  return [html, ...loaded.map((file) => readFileSync(join(DIST, "_astro", file), "utf8"))];
}

test("every page leads to the privacy policy of the game in its own language, and that one to the other language", () => {
  for (const [language, home] of Object.entries(HOMES)) {
    for (const date of ["", SHARED]) assert.ok(page(language, date).includes(`href="/${home}/privacy/"`), `${home} ${date}`);
    const policy = page(language, "privacy");
    assert.match(policy, new RegExp(`<html lang="${language}">`));
    for (const other of Object.values(HOMES).filter((each) => each !== home)) assert.ok(policy.includes(`<a href="/${other}/privacy/"`), `${home} to ${other}`);
  }
});

test("the pages keep nothing on the device and ask no other server for anything", () => {
  for (const language of Object.keys(HOMES)) {
    const source = partsOf(language, SHARED).join("\n").replaceAll("http://www.w3.org/2000/svg", "").replaceAll("http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg", "");
    for (const way of ["localStorage", "sessionStorage", "indexedDB", "cookie=", "fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket", "import("]) {
      assert.ok(!source.includes(way), way);
    }
    // The page's own address, and Google Play as a link that somebody has to tap.
    const hosts = new Set([...source.matchAll(/(?:https?:|["'(=])\/\/([\w.-]+)/g)].map((match) => match[1]));
    assert.deepEqual([...hosts].sort(), ["krosstack.com", "play.google.com"], language);
  }
});
