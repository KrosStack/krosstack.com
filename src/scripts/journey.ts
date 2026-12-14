// The blueprint's motion. The browser does all the scrolling, and nothing here holds the page or ties an animation to
// the scroll position: the texts scroll like any page, and every animation plays by itself, in its own time, when its
// part of the page arrives. The drawing keeps its place beside the texts and moves to the service whose text is being
// read; each project sheet draws itself once.
// Owner's choices: free scrolling (10/12/2026) that no animation holds up (11/12/2026). Before that the page moved in
// whole steps (felt blocked), then stood still while scrolling played the animations (felt stuck).
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { OVERVIEW, VIEWS } from "../drawing";
import { SERVICE_IDS } from "../services";

gsap.registerPlugin(DrawSVGPlugin);

type Span = readonly [from: number, to: number];
// A step takes the drawing from one view to the next. When each part of it plays, as a share of the step.
const STEP = {
  view: [0.04, 0.72],
  details: [0.42, 0.85],
  callouts: [0.68, 0.94],
} as const satisfies Record<string, Span>;
const STEP_SECONDS = 1.6;
// A step cut short still takes this share of the time, so the drawing never snaps.
const SHORTEST_STEP = 0.3;
// More steps away than this, the drawing fades over to the new view: racing through the views between looks like scribbling.
const NEAR_STEPS = 1.5;
const FADE_SECONDS = 0.15;
// The drawing moves once the text in reading has stayed the same this long, so a fast scroll past several texts moves it once.
const SETTLE_SECONDS = 0.15;
// When each part of a project sheet's figure draws, in seconds from the moment it comes into view.
const SHEET = {
  frame: [0, 0.9],
  pictures: [0.6, 1.1],
  dimensions: [0.9, 1.3],
  sizes: [1.2, 1.4],
  rows: [0.5, 1.5],
} as const satisfies Record<string, Span>;
// Where the text being read stands when the styles do not say (see --read-at in Journey.astro): the middle of the window.
const READ_AT = 0.5;

const stage = document.querySelector<HTMLElement>("[data-stage]");
const drawing = document.querySelector<SVGSVGElement>("[data-drawing]");
const texts = [...document.querySelectorAll<HTMLElement>("[data-text]")];
const sheets = [...document.querySelectorAll<HTMLElement>("[data-sheet]")];
const sheetName = document.querySelector("[data-sheet-name]");
// The title block's drawing names, in the language of the page: the page carries them, this script holds no texts.
const sheetNames: readonly string[] = JSON.parse(document.querySelector<HTMLElement>("[data-sheet-names]")?.dataset.sheetNames ?? "[]");
const sheetNumber = document.querySelector("[data-sheet-number]");
const isMoving = document.documentElement.classList.contains("motion");

const length = ([from, to]: Span) => to - from;
const parts = (root: ParentNode, selector: string) => [...root.querySelectorAll(selector)];
const shapes = (root: ParentNode, selector: string) => parts(root, `${selector} :is(path, rect, circle, ellipse), :is(path, rect, circle, ellipse)${selector}`);

if (stage && drawing && isMoving) {
  follow(stage, drawing);
  drawSheets();
}

/** On load the outlines draw themselves and the labels appear; the details wait for their step. */
function drawOutlines(svg: SVGSVGElement): void {
  gsap
    .timeline({ defaults: { ease: "power1.inOut" } })
    .from(shapes(svg, ".o"), { drawSVG: 0, duration: 0.9, stagger: 0.035 }, 0)
    .from(parts(svg, ".tag, .glyph:not(.fade), .dimension text"), { autoAlpha: 0, duration: 0.5, stagger: 0.12 }, 0.9);
}

/** Keeps the drawing on the text in reading, marks the other texts and keeps the title block current. */
function follow(holder: HTMLElement, svg: SVGSVGElement): void {
  if (texts.length !== SERVICE_IDS.length + 1 || sheets.length !== sheetNames.length - texts.length) {
    console.error("journey.ts: the page's texts and sheets do not match the services and the title block's names");
  }
  const path = plot(svg);
  let readAt = readingLine(holder);
  let reading = textInReading(holder, readAt);
  let titled = -1;
  let waiting: gsap.core.Tween | undefined;
  let fade: gsap.core.Timeline | undefined;
  let travel: gsap.core.Tween | undefined;

  const mark = () => {
    texts.forEach((text, index) => text.toggleAttribute("data-dim", index !== reading));
  };
  /** The title block names a project or the contact sheet once its top has passed the middle of the window, else the text in reading. */
  const title = () => {
    const sheet = sheets.findLastIndex((element) => element.getBoundingClientRect().top <= innerHeight / 2);
    const index = sheet >= 0 ? texts.length + sheet : reading;
    if (index === titled || !sheetName || !sheetNumber) return;
    titled = index;
    sheetName.textContent = sheetNames[index] ?? "";
    sheetNumber.textContent = String(index + 1);
  };
  const move = () => {
    fade?.kill();
    travel?.kill();
    const steps = Math.abs(reading - path.time());
    if (steps > NEAR_STEPS) {
      fade = gsap
        .timeline()
        .to(svg, { autoAlpha: 0, duration: FADE_SECONDS, ease: "power1.in" })
        // The text in reading by then: it may have changed again while the drawing faded out.
        .call(() => void path.time(reading))
        .to(svg, { autoAlpha: 1, duration: FADE_SECONDS * 2, ease: "power1.out" });
      return;
    }
    // Brings the drawing back if a fade was cut short.
    fade = gsap.timeline().to(svg, { autoAlpha: 1, duration: FADE_SECONDS });
    travel = path.tweenTo(reading, { duration: STEP_SECONDS * Math.max(SHORTEST_STEP, Math.min(1, steps)), ease: "power2.out" });
  };
  const look = () => {
    const now = textInReading(holder, readAt);
    if (now !== reading) {
      reading = now;
      mark();
      waiting?.kill();
      waiting = gsap.delayedCall(SETTLE_SECONDS, move);
    }
    title();
  };

  // A page opened part of the way down shows that text's finished view at once; the outlines draw in at the top only.
  path.time(reading);
  mark();
  title();
  if (reading === 0) drawOutlines(svg);
  addEventListener("scroll", look, { passive: true });
  // Another window size can bring another layout, with its own reading line.
  addEventListener("resize", () => {
    readAt = readingLine(holder);
    look();
  });
}

/** The drawing's whole path, paused. At time n it shows view n finished: its details drawn, its callouts out, the earlier callouts gone. */
function plot(svg: SVGSVGElement): gsap.core.Timeline {
  const path = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  const views = [OVERVIEW, ...SERVICE_IDS.map((id) => VIEWS[id])];

  SERVICE_IDS.forEach((id, step) => {
    if (step > 0) path.to(parts(svg, `.c-${SERVICE_IDS[step - 1]}`), { autoAlpha: 0, duration: 0.15 }, step);
    path.to(svg, { attr: { viewBox: views[step + 1] }, duration: length(STEP.view), ease: "power1.inOut" }, step + STEP.view[0]);
    path.fromTo(shapes(svg, `.d-${id}`), { drawSVG: 0 }, { drawSVG: "100%", duration: length(STEP.details), stagger: { amount: 0.1 } }, step + STEP.details[0]);
    // Not every service has parts that fade in.
    const fades = parts(svg, `.f-${id}`);
    if (fades.length > 0) path.fromTo(fades, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, step + STEP.details[1] - 0.15);

    const start = step + STEP.callouts[0];
    path.fromTo(parts(svg, `.c-${id}`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, start);
    path.fromTo(parts(svg, `.c-${id} path`), { drawSVG: 0 }, { drawSVG: "100%", duration: 0.16, stagger: 0.025 }, start);
    path.fromTo(parts(svg, `.c-${id} :is(circle, text)`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1, stagger: 0.012 }, start + 0.08);
  });
  // Pads the path to whole steps, so the last view stands at a whole number like the others.
  path.set({}, {}, SERVICE_IDS.length);
  return path;
}

/** How far down the drawing's holder the text being read stands, as a share of its height. The styles set it for each layout. */
function readingLine(holder: HTMLElement): number {
  const share = Number.parseFloat(getComputedStyle(holder).getPropertyValue("--read-at"));
  return share >= 0 && share <= 1 ? share : READ_AT;
}

/** The text whose middle is nearest to the reading line, wherever the texts' own heights have put them. */
function textInReading(holder: HTMLElement, readAt: number): number {
  const box = holder.getBoundingClientRect();
  const line = box.top + box.height * readAt;
  let nearest = 0;
  let least = Number.POSITIVE_INFINITY;
  texts.forEach((text, index) => {
    const { top, height } = text.getBoundingClientRect();
    const away = Math.abs(top + height / 2 - line);
    if (away < least) {
      least = away;
      nearest = index;
    }
  });
  return nearest;
}

/**
 * Each project sheet's figure draws itself once, the first time it is in view, whichever way the page came to it.
 * The sheet's text is there from the start.
 */
function drawSheets(): void {
  const arrivals = new Map<Element, gsap.core.Timeline>();
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        arrivals.get(entry.target)?.play();
        watcher.unobserve(entry.target);
      }
    },
    // In view means inside the middle 70 % of the window's height.
    { rootMargin: "-15% 0px" },
  );
  for (const sheet of sheets) {
    // The contact sheet has no figure.
    const figure = sheet.querySelector("[data-figure]");
    if (!figure) continue;
    const arrival = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    // The frame's lines start one after another within this many seconds; it comes out of the frame's own span.
    const spread = 0.2;
    arrival.fromTo(shapes(figure, ".f"), { drawSVG: 0 }, { drawSVG: "100%", duration: length(SHEET.frame) - spread, stagger: { amount: spread } }, SHEET.frame[0]);
    // A site has pictures and dimensions, a terminal has rows.
    const add = (targets: Element[], from: gsap.TweenVars, to: gsap.TweenVars, at: number) => {
      if (targets.length > 0) arrival.fromTo(targets, from, to, at);
    };
    add(parts(figure, "[data-shot], .address"), { autoAlpha: 0 }, { autoAlpha: 1, duration: length(SHEET.pictures) }, SHEET.pictures[0]);
    add(parts(figure, "[data-dimension] path"), { drawSVG: "50% 50%" }, { drawSVG: "0% 100%", duration: length(SHEET.dimensions) }, SHEET.dimensions[0]);
    add(parts(figure, "[data-dimension] text"), { autoAlpha: 0 }, { autoAlpha: 1, duration: length(SHEET.sizes) }, SHEET.sizes[0]);
    add(parts(figure, "[data-row]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03, stagger: { amount: length(SHEET.rows) } }, SHEET.rows[0]);
    arrivals.set(figure, arrival);
    watcher.observe(figure);
  }
}
