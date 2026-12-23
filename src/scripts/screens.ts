// The screens a match can be shown on. The phone follows KrosCourt's own screen (MatchScreen.kt and Theme.kt); the
// browser page and the court monitor exist only on this website.
import { one } from "./dom";
import { NAMES, SIDES, bannerText, setsText, type Change, type Match } from "./match";
import { calm } from "./motion";
import { SETS_TO_WIN, type Score, type Side } from "./padel";
import { TEXT, fill } from "./texts";

/** Shows a score on one screen. */
export type Draw = (score: Score, change: Change) => void;

const ROLL_MS = 180;
const LIGHT_MS = 450;
const LIGHT = 0.22;

const words = TEXT.match;
const escaped = (text: string) => text.replace(/&/g, "&amp;");

const UNDO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 19V12a5 5 0 0 1 10 0v2M3.5 15.5 7 19l3.500-3.500" fill="none" stroke="currentColor" stroke-width="1.800"/></svg>`;
const CROSS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;

const teamName = (side: Side) => `<span class="full">${escaped(NAMES[side])}</span><span class="short">${words.side[side]}</span>`;
const pointButton = (side: Side, inside: string) =>
  `<button type="button" class="zone ${side}" data-point="${side}" aria-label="${escaped(fill(words.point, { side: NAMES[side] }))}">${inside}</button>`;
const serve = (side: Side) => `<i class="serve" data-serve="${side}"></i>`;
const digits = (side: Side) => `<span class="digits" data-digits="${side}"></span>`;
const pill = (side: Side) => `<span class="pill" data-games="${side}"></span>`;

const phoneSide = (side: Side) =>
  pointButton(
    side,
    `<span class="name-row">${serve(side)}<span class="team">${teamName(side)}</span><span class="sets" data-sets="${side}"></span></span>${digits(side)}${pill(side)}`,
  );
const PHONE = `
  <div class="app phone-app">
    ${phoneSide("them")}
    <div class="strip">
      <button type="button" data-undo aria-label="${words.undoLast}">${UNDO}</button>
      <span data-strip></span>
      <button type="button" data-end aria-label="${words.end}">${CROSS}</button>
    </div>
    ${phoneSide("us")}
    <div class="result" hidden>
      <strong data-won></strong><span class="result-sets" data-result-sets></span>
      <dl data-stats></dl>
      <button type="button" class="done" data-end>${words.done}</button>
      <button type="button" class="again" data-undo>${words.undo}</button>
    </div>
  </div>`;

const tableRow = (side: Side) =>
  pointButton(
    side,
    `${serve(side)}<span class="team">${teamName(side)}</span><span class="cells" data-cells="${side}"></span>${digits(side)}`,
  );
const BROWSER = `
  <div class="page">
    ${tableRow("us")}${tableRow("them")}
    <svg class="run" preserveAspectRatio="none" viewBox="0 0 100 40" aria-hidden="true"><path class="zero"/><path class="fill"/><path class="lead"/></svg>
  </div>`;

const boardSide = (side: Side) => pointButton(side, `<span class="team">${teamName(side)}</span>${pill(side)}${digits(side)}`);
const MONITOR = `
  <div class="board">
    ${boardSide("them")}
    <div class="ticker" data-strip></div>
    ${boardSide("us")}
  </div>`;

/** The phone moves like the app does. */
export function phone(box: HTMLElement, match: Match): Draw {
  fillBox(box, PHONE, match);
  return (score, change) => {
    const moves = change.kind !== "load" && !calm.matches;
    for (const side of SIDES) {
      // The result covers the last score, so that stays as it is underneath.
      if (!score.winner) roll(one(box, `[data-digits=${side}]`), score.labels[side], moves);
      drawServe(box, side, score);
      drawGames(box, side, score);
      const sets = Array.from({ length: SETS_TO_WIN }, (_, i) => `<i class="${i < score[side].setsWon ? "on" : ""}"></i>`);
      one(box, `[data-sets=${side}]`).innerHTML = sets.join("");
    }
    if (moves && change.kind === "score") flash(one(box, `.zone.${change.side}`));
    drawStrip(box, score);
    drawResult(box, score);
    one<HTMLButtonElement>(box, ".strip [data-undo]").disabled = !match.history.length;
  };
}

/** Here the ball brings the new score, and it is there at once. */
export function monitor(box: HTMLElement, match: Match): Draw {
  fillBox(box, MONITOR, match);
  return (score) => {
    for (const side of SIDES) {
      drawPoints(box, side, score);
      drawGames(box, side, score);
    }
    drawStrip(box, score);
    if (score.winner) one(box, "[data-strip]").textContent = fill(words.winners, { side: NAMES[score.winner] });
  };
}

/** The web page: the score as a table, and who was ahead after every point of the match. */
export function browser(box: HTMLElement, match: Match): Draw {
  fillBox(box, BROWSER, match);
  return (score) => {
    for (const side of SIDES) {
      drawPoints(box, side, score);
      drawServe(box, side, score);
      const games = score.sets.map((set) => set[side]);
      if (!score.winner) games.push(score[side].games);
      one(box, `[data-cells=${side}]`).innerHTML = games.map((n) => `<b>${n}</b>`).join("");
    }
    drawLead(box, match.history);
  };
}

function fillBox(box: HTMLElement, html: string, match: Match): void {
  box.innerHTML = html;
  box.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (!button) return;
    if (button.dataset.point) match.add(button.dataset.point as Side);
    else if ("undo" in button.dataset) match.undo();
    else if ("end" in button.dataset) match.restart();
  });
}

function drawPoints(box: HTMLElement, side: Side, score: Score): void {
  const points = one(box, `[data-digits=${side}]`);
  points.classList.toggle("won", score.winner === side);
  points.classList.toggle("lost", score.winner !== null && score.winner !== side);
  const outcome = score.winner === side ? words.won : words.lost;
  roll(points, score.winner ? outcome : score.labels[side], false);
}

function drawServe(box: HTMLElement, side: Side, score: Score): void {
  one(box, `[data-serve=${side}]`).classList.toggle("on", score.server === side && !score.winner);
}

function drawGames(box: HTMLElement, side: Side, score: Score): void {
  one(box, `[data-games=${side}]`).textContent = String(score[side].games);
}

function drawStrip(box: HTMLElement, score: Score): void {
  const place = one(box, "[data-strip]");
  const banner = bannerText(score);
  place.textContent = banner ?? (setsText(score) || words.sport);
  place.classList.toggle("banner", banner !== null);
}

function drawResult(box: HTMLElement, score: Score): void {
  const result = one(box, ".result");
  result.hidden = !score.winner;
  if (!score.winner) return;
  one(result, "[data-won]").textContent = words.result[score.winner];
  one(result, "[data-result-sets]").textContent = setsText(score);
  const line = (key: keyof typeof words.stats) => {
    const [us, them] = [score.us[key], score.them[key]];
    return `<div><dd class="${us > them ? "better" : ""}">${us}</dd><dt>${words.stats[key]}</dt><dd class="${them > us ? "better" : ""}">${them}</dd></div>`;
  };
  one(result, "[data-stats]").innerHTML = line("pointsWon") + line("breaks") + line("bestRun");
}

function drawLead(box: HTMLElement, points: readonly Side[]): void {
  const [width, height, edge] = [100, 36, 2];
  const leads = [0];
  for (const side of points) leads.push(leads[leads.length - 1] + (side === "us" ? 1 : -1));
  const highest = Math.max(3, ...leads);
  const lowest = Math.min(-1, ...leads);
  const x = (i: number) => ((i / Math.max(1, leads.length - 1)) * width).toFixed(2);
  const y = (lead: number) => (edge + ((highest - lead) / (highest - lowest)) * height).toFixed(2);
  const line = leads.map((lead, i) => `${i ? "L" : "M"}${x(i)} ${y(lead)}`).join("");
  one(box, ".zero").setAttribute("d", `M0 ${y(0)}H${width}`);
  one(box, ".lead").setAttribute("d", line);
  one(box, ".fill").setAttribute("d", `${line}L${width} ${y(0)}L0 ${y(0)}Z`);
}

/** Shows `text`. If it moves, it rolls in from below, and a score that was still on its way in leaves from where it is. */
function roll(box: HTMLElement, text: string, moves: boolean): void {
  const old = box.lastElementChild;
  if (old?.textContent === text) return;
  const next = document.createElement("span");
  next.textContent = text;
  if (!old || !moves) return box.replaceChildren(next);
  const { transform, opacity } = getComputedStyle(old);
  for (const running of old.getAnimations()) running.cancel();
  box.append(next);
  const timing = { duration: ROLL_MS, easing: "ease-out" };
  next.animate(
    [
      { transform: "translateY(50%)", opacity: 0 },
      { transform: "none", opacity: 1 },
    ],
    timing,
  );
  const leaving = old.animate(
    [
      { transform, opacity },
      { transform: "translateY(-50%)", opacity: 0 },
    ],
    { ...timing, fill: "forwards" },
  );
  leaving.onfinish = () => old.remove();
}

let lit = -Infinity;
/** The half that scored lights up once and fades, with the app's own strength and time. Fast taps do not make it blink. */
function flash(zone: HTMLElement): void {
  if (performance.now() - lit < LIGHT_MS) return;
  lit = performance.now();
  const light = (strength: number, offset: number) => ({ boxShadow: `inset 0 0 0 100vmax rgb(215 240 75 / ${strength})`, offset });
  zone.animate([light(0, 0), light(LIGHT, 0.2), light(0, 1)], LIGHT_MS);
}
