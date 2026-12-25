// Plays the puzzle on /kroswoord/<date>/. The letters lie in the street; a tapped letter flies into the first empty
// window, and a word that is right lifts the house one floor out of the street. Nothing is stored or sent.
import { emptyWindows, hasBegun, helpWith, hintText, place, replyText, takeBack, timeText, wordHash, wordIn, type Windows } from "../kroswoord/game";
import type { Step } from "../kroswoord/days";
import { groundAt, viewAt } from "../kroswoord/house";
import { one } from "./dom";
import { Glide, calm } from "./motion";

interface Puzzle {
  date: string;
  short: string;
  weekday: number;
  words: number[];
  steps: Step[];
  address: string;
}

/** How long a letter flies between the tray and its window; the styles read it as --flight. */
const FLIGHT_MS = 240;
const BETWEEN_LETTERS_MS = 35;
const BETWEEN_LIGHTS_MS = 220;
const COPIED_FOR_MS = 2500;
/** A glide counts in pixels; the drawing counts in windows. */
const PIXELS = 100;

/** So long on one word is stuck. */
const STUCK_AFTER_MS = 75_000;

const main = one(document, "main");
main.style.setProperty("--flight", `${FLIGHT_MS}ms`);
const puzzle: Puzzle = JSON.parse(main.dataset.puzzle ?? "");
// The address of a day that has not come yet leads to today's puzzle.
if (!hasBegun(puzzle.date, Date.now())) location.replace("/kroswoord/");

const scene = one<SVGSVGElement>(main, ".scene");
const town = one<SVGGElement>(main, ".town");
const tray = one(main, ".tray");
const prompt = one(main, ".prompt");
const progress = one(main, ".progress");
const clock = one(progress, ".clock");
const count = one(progress, ".count");
const stuck = one(main, ".stuck");
const giveLetter = one<HTMLButtonElement>(stuck, "button");
const clear = one<HTMLButtonElement>(main, "[data-tool=clear]");
const shuffle = one<HTMLButtonElement>(main, "[data-tool=shuffle]");
const play = one(main, ".play");
const end = one(main, ".end");

// The app is only for Android. An iPad says it is a Mac, but a Mac has no touch screen.
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
one(end, "[data-android]").hidden = isApple;
one(end, "[data-apple]").hidden = !isApple;

let solved = 0;
/** How many letters the page gave. */
let hints = 0;
let windows: Windows = emptyWindows(puzzle.words[0]);
let tiles = [...tray.querySelectorAll<HTMLButtonElement>(".tile")];
/** While a word is being judged or the house rises, nothing can be tapped. */
let isBusy = false;
let isWrong = false;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, calm.matches ? 0 : ms));
const floors = [...scene.querySelectorAll<SVGGElement>(".floor")];
const windowsOf = (floor: number) => [...floors[floor].querySelectorAll<SVGGElement>(".window")];
const step = () => puzzle.steps[solved];

// --- Time: only what passes while the page is on the screen, from the first letter on ------------------------------

let countedMs = 0;
let runningSince: number | null = null;
let ticking = 0;
/** What the clock said when the last word was found. */
let foundAtMs = 0;

const elapsedMs = () => countedMs + (runningSince === null ? 0 : performance.now() - runningSince);

function startClock(): void {
  if (runningSince !== null || document.visibilityState === "hidden") return;
  runningSince = performance.now();
  ticking = window.setInterval(showTime, 250);
}

function stopClock(): void {
  countedMs = elapsedMs();
  runningSince = null;
  clearInterval(ticking);
  showTime();
}

function showTime(): void {
  clock.textContent = timeText(elapsedMs() / 1000);
  if (stuck.hidden && !isBusy && elapsedMs() - foundAtMs > STUCK_AFTER_MS) {
    stuck.hidden = false;
    drawStill();
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") stopClock();
  else if (countedMs > 0 && solved < puzzle.words.length) startClock();
});

// --- Drawing --------------------------------------------------------------------------------------------------------

/** How a tile must move from its place in the street to lie on `target`. */
function flightTo(tile: HTMLElement, target: Element): string {
  const home = (tile.parentElement as HTMLElement).getBoundingClientRect();
  const there = target.getBoundingClientRect();
  return `translate(${there.left - home.left}px, ${there.top - home.top}px) scale(${there.width / home.width})`;
}

function draw(): void {
  const panes = windowsOf(solved);
  tiles.forEach((tile, letter) => {
    const at = windows.indexOf(letter);
    const name = step().letters[letter].toUpperCase();
    tile.classList.toggle("placed", at >= 0);
    tile.style.transform = at >= 0 ? flightTo(tile, panes[at]) : "";
    tile.setAttribute("aria-label", at >= 0 ? `Letter ${name}, tik om terug te nemen` : labelOf(letter));
  });
  const loose = windows.filter((letter) => letter === null).length;
  clear.disabled = loose === windows.length;
  clear.classList.toggle("wanted", isWrong);
  shuffle.disabled = loose < 2;
  prompt.classList.toggle("wrong", isWrong);
  prompt.textContent = promptText();
}

/** After the page itself moved: the tiles are placed in pixels, so they jump along instead of flying. */
function drawStill(): void {
  tray.classList.add("still");
  draw();
  tray.getBoundingClientRect();
  tray.classList.remove("still");
}

function promptText(): string {
  if (isWrong) return "Dat woord kennen we niet";
  const { fresh, letters } = step();
  return fresh === null ? "Maak een woord met alle letters" : `Zelfde letters, plus een ${letters[fresh].toUpperCase()}`;
}

function labelOf(letter: number): string {
  const name = step().letters[letter].toUpperCase();
  return step().fresh === letter ? `Nieuwe letter ${name}` : `Letter ${name}`;
}

const view = (found: number) => {
  const [, , width] = viewAt(puzzle.words, found);
  return [width * PIXELS, groundAt(puzzle.words, found) * PIXELS];
};
const [, roof] = viewAt(puzzle.words, 0);
const camera = new Glide(view(0), undefined, ([width, ground]) => {
  scene.setAttribute("viewBox", [-width / 2, roof * PIXELS, width, ground - roof * PIXELS].map((value) => value / PIXELS).join(" "));
  town.setAttribute("transform", `translate(0 ${ground / PIXELS})`);
});

/** Lifts the house until the floor for the next word stands on the street, or at the end the ground floor. */
function rise(): Promise<void> {
  floors[solved]?.removeAttribute("visibility");
  return new Promise((resolve) => {
    camera.to(view(solved), resolve);
    if (calm.matches) camera.arrive();
  });
}

/** Writes the word that was found in the windows of its floor, where the tiles lie now. */
function moveIn(): void {
  const { letters, fresh } = step();
  windowsOf(solved).forEach((pane, at) => {
    const letter = windows[at] as number;
    const glass = one<SVGRectElement>(pane, "rect");
    const [x, y] = [glass.getAttribute("x"), glass.getAttribute("y")];
    const drawing = document.createElementNS(scene.namespaceURI, "use") as SVGUseElement;
    drawing.setAttribute("href", `#letter-${letters[letter]}`);
    drawing.setAttribute("transform", `translate(${x} ${y})`);
    pane.classList.add(letter === fresh ? "fresh" : "lit");
    pane.replaceChildren(glass, drawing);
  });
}

function newTile(letter: string, isFresh: boolean): HTMLButtonElement {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = isFresh ? "tile fresh" : "tile";
  const face = one<SVGSVGElement>(tiles[0], "svg").cloneNode(true) as SVGSVGElement;
  one(face, "use").setAttribute("href", `#letter-${letter}`);
  tile.append(face);
  return tile;
}

/** The letters of the word above fall into the street, and the new one comes last. */
async function dropLetters(): Promise<void> {
  const above = [...puzzle.steps[solved - 1].letters];
  const from = previous.map((letter, at) => ({ letter: above[letter as number], pane: windowsOf(solved - 1)[at] }));
  const { letters, fresh } = step();
  tiles = [...letters].map((letter, i) => newTile(letter, i === fresh));
  tray.style.setProperty("--columns", String(letters.length > 6 ? Math.ceil(letters.length / 2) : letters.length));
  tray.replaceChildren(
    ...tiles.map((tile) => {
      const spot = document.createElement("li");
      spot.append(tile);
      return spot;
    }),
  );
  draw();
  if (calm.matches) return;
  const falls = tiles.map((tile, i) => {
    const taken = from.findIndex(({ letter }) => letter === letters[i]);
    const isNew = i === fresh || taken < 0;
    const start = isNew ? "scale(0)" : flightTo(tile, one(from.splice(taken, 1)[0].pane, "rect"));
    const delay = isNew ? FLIGHT_MS + letters.length * BETWEEN_LETTERS_MS : i * BETWEEN_LETTERS_MS;
    return tile.animate([{ transform: start }, { transform: "none" }], {
      duration: FLIGHT_MS * 1.6,
      delay,
      easing: "cubic-bezier(.3, 1.3, .5, 1)",
      fill: "backwards",
    }).finished;
  });
  await Promise.all(falls);
}

// --- Playing --------------------------------------------------------------------------------------------------------

/** The windows of the last word that was found. */
let previous: Windows = [];

const isRight = async (word: string) => step().accepted.includes(await wordHash(puzzle.date, word));

async function judge(word: string): Promise<void> {
  isBusy = true;
  const [isFound] = await Promise.all([isRight(word), pause(FLIGHT_MS)]);
  if (!isFound) {
    isWrong = true;
    draw();
    tray.classList.add("shaking");
    isBusy = false;
    return;
  }
  moveIn();
  previous = windows;
  tray.replaceChildren();
  solved++;
  stuck.hidden = true;
  stuck.replaceChildren(giveLetter);
  one(giveLetter, "[data-hints]").textContent = hintText(hints + 1);
  foundAtMs = elapsedMs();
  if (solved === puzzle.words.length) return finish();
  count.textContent = `${solved + 1}/${puzzle.words.length}`;
  count.setAttribute("aria-label", `Woord ${solved + 1} van ${puzzle.words.length}`);
  windows = emptyWindows(puzzle.words[solved]);
  await rise();
  await dropLetters();
  isBusy = false;
}

function change(next: Windows): void {
  if (isBusy || next === windows) return;
  startClock();
  windows = next;
  isWrong = false;
  tray.classList.remove("shaking");
  draw();
  const word = wordIn(windows, step().letters);
  if (word !== null) void judge(word);
}

tray.addEventListener("click", (event) => {
  const letter = tiles.indexOf((event.target as Element).closest(".tile") as HTMLButtonElement);
  if (letter < 0) return;
  change(windows.includes(letter) ? takeBack(windows, letter) : place(windows, letter));
});
clear.addEventListener("click", () => change(emptyWindows(windows.length)));
giveLetter.addEventListener("click", async () => {
  if (isBusy) return;
  isBusy = true;
  const { first, letters } = step();
  const { stays, next } = await helpWith(windows, letters, isRight);
  isBusy = false;
  hints++;
  const given = next ?? first;
  // Other words than the app's may be right too, so the first letter is advice.
  stuck.textContent = next === null ? `Begin eens met een ${given.toUpperCase()}` : `Zo zit je goed. Nu een ${given.toUpperCase()}`;
  drawStill();
  change(stays);
  tiles[[...letters].findIndex((each, i) => each === given && !stays.includes(i))].focus({ preventScroll: true });
});
shuffle.addEventListener("click", () => {
  if (isBusy) return;
  const spots = [...tray.children];
  const before = tiles.map((tile) => tile.getBoundingClientRect());
  spots.push(spots.shift() as Element);
  for (let i = spots.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [spots[i], spots[other]] = [spots[other], spots[i]];
  }
  tray.replaceChildren(...spots);
  drawStill();
  tiles.forEach((tile, i) => {
    const after = tile.getBoundingClientRect();
    if (windows.includes(i) || calm.matches) return;
    const start = `translate(${before[i].left - after.left}px, ${before[i].top - after.top}px)`;
    tile.animate([{ transform: start }, { transform: "none" }], { duration: FLIGHT_MS, easing: "ease-out" });
  });
});

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || solved === puzzle.words.length) return;
  if (event.key === "Backspace") {
    const last = windows.findLast((letter) => letter !== null);
    if (last !== undefined && last !== null) change(takeBack(windows, last));
    return;
  }
  const letter = [...step().letters].findIndex((each, i) => each === event.key.toLowerCase() && !windows.includes(i));
  if (letter >= 0) change(place(windows, letter));
});

addEventListener("resize", () => {
  if (!isBusy && solved < puzzle.words.length) drawStill();
});

// --- The end --------------------------------------------------------------------------------------------------------

async function finish(): Promise<void> {
  stopClock();
  const seconds = countedMs / 1000;
  one(end, "[data-time]").textContent = timeText(seconds);
  play.hidden = true;
  progress.hidden = true;
  await rise();
  scene.classList.add("dark");
  document.documentElement.classList.add("night");
  const nightSky = getComputedStyle(document.documentElement).getPropertyValue("--sky");
  for (const bar of document.querySelectorAll<HTMLMetaElement>("meta[name=theme-color]")) bar.content = nightSky;
  await pause(BETWEEN_LIGHTS_MS * 3);
  for (let floor = 0; floor < puzzle.words.length; floor++) {
    windowsOf(floor).forEach((pane) => pane.classList.add("on"));
    await pause(BETWEEN_LIGHTS_MS);
  }
  scene.classList.add("open");
  end.hidden = false;
  const share = one<HTMLButtonElement>(end, "[data-share]");
  share.focus({ preventScroll: true });
  prepareShare(share, replyText({ ...puzzle, day: puzzle.short, hints, seconds }));
}

type Outcome = "sent" | "copied" | "refused";

/** Offers the text to the visitor's apps, or copies it. Some browsers inside an app allow neither. */
async function send(text: string): Promise<Outcome> {
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return "sent";
    }
  } catch (problem) {
    if (problem instanceof DOMException && problem.name === "AbortError") return "sent"; // Closed by the visitor.
    console.warn("Sharing did not work, so the text is copied", problem);
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch (problem) {
    console.warn("Copying did not work, so the text is shown", problem);
    return "refused";
  }
}

function prepareShare(share: HTMLButtonElement, text: string): void {
  const label = one(share, "[data-share-label]");
  const wording = label.textContent;
  const byHand = one(end, "[data-by-hand]");
  share.addEventListener("click", async () => {
    const outcome = await send(text);
    if (outcome === "copied") {
      label.textContent = "Gekopieerd, plak het in je chat";
      setTimeout(() => (label.textContent = wording), COPIED_FOR_MS);
    } else if (outcome === "refused") {
      one(byHand, "pre").textContent = text;
      byHand.hidden = false;
    }
  });
}
