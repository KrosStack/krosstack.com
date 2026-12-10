// Scrolling moves from stop to stop: one wheel click, key press or swipe plays one whole section, and input that
// arrives while a section plays is dropped. A wheel that keeps rolling, or a key held down, moves on to the next
// section as soon as one ends. Links, Home and End fade the page out and back in at a far stop instead of racing
// through the sections between. Past the last stop (the contact form) the browser scrolls on its own.
// Every animation on the page is tied to the scroll position, so a section's animation ends exactly when its step does.
// journey.ts starts this only on a device with a mouse or a trackpad. A phone or a tablet scrolls freely, so the
// swipes handled here are those on a computer's touch screen.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** Where scrolling may come to rest, in page pixels, and from where the browser's own scrolling takes over. */
export interface Stops {
  at: readonly number[];
  freeFrom: number;
}

type Direction = 1 | -1;

const STEP_SECONDS = 1.6;
const FADE_SECONDS = 0.25;
const SETTLE_SECONDS = 0.6;
// A wheel that was quiet this long starts a new gesture.
const QUIET_MS = 200;
// Within one gesture, the wheel still pushes when its last few events are as strong as the gesture so far and strong
// enough to be a hand on the wheel. A trackpad's glide only fades, so one swipe stays one step.
const RECENT_EVENTS = 10;
const GESTURE_EVENTS = 70;
const PUSH_PX = 20;
const SWIPE_PX = 40;
const SAME_PX = 2;
const KEYS: Partial<Record<string, Direction>> = { ArrowDown: 1, PageDown: 1, " ": 1, ArrowUp: -1, PageUp: -1 };

/** Starts stepping. `content` fades out and back in when a link jumps over sections. */
export function startSteps(measure: () => Stops, content: HTMLElement): void {
  let motion: gsap.core.Animation | null = null;
  let lastWheel = -Infinity;
  let strengths: number[] = [];
  let touch: { y: number; isStep: boolean | null } | null = null;

  function halt(): void {
    motion?.kill();
    motion = null;
    gsap.set(content, { clearProps: "opacity" });
  }

  function go(target: number, seconds: number, then?: () => void): void {
    halt();
    const position = { y: scrollY };
    motion = gsap.to(position, {
      y: target,
      duration: seconds,
      // Moves at once on the click and comes gently to rest.
      ease: "power2.out",
      onUpdate: () => place(position.y),
      onComplete: () => {
        place(target);
        motion = null;
        then?.();
      },
    });
  }

  /** Moves one stop on, unless the page is already at the first or last one. */
  function step(direction: Direction, stops: Stops): void {
    const target = direction > 0 ? stops.at.find((stop) => stop > scrollY + SAME_PX) : stops.at.findLast((stop) => stop < scrollY - SAME_PX);
    if (target !== undefined) go(target, STEP_SECONDS);
  }

  /** Goes to a far place: the next stop is a normal step; further away, the page fades out, moves and fades back in. */
  function jump(target: number, stops: Stops, then?: () => void): void {
    const low = Math.min(scrollY, target) + SAME_PX;
    const high = Math.max(scrollY, target) - SAME_PX;
    if (high < low) {
      then?.();
      return;
    }
    if (!stops.at.some((stop) => stop > low && stop < high)) {
      go(target, STEP_SECONDS, then);
      return;
    }
    halt();
    motion = gsap
      .timeline({
        onComplete: () => {
          motion = null;
          then?.();
        },
      })
      .to(content, { opacity: 0, duration: FADE_SECONDS, ease: "power1.in" })
      .add(() => place(target))
      .to(content, { opacity: 1, duration: FADE_SECONDS * 1.6, ease: "power1.out" });
  }

  /** Whether this wheel event is a hand pushing the wheel, rather than a trackpad's glide running out. */
  function isPush(event: WheelEvent): boolean {
    const isNewGesture = event.timeStamp - lastWheel > QUIET_MS;
    lastWheel = event.timeStamp;
    if (isNewGesture) strengths = [];
    strengths.push(Math.abs(pixels(event)));
    if (strengths.length > GESTURE_EVENTS) strengths.shift();
    const recent = average(strengths.slice(-RECENT_EVENTS));
    return isNewGesture || (recent >= average(strengths) && recent >= PUSH_PX);
  }

  addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX) || scrollsInside(event.target, event.deltaY)) return;
      const pushes = isPush(event);
      if (!event.cancelable) return;
      if (motion) {
        event.preventDefault();
        return;
      }
      const direction: Direction = event.deltaY > 0 ? 1 : -1;
      const stops = measure();
      if (isFree(direction, stops)) {
        // Free scrolling upwards stops at the last stop instead of running on into the sections.
        if (direction < 0 && scrollY + pixels(event) < stops.freeFrom - SAME_PX) {
          event.preventDefault();
          go(stops.freeFrom, SETTLE_SECONDS);
        }
        return;
      }
      event.preventDefault();
      if (pushes) step(direction, stops);
    },
    { passive: false },
  );

  addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || ownsKey(event.target, event.key)) return;
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!motion && !event.repeat) jump(event.key === "Home" ? 0 : ScrollTrigger.maxScroll(window), measure());
      return;
    }
    const key = KEYS[event.key];
    if (!key) return;
    const direction: Direction = event.key === " " && event.shiftKey ? -1 : key;
    if (motion) {
      event.preventDefault();
      return;
    }
    const stops = measure();
    if (isFree(direction, stops)) return;
    event.preventDefault();
    // A held key repeats, so it keeps stepping, one whole section at a time.
    step(direction, stops);
  });

  addEventListener(
    "touchstart",
    (event) => {
      touch = event.touches.length === 1 ? { y: event.touches[0].clientY, isStep: null } : null;
    },
    { passive: true },
  );
  addEventListener(
    "touchmove",
    (event) => {
      if (!touch || event.touches.length !== 1 || !event.cancelable) return;
      const scrolled = touch.y - event.touches[0].clientY;
      // The first movement decides the whole swipe: a step, or the browser's own scrolling.
      if (touch.isStep === null) {
        if (scrolled === 0) return;
        touch.isStep = Boolean(motion) || !(isFree(scrolled > 0 ? 1 : -1, measure()) || scrollsInside(event.target, scrolled));
      }
      if (touch.isStep) event.preventDefault();
    },
    { passive: false },
  );
  addEventListener("touchend", (event) => {
    const started = touch;
    touch = null;
    if (!started?.isStep || motion) return;
    const scrolled = started.y - event.changedTouches[0].clientY;
    if (Math.abs(scrolled) >= SWIPE_PX) step(scrolled > 0 ? 1 : -1, measure());
  });
  addEventListener("touchcancel", () => {
    touch = null;
  });

  // Links within the page go to the first stop at or after their target.
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
    const target = link?.hash ? document.getElementById(decodeURIComponent(link.hash.slice(1))) : null;
    if (!link || !target) return;
    event.preventDefault();
    // The address keeps the section, as a native jump would, so Back, refresh and copied links still lead there.
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    const stops = measure();
    const top = target.getBoundingClientRect().top + scrollY;
    jump(stops.at.find((stop) => stop >= top - SAME_PX) ?? stops.at[stops.at.length - 1], stops, () => {
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    });
  });

  // The scrollbar, find-in-page or a focused link can leave the page between two stops: it then moves to the nearest.
  addEventListener("scrollend", () => {
    if (motion) return;
    const stops = measure();
    const nearest = nearestStop(stops);
    if (scrollY < stops.freeFrom - SAME_PX && Math.abs(nearest - scrollY) > SAME_PX) go(nearest, SETTLE_SECONDS);
  });
  // A new window size moves every stop; the page goes straight to the stop nearest to where it was.
  ScrollTrigger.addEventListener("refreshInit", halt);
  ScrollTrigger.addEventListener("refresh", () => {
    const stops = measure();
    if (scrollY < stops.freeFrom - SAME_PX) place(nearestStop(stops));
  });
}

function place(y: number): void {
  scrollTo({ top: y, behavior: "instant" });
  ScrollTrigger.update();
}

function average(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function isFree(direction: Direction, { freeFrom }: Stops): boolean {
  return scrollY >= freeFrom - SAME_PX && (direction > 0 || scrollY > freeFrom + SAME_PX);
}

function nearestStop({ at }: Stops): number {
  return at.reduce((best, stop) => (Math.abs(stop - scrollY) < Math.abs(best - scrollY) ? stop : best));
}

/** A text field that can still scroll in this direction keeps the wheel or swipe for itself. */
function scrollsInside(target: EventTarget | null, towards: number): boolean {
  const field = target instanceof Element ? target.closest("textarea") : null;
  if (!field) return false;
  return towards > 0 ? field.scrollTop + field.clientHeight < field.scrollHeight - 1 : field.scrollTop > 0;
}

/** Form fields keep their keys; buttons keep Space, which presses them. */
function ownsKey(target: EventTarget | null, key: string): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.closest("input, textarea, select")) return true;
  return key === " " && target.closest("button, summary") !== null;
}

function pixels(event: WheelEvent): number {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return event.deltaY * 40;
  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return event.deltaY * innerHeight;
  return event.deltaY;
}
