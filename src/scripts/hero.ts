// The top of the page: the logo's three devices run one padel match together.
import { byId } from "./dom";
import { Match, NAMES, type Change } from "./match";
import { calm } from "./motion";
import type { Score, Side } from "./padel";
import { browser, monitor, phone, type Draw } from "./screens";
import { TEXT, fill } from "./texts";

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

// 6-4, 5-4 and 30-15: two good points away from winning, so the first taps already matter.
const GAME: Record<Side, readonly Side[]> = {
  us: ["us", "us", "us", "us"],
  them: ["them", "them", "us", "them", "them"],
};
const GAMES_PLAYED: readonly Side[] = [
  ...(["us", "them", "us", "them", "us", "us", "them", "us", "them", "us"] as const),
  ...(["us", "them", "us", "them", "them", "us", "us", "them", "us"] as const),
];
const LATE_IN_THE_MATCH: readonly Side[] = [...GAMES_PLAYED.flatMap((winner) => GAME[winner]), "us", "them", "us"];

const K_STAYS_MS = 1100;
const K_LEAVES_MS = 1300;
const CHEER_AFTER_MS = 650; // The K covers every screen, so it only comes when nobody taps on.
const HURRY = 3;

/** Three screens, one match. They start as the logo's K, which slides away and comes back whenever a game is won. */
export function mountHero(): void {
  const match = new Match(LATE_IN_THE_MATCH);
  const devices = byId("devices");
  const commentary = byId("commentary");
  // The ball needs this long to reach the other two screens.
  const screens: readonly { draw: Draw; after: number }[] = [
    { draw: phone(byId("hero-phone"), match), after: 0 },
    { draw: browser(byId("hero-browser"), match), after: 190 },
    { draw: monitor(byId("hero-monitor"), match), after: 240 },
  ];
  let touched = false;
  let cheer = 0;

  match.subscribe((_score, change) => {
    clearTimeout(cheer);
    for (const { draw, after } of screens) {
      const drawNow = () => draw(match.score, change);
      if (change.kind === "score" && !calm.matches) setTimeout(drawNow, after);
      else drawNow();
    }
    if (change.kind === "load") return;
    commentary.textContent = comment(match.score, change);
    if (change.kind !== "score" || calm.matches) return;
    hit(change.side);
    hurry(devices);
    if (match.score.lastOutcome !== "point") cheer = window.setTimeout(celebrate, CHEER_AFTER_MS, devices);
  });

  if (calm.matches) return devices.classList.remove("asleep");
  // Whoever starts early does not have to wait for the opening.
  const start = new Promise<void>((begin) => {
    const onTouch = () => {
      touched = true;
      devices.classList.remove("inviting");
      begin();
    };
    for (const kind of ["pointerdown", "keydown"]) devices.addEventListener(kind, onTouch, { passive: true });
  });
  whenSeen(devices, async () => {
    await wake(devices, start);
    if (touched) return;
    match.add("them");
    devices.classList.add("inviting");
  });
  byId("brand").addEventListener("click", () => {
    if (devices.matches(".asleep, .waking")) return;
    devices.classList.add("again");
    void wake(devices);
  });
}

/** Shows the K on the dark screens, then lets it slide away. `early` cuts the first part short. */
async function wake(devices: HTMLElement, early?: Promise<void>): Promise<void> {
  devices.classList.remove("cheering");
  devices.classList.add("asleep");
  await Promise.race(early ? [wait(K_STAYS_MS), early] : [wait(K_STAYS_MS)]);
  devices.classList.replace("asleep", "waking");
  await wait(K_LEAVES_MS);
  devices.classList.remove("waking", "again");
}

/** Runs once, when the visitor can really see the element: not in a background tab or below the screen. */
function whenSeen(element: HTMLElement, run: () => void): void {
  const look = new IntersectionObserver(
    (entries) => {
      if (document.visibilityState !== "visible" || !entries.some((entry) => entry.isIntersecting)) return;
      look.disconnect();
      document.removeEventListener("visibilitychange", again);
      run();
    },
    { threshold: 0.3 },
  );
  const again = () => {
    look.unobserve(element);
    look.observe(element);
  };
  document.addEventListener("visibilitychange", again);
  look.observe(element);
}

function comment(score: Score, change: Change): string {
  const { commentary } = TEXT;
  if (score.winner) return fill(commentary.match, { side: NAMES[score.winner] });
  if (!score.changeEnds && score.pressure) {
    const text = score.pressure.kind === "match-point" ? commentary.matchPoint : commentary.setPoint;
    return fill(text, { side: NAMES[score.pressure.side] });
  }
  if (change.kind === "score" && score.lastOutcome === "game") return fill(commentary.game, { side: NAMES[change.side] });
  if (change.kind === "score" && score.lastOutcome === "set") return fill(commentary.set, { side: NAMES[change.side] });
  return score.isGoldenPoint ? commentary.goldenPoint : commentary.invite;
}

type Place = readonly [number, number];
/** Where the ball starts, the point it curves towards, and where it leaves, in the units of the drawing (123 by 127). */
const FLIGHT: Record<Side, readonly [Place, Place, Place]> = {
  us: [
    [27, 100],
    [58, 18],
    [130, 46],
  ],
  them: [
    [27, 28],
    [60, 112],
    [130, 80],
  ],
};
const FLIGHT_MS = 520;
const TRAIL = 7;
const BEHIND = 0.022; // How far each circle of the trail is behind the next one, as part of the flight.

/** The ball leaves the phone and crosses the other screens. It is only visible where there is a screen. */
function hit(side: Side): void {
  const [from, towards, to] = FLIGHT[side];
  const at = (t: number, axis: 0 | 1) => (1 - t) ** 2 * from[axis] + 2 * (1 - t) * t * towards[axis] + t ** 2 * to[axis];
  // Every point has its own ball, so a fast second tap does not take the first one away.
  const ball = document.createElementNS("http://www.w3.org/2000/svg", "g");
  ball.innerHTML = Array.from(
    { length: TRAIL },
    (_, i) => `<circle r="${(3.4 * (i + 1)) / TRAIL}" opacity="${((i + 1) / TRAIL) ** 2}"/>`,
  ).join("");
  const started = performance.now();
  const step = (now: number) => {
    const flown = Math.max(0, now - started) / FLIGHT_MS;
    if (flown >= 1 + TRAIL * BEHIND) return ball.remove();
    [...ball.children].forEach((circle, i) => {
      const t = Math.min(1, Math.max(0, flown - (TRAIL - 1 - i) * BEHIND));
      circle.setAttribute("cx", at(t, 0).toFixed(2));
      circle.setAttribute("cy", at(t, 1).toFixed(2));
    });
    requestAnimationFrame(step);
  };
  step(started);
  byId<SVGGElement>("ball").append(ball);
}

/** The K comes by for every game won. */
async function celebrate(devices: HTMLElement): Promise<void> {
  if (devices.matches(".cheering, .asleep, .waking")) return; // One is enough.
  devices.classList.add("cheering");
  await Promise.allSettled(cheers(devices).map((cheer) => cheer.finished));
  devices.classList.remove("cheering");
}

/** Whoever plays on while the K is there sees the score sooner. */
function hurry(devices: HTMLElement): void {
  for (const cheer of cheers(devices)) cheer.updatePlaybackRate(HURRY);
}

function cheers(devices: HTMLElement): Animation[] {
  return devices
    .getAnimations({ subtree: true })
    .filter((animation) => animation instanceof CSSAnimation && /cheer|shade-flash/.test(animation.animationName));
}
