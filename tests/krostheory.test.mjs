// The pages of KrosTheory, as built in dist/. A friend opens one from a question in a chat, and must not meet the answer
// before choosing one.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import sharp from "sharp";
import { DIST, assertKeepsNothing, partsOf } from "./app-page.mjs";

const QUESTIONS = JSON.parse(readFileSync(new URL("../src/krostheory/questions.json", import.meta.url), "utf8"));
const HOME = "/krostheory/";
const LETTERS = ["a", "b", "c"];
const addressOf = ({ id }) => `${HOME}${id}/`;
/** The HTML of a page with its characters as people read them. */
const page = (address) =>
  readFileSync(join(DIST, address, "index.html"), "utf8").replace(/&(quot|#39|lt|gt|amp);/g, (_, name) => ({ quot: '"', "#39": "'", lt: "<", gt: ">", amp: "&" })[name]);
const main = (address) => page(address).split("<main")[1].split("</main>")[0];
/** The picture that the page shows. */
const sceneOf = (address) => readFileSync(join(DIST, main(address).match(/<img class="scene" src="([^"]*)"/)[1]));
const pictureOf = (name) => readFileSync(new URL(`../src/krostheory/pictures/${name}.webp`, import.meta.url));
const isQuestion = (address) => QUESTIONS.some((question) => addressOf(question) === address);
const EVERY_PAGE = [HOME, ...QUESTIONS.flatMap((question) => ["", ...LETTERS.map((letter) => `${letter}/`)].map((answer) => addressOf(question) + answer))];
const words = (html) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

test("every question is whole", () => {
  assert.ok(QUESTIONS.length > 50, `${QUESTIONS.length} questions`);
  assert.equal(new Set(QUESTIONS.map(({ id }) => id)).size, QUESTIONS.length);
  for (const { id, short, full, answers, right, explanation, source } of QUESTIONS) {
    assert.match(id, /^[a-z]+-\d{3}$/);
    assert.equal(new Set(answers).size, 3, id);
    assert.ok(LETTERS[right], id);
    for (const text of [short, full, explanation, source, ...answers]) assert.ok(text.trim(), id);
  }
});

test("the page of a question asks it and gives nothing of the answer", () => {
  for (const question of QUESTIONS) {
    const html = page(addressOf(question));
    const said = words(main(addressOf(question)));
    for (const text of [question.short, ...question.answers]) assert.ok(said.includes(text), `${question.id}: ${text}`);
    for (const letter of LETTERS) assert.ok(html.includes(`href="${addressOf(question)}${letter}/"`), `${question.id} ${letter}`);
    for (const hint of [question.explanation, question.source]) assert.ok(!html.includes(hint), `${question.id}: ${hint}`);
    assert.ok(sceneOf(addressOf(question)).equals(pictureOf(question.id)), `${question.id}: the picture without the answer`);
    assert.doesNotMatch(main(addressOf(question)), /juist|fout|class="lane (?!open)/i, question.id);
  }
});

test("the pages of the questions differ only in what they ask, so nothing in one of them marks the answer", () => {
  /** The page without its own question, answers and pictures. Numbers stand beside each other, and their words apart from them. */
  const shape = (question) => {
    const own = [question.full, question.short, question.answers.join(" · "), question.id, ...question.answers].reduce((html, text) => html.replaceAll(text, "…"), page(addressOf(question)));
    return own.replace(/…\.[\w-]+\.webp/g, "….webp").replace(/<b>[\d,]+<\/b> [^<]+/g, "…");
  };
  const shapes = new Map(QUESTIONS.map((question) => [shape(question), question.id]));
  const kinds = [...shapes.keys()].map((html) => html.match(/class="lanes (\w+)"/)[1]);
  assert.deepEqual(kinds.sort(), ["numbers", "sentences"], [...shapes.values()].join(", "));
});

test("a chat gets the question, the three answers and the situation, also from the address of an answer", async () => {
  const forChats = (address) => page(address).match(/<title>.*?<\/title>|<meta (?:name="description"|property="og:)[^>]*>/g).join("\n");
  for (const question of QUESTIONS) {
    const head = forChats(addressOf(question));
    assert.ok(head.includes(`<meta property="og:title" content="${question.short}"`), `${question.id}: ${head}`);
    assert.ok(head.includes(`<meta property="og:image" content="https://krosstack.com${addressOf(question)}preview.jpg"`), question.id);
    assert.ok(head.includes(`content="${question.answers.join(" · ")}"`), `${question.id}: the answers without letters`);
    for (const letter of LETTERS) assert.equal(forChats(`${addressOf(question)}${letter}/`), head, `${question.id} ${letter}`);
    const { format, width, height } = await sharp(join(DIST, addressOf(question), "preview.jpg")).metadata();
    assert.deepEqual([format, width, height], ["jpeg", 1200, 630], question.id);
  }
});

test("the picture for a chat shows the situation before the answer, and beside it only lanes", async () => {
  const pixels = (picture) => picture.removeAlpha().raw().toBuffer();
  const distance = (one, other) => one.reduce((sum, value, i) => sum + Math.abs(value - other[i]), 0) / one.length;
  for (const question of QUESTIONS) {
    const file = join(DIST, addressOf(question), "preview.jpg");
    const situation = await pixels(sharp(file).extract({ left: 0, top: 0, width: 840, height: 630 }));
    const [before, after] = await Promise.all([question.id, `${question.id}-answer`].map((name) => pixels(sharp(pictureOf(name)).resize({ width: 840, height: 630 }))));
    assert.ok(distance(situation, before) < 3, `${question.id}: ${distance(situation, before)} from its own picture`);
    // At some questions nothing moves afterwards, so both pictures are the same.
    if (distance(before, after) > 0) assert.ok(distance(situation, before) < distance(situation, after), `${question.id}: not how it ends`);
    const lanes = await pixels(sharp(file).extract({ left: 860, top: 0, width: 340, height: 630 }));
    for (let i = 0; i < lanes.length; i += 3) {
      const colours = [lanes[i], lanes[i + 1], lanes[i + 2]];
      assert.ok(Math.max(...colours) - Math.min(...colours) < 40, `${question.id}: ${colours} among the lanes, which are grey and white`);
    }
  }
});

test("the page of an answer says whether it was right, and gives the rule", () => {
  for (const question of QUESTIONS) {
    LETTERS.forEach((letter, chosen) => {
      const html = main(`${addressOf(question)}${letter}/`);
      const marks = [...html.matchAll(/class="lane (right|wrong|passed)"/g)].map((match) => match[1]);
      const expected = LETTERS.map((_, i) => (i === question.right ? "right" : i === chosen ? "wrong" : "passed"));
      assert.deepEqual(marks, expected, `${question.id} ${letter}`);
      assert.ok(words(html).includes("Juist"), `${question.id} ${letter}`);
      const theirs = [...html.matchAll(/<li class="chosen">[\s\S]*?class="letter">(\w)</g)].map((match) => match[1]);
      assert.deepEqual(theirs, [letter.toUpperCase()], `${question.id} ${letter}: the lane whose letter goes into the reply`);
      assert.ok(sceneOf(`${addressOf(question)}${letter}/`).equals(pictureOf(`${question.id}-answer`)), `${question.id} ${letter}: how it ends`);
      for (const text of [question.explanation, question.source]) assert.ok(html.includes(text), `${question.id} ${letter}: ${text}`);
      const sent = html.match(/data-share="([\s\S]*?)" hidden/)[1];
      assert.ok(sent.startsWith(`${letter.toUpperCase()}: `) && sent.includes(chosen === question.right ? "Juist!" : "Fout!"), sent);
      assert.ok(sent.endsWith(`https://krosstack.com${addressOf(question)}`), "the link asks the question and shows no answer");
    });
  }
});

/** The lanes as somebody sees them who opens the page with this behind the #: the letter, the answer and where it leads. */
function lanesWith(hash, address) {
  const html = main(address);
  const lanes = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, lane]) => {
    const parts = { ".letter": { textContent: lane.match(/class="letter">(\w)</)[1] }, a: lane.includes("<a ") ? { path: lane.match(/href="([^"]*)"/)[1], hash: "" } : null };
    return { answer: words(lane.match(/class="answer">([\s\S]*?)<\/span>/)[1]).trim(), querySelector: (what) => parts[what] };
  });
  const list = { children: [...lanes], dataset: {}, append: (lane) => list.children.push(...list.children.splice(list.children.indexOf(lane), 1)) };
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  runInNewContext(script, { document: { querySelector: () => list }, location: { hash }, addEventListener: () => {} });
  return { order: list.dataset.order, lanes: list.children.map((lane) => [lane.querySelector(".letter").textContent, lane.answer, lane.querySelector("a") && lane.querySelector("a").path + lane.querySelector("a").hash]) };
}

test("the answers stand in the order that the app put behind the #", () => {
  const question = QUESTIONS.find(({ id }) => id === "voorrang-001");
  const address = addressOf(question);
  const [first, second, third] = question.answers;
  const own = [["A", first, `${address}a/`], ["B", second, `${address}b/`], ["C", third, `${address}c/`]];
  assert.deepEqual(lanesWith("", address), { order: undefined, lanes: own });
  assert.deepEqual(lanesWith("#201", address), { order: "#201", lanes: [["A", third, `${address}c/#201`], ["B", first, `${address}a/#201`], ["C", second, `${address}b/#201`]] });
  assert.deepEqual(lanesWith("#120", `${address}b/`), { order: "#120", lanes: [["A", second, null], ["B", third, null], ["C", first, null]] });
  for (const other of ["#", "#20", "#2010", "#221", "#203", "#a", "#2,0,1", "#%32%30%31", "#constructor"]) {
    assert.deepEqual(lanesWith(other, address), { order: undefined, lanes: own }, other);
  }
});

/** What the button sends for somebody who chose the lane at this address, and what stands beside it. Runs the built script. */
async function sentFrom(address, hash) {
  const html = main(address);
  const { order, lanes } = lanesWith(hash, address);
  const chosen = words(html.match(/<li class="chosen">[\s\S]*?class="answer">([\s\S]*?)<\/span>/)[1]).trim();
  const label = { textContent: "" };
  const button = { dataset: { share: html.match(/data-share="([\s\S]*?)" hidden/)[1] }, hidden: true, querySelector: () => label, addEventListener: (_, tap) => (button.tap = tap) };
  const parts = {
    "[data-share]": button,
    "[data-reply]": { textContent: html.match(/data-reply>([\s\S]*?)<\/span>/)[1] },
    "[data-by-hand]": {},
    ".chosen .letter": { textContent: lanes.find(([, answer]) => answer === chosen)[0] },
    ".lanes": { dataset: { order } },
  };
  const sent = [];
  const globals = { document: { querySelector: (what) => parts[what] }, navigator: { share: async ({ text }) => sent.push(text) } };
  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { value, configurable: true });
  const file = html.match(/<script type="module" src="\/([^"]*)"/)[1];
  await import(`${pathToFileURL(join(DIST, file))}?${address}${encodeURIComponent(hash)}`);
  await button.tap();
  return { isShown: !button.hidden, shown: parts["[data-reply]"].textContent, sent };
}

test("a friend sends back the letter that they saw, with a link that shows the same order", async () => {
  const question = QUESTIONS.find(({ id }) => id === "voorrang-001");
  const [first] = question.answers;
  const verdict = question.right === 0 ? "Juist!" : "Fout!";
  const link = `https://krosstack.com${addressOf(question)}`;
  for (const [hash, letter] of [["", "A"], ["#201", "B"], ["#120", "C"]]) {
    const reply = `${letter}: ${first}. ${verdict}`;
    assert.deepEqual(await sentFrom(`${addressOf(question)}a/`, hash), { isShown: true, shown: reply, sent: [`${reply}\n${link}${hash}`] });
  }
});

test("one more question after each answer passes all of them", () => {
  const seen = new Set();
  let address = addressOf(QUESTIONS[0]);
  while (!seen.has(address)) {
    seen.add(address);
    address = main(`${address}a/`).match(/<a class="way signpost" href="([^"]*)"/)[1];
    assert.ok(existsSync(join(DIST, address, "index.html")), address);
  }
  assert.equal(seen.size, QUESTIONS.length);
});

test("every page says that the app is not from the government, and a question alone sends nobody to a store", () => {
  for (const address of EVERY_PAGE) {
    const html = page(address);
    assert.ok(html.includes("Geen app van de overheid"), address);
    assert.equal(html.split('href="https://play.google.com/store/apps/details?id=be.krosstack.theorie"').length - 1, isQuestion(address) ? 0 : 1, address);
  }
});

test("the page of the app says that it is about the exam in Flanders, and every link to the app that it is for Belgium", () => {
  const [head, body] = page(HOME).split("<body>");
  for (const text of [/<title>[^<]*Vlaanderen/, /<meta name="description" content="[^"]*Belgische wegcode/]) assert.match(head, text);
  assert.match(body.split("<h1")[0], /theorie-examen B in Vlaanderen/);
  for (const address of EVERY_PAGE.filter((address) => !isQuestion(address))) assert.match(page(address), /voor Android<\/a>, alleen in België\./, address);
});

test("the pages keep nothing on the device and ask no other server for anything", () => {
  for (const address of EVERY_PAGE) {
    const question = address.replace(/[abc]\/$/, "");
    assertKeepsNothing(address, question === address ? [".css"] : [".js", ".css"], { canonical: question, hosts: isQuestion(address) ? ["krosstack.com"] : ["krosstack.com", "play.google.com"] });
  }
  assert.ok(partsOf(`${addressOf(QUESTIONS[0])}b/`, [".js"]).join("\n").includes("dataset.share"), "the button to send the answer has its script");
});
