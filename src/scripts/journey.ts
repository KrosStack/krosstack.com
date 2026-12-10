// The blueprint's motion. Every animation is tied to the scroll position. With a mouse or a trackpad, steps.ts moves
// the page from stop to stop, so each step plays its animation whole: the drawing zooms to a service, its details draw
// in, its callouts appear and its text comes in. On a phone or a tablet the page scrolls freely and the same animations
// follow the finger. Project sheets and the contact sheet draw themselves as they arrive.
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { OVERVIEW, SHEETS, VIEWS } from "../drawing";
import { SERVICES } from "../services";
import { startSteps, type Stops } from "./steps";

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);

type Span = readonly [from: number, to: number];
// When each part of a step plays, as a share of the step.
const STEP = {
  textOut: [0, 0.22],
  view: [0.04, 0.72],
  details: [0.42, 0.85],
  callouts: [0.68, 0.94],
  textIn: [0.5, 1],
} as const satisfies Record<string, Span>;
// How far apart the lines of a text start, in total; it comes out of the text's own span so the text ends in its step.
const TEXT_SPREAD = 0.1;
// A sheet taller than the window gets extra stops this far apart, as a share of the window.
const PAGE = 0.85;
const NEAR_PX = 2;

const content = document.querySelector<HTMLElement>("main");
const journey = document.querySelector<HTMLElement>("[data-journey]");
const drawing = document.querySelector<SVGSVGElement>("[data-drawing]");
const texts = [...document.querySelectorAll<HTMLElement>("[data-text]")];
const sheets = [...document.querySelectorAll<HTMLElement>("[data-sheet]")];
const sheetName = document.querySelector("[data-sheet-name]");
const sheetNumber = document.querySelector("[data-sheet-number]");
const isMoving = document.documentElement.classList.contains("motion");
// A phone or a tablet scrolls freely (owner's choice, 10/12/2026): steps were too bothersome under a finger.
// 1 is ScrollTrigger's value for a device with touch only; a computer with a touch screen is 2 and keeps its steps.
const isTouchOnly = ScrollTrigger.isTouch === 1;

const length = ([from, to]: Span) => to - from;
const shapes = (root: ParentNode, selector: string) => root.querySelectorAll(`${selector} :is(path, rect, circle, ellipse), :is(path, rect, circle, ellipse)${selector}`);

if (content && journey && drawing && isMoving) {
  drawOutlines(drawing);
  const trigger = travel(journey, drawing);
  unfoldSheets();
  if (!isTouchOnly) startSteps(() => stops(trigger), content);
  followSheets(trigger);
}

/** On load the outlines draw themselves and the labels appear; the details wait for their step. */
function drawOutlines(svg: SVGSVGElement): void {
  gsap
    .timeline({ defaults: { ease: "power1.inOut" } })
    .from(shapes(svg, ".o"), { drawSVG: 0, duration: 0.9, stagger: 0.035 }, 0)
    .from(svg.querySelectorAll(".tag, .glyph:not(.fade), .dimension text"), { autoAlpha: 0, duration: 0.5, stagger: 0.12 }, 0.9);
}

function travel(trigger: HTMLElement, svg: SVGSVGElement): ScrollTrigger {
  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger, start: "top top", end: "bottom top", scrub: true },
  });
  const views = [OVERVIEW, ...SERVICES.map((service) => VIEWS[service.id])];
  const callouts = (id: string) => svg.querySelectorAll(`.c-${id}`);

  SERVICES.forEach((service, step) => {
    const leaving = texts[step].children;
    const arriving = texts[step + 1].children;
    const textOut = { duration: length(STEP.textOut) - TEXT_SPREAD, stagger: { amount: TEXT_SPREAD } };
    timeline.fromTo(leaving, { y: 0, autoAlpha: 1 }, { y: -22, autoAlpha: 0, ...textOut, ease: "power2.in", immediateRender: false }, step + STEP.textOut[0]);
    if (step > 0) timeline.to(callouts(SERVICES[step - 1].id), { autoAlpha: 0, duration: 0.15 }, step);
    timeline.to(svg, { attr: { viewBox: views[step + 1] }, duration: length(STEP.view), ease: "power1.inOut" }, step + STEP.view[0]);
    timeline.fromTo(shapes(svg, `.d-${service.id}`), { drawSVG: 0 }, { drawSVG: "100%", duration: length(STEP.details), stagger: { amount: 0.1 } }, step + STEP.details[0]);
    timeline.fromTo(svg.querySelectorAll(`.f-${service.id}`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, step + STEP.details[1] - 0.15);

    const start = step + STEP.callouts[0];
    timeline.fromTo(callouts(service.id), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, start);
    timeline.fromTo(svg.querySelectorAll(`.c-${service.id} path`), { drawSVG: 0 }, { drawSVG: "100%", duration: 0.16, stagger: 0.025 }, start);
    timeline.fromTo(svg.querySelectorAll(`.c-${service.id} :is(circle, text)`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1, stagger: 0.012 }, start + 0.08);

    const textIn = { duration: length(STEP.textIn) - TEXT_SPREAD, stagger: { amount: TEXT_SPREAD } };
    timeline.fromTo(arriving, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ...textIn, ease: "power3.out" }, step + STEP.textIn[0]);
  });
  // The last step pulls back to the whole, finished drawing while the projects come up.
  const last = SERVICES.length;
  timeline.to(callouts(SERVICES[last - 1].id), { autoAlpha: 0, duration: 0.15 }, last);
  timeline.to(svg, { attr: { viewBox: OVERVIEW }, duration: 0.8, ease: "power1.inOut" }, last);
  timeline.set({}, {}, last + 1);
  return timeline.scrollTrigger as ScrollTrigger;
}

/** Each sheet draws itself while it arrives, and is complete when it comes to rest. */
function unfoldSheets(): void {
  for (const sheet of sheets) {
    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { start: () => topOf(sheet) - innerHeight, end: () => topOf(sheet), scrub: true },
    });
    timeline.fromTo(shapes(sheet, ".f"), { drawSVG: 0 }, { drawSVG: "100%", duration: 0.4, stagger: { amount: 0.1 } }, 0.3);
    timeline.fromTo(sheet.querySelectorAll("[data-shot], .address"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.6);
    timeline.fromTo(sheet.querySelectorAll("[data-dimension] path"), { drawSVG: "50% 50%" }, { drawSVG: "0% 100%", duration: 0.2 }, 0.7);
    timeline.fromTo(sheet.querySelectorAll("[data-dimension] text"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.85);
    timeline.fromTo(sheet.querySelectorAll("[data-row]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02, stagger: { amount: 0.4 } }, 0.55);
    timeline.fromTo(sheet.querySelectorAll("[data-about] > *"), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, stagger: 0.04, ease: "power3.out" }, 0.6);
    timeline.set({}, {}, 1);
  }
}

/** Every place scrolling may rest: the hero, each service, each project sheet, then the contact sheet. */
function stops(trigger: ScrollTrigger): Stops {
  const max = ScrollTrigger.maxScroll(window);
  const unit = (trigger.end - trigger.start) / (SERVICES.length + 1);
  const at = Array.from({ length: SERVICES.length + 1 }, (_, step) => trigger.start + step * unit);
  const contact = sheets[sheets.length - 1];
  for (const sheet of sheets.slice(0, -1)) {
    const top = topOf(sheet);
    at.push(top, ...pages(top, sheet.offsetHeight - innerHeight));
  }
  const freeFrom = contact ? Math.min(max, topOf(contact)) : max;
  at.push(freeFrom);
  const sorted = at.map((stop) => Math.round(Math.min(max, Math.max(0, stop)))).sort((a, b) => a - b);
  return { at: sorted.filter((stop, index) => index === 0 || stop - sorted[index - 1] > NEAR_PX), freeFrom: Math.round(freeFrom) };
}

/** Extra stops inside a sheet that is taller than the window, the last one showing its bottom edge. */
function pages(top: number, overflow: number): number[] {
  const page = innerHeight * PAGE;
  const count = Math.max(0, Math.ceil(overflow / page));
  return Array.from({ length: count }, (_, index) => top + Math.min((index + 1) * page, overflow));
}

/** Keeps the title block on the sheet that fills most of the window. */
function followSheets(trigger: ScrollTrigger): void {
  if (sheets.length !== SHEETS.length - SERVICES.length - 1) console.error("journey.ts: the page's sheets do not match SHEETS in drawing.ts");
  let shown = -1;
  const update = () => {
    const middle = scrollY + innerHeight / 2;
    const sheet = sheets.findLastIndex((element) => topOf(element) <= middle);
    const unit = (trigger.end - trigger.start) / (SERVICES.length + 1);
    const index = sheet >= 0 ? SERVICES.length + 1 + sheet : Math.min(SERVICES.length, Math.max(0, Math.round((scrollY - trigger.start) / unit)));
    if (index === shown || !sheetName || !sheetNumber) return;
    shown = index;
    sheetName.textContent = SHEETS[index] ?? "";
    sheetNumber.textContent = String(index + 1);
  };
  ScrollTrigger.create({ start: 0, end: "max", onUpdate: update, onRefresh: update });
}

function topOf(element: HTMLElement): number {
  return element.getBoundingClientRect().top + scrollY;
}
