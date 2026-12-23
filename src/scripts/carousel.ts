// A row of pictures that a project's devices show together. A dot, a tap, a finger and a mouse all move the same row, so
// any of them takes over from where the pictures are. The row goes round: after the last comes the first.
import { Glide, PULL, calm } from "./motion";

const APART = 1.04; // Between two pictures a strip of the device's own colour shows.
const FLICK = 250; // Pixels per second. Letting go faster than this moves on, however short the swipe was.
const ENOUGH = 0.25; // Pulled this part of the way, it goes on without a flick too.
const START = 8; // Pixels before a touch counts as a swipe.
const STOPPED_MS = 90; // Without a movement for this long before letting go, it is not a flick.
const MEASURED_MS = 60; // The speed of a flick is taken over this last bit of it.

/** Which way the row moves: 1 to the next picture, -1 to the one before. */
export type Way = 1 | -1;

export interface RowOptions {
  /** Each one shows the picture of the same moment. */
  devices: readonly HTMLElement[];
  count: number;
  first: number;
  picture(moment: number, device: HTMLElement): HTMLElement;
  /** The row now goes to this moment. */
  chosen(moment: number): void;
  /** The visitor took the row in hand. */
  held(): void;
}

interface Place {
  moment: number;
  pictures: HTMLElement[];
}

interface Held {
  at: number;
  least: number;
  most: number;
  /** When the row was where, in pixels. */
  trail: [time: number, x: number][];
}

/** Places in the row are whole numbers. `at` says which place is in view and is only a fraction while the row moves. */
export class Row {
  private at = 0;
  private goal = 0;
  private step = 1;
  private places: Map<number, Place>;
  private held: Held | null = null;
  private readonly glide: Glide;

  constructor(private readonly options: RowOptions) {
    const pictures = options.devices.map((device) => device.lastElementChild as HTMLElement);
    this.places = new Map([[0, { moment: options.first, pictures }]]);
    this.glide = new Glide([0], [0], ([x]) => this.draw(x / this.step));
  }

  get moment(): number {
    return this.placeAt(this.goal).moment;
  }

  beside(moment: number, way: Way): number {
    return (moment + way + this.options.count) % this.options.count;
  }

  /** Goes to a moment. If its picture is still in the row it goes back there, otherwise it comes from the side of `way`. */
  pick(moment: number, way: Way): void {
    this.measure();
    let place = [...this.places.keys()].find((key) => this.placeAt(key).moment === moment);
    if (place === undefined) {
      place = way > 0 ? Math.max(...this.places.keys()) + 1 : Math.min(...this.places.keys()) - 1;
      this.add(place, moment);
    }
    this.head(place);
  }

  /** Takes the row in hand. `since` is when the visitor touched it: a quick swipe can come as one single movement. */
  hold(since: number): void {
    this.options.held();
    this.glide.stop();
    this.measure();
    // One picture further is as far as it goes, counted from the one in view and from the one it was heading for.
    const inView = Math.round(this.at);
    this.held = {
      at: this.at,
      least: Math.min(inView, this.goal) - 1,
      most: Math.max(inView, this.goal) + 1,
      trail: [[since, this.at * this.step]],
    };
  }

  /** `by` is how many pixels the visitor pulled the row to the left since `hold`. */
  pull(by: number): void {
    if (!this.held) return;
    const { at, least, most, trail } = this.held;
    const next = Math.min(most, Math.max(least, at + by / this.step));
    this.fill(Math.floor(next));
    this.fill(Math.ceil(next));
    trail.push([performance.now(), next * this.step]);
    this.glide.at = [next * this.step];
    this.draw(next);
  }

  /** A flick goes on the way it was thrown: at least one picture further than the row was heading, unless it is thrown
      back to where it was picked up. A slow pull goes on when it was long enough. */
  release(): void {
    if (!this.held) return;
    const speed = thrown(this.held.trail);
    const pulled = Math.sign(this.at - this.held.at);
    this.held = null;
    let place = pulled > 0 ? Math.ceil(this.at - ENOUGH) : Math.floor(this.at + ENOUGH);
    if (speed > FLICK) place = Math.max(Math.ceil(this.at), pulled > 0 ? this.goal + 1 : -Infinity);
    if (speed < -FLICK) place = Math.min(Math.floor(this.at), pulled < 0 ? this.goal - 1 : Infinity);
    this.fill(place);
    const most = PULL * Math.abs(place - this.at) * this.step; // Faster than this it would crash into its goal.
    this.glide.speed = [Math.max(-most, Math.min(most, speed))];
    this.head(place);
  }

  private head(goal: number): void {
    this.goal = goal;
    for (const [place, { pictures }] of this.places) {
      for (const picture of pictures) picture.setAttribute("aria-hidden", String(place !== goal));
    }
    this.options.chosen(this.moment);
    this.glide.to([goal * this.step], () => this.rest());
    if (calm.matches) this.glide.arrive();
  }

  private rest(): void {
    this.places = new Map([[0, this.placeAt(this.goal)]]);
    this.at = this.goal = 0;
  }

  private measure(): void {
    this.step = Math.max(...this.options.devices.map((device) => device.clientWidth)) * APART;
    this.glide.at = [this.at * this.step];
  }

  private placeAt(key: number): Place {
    const place = this.places.get(key);
    if (!place) throw new Error(`The row has no place ${key}`);
    return place;
  }

  /** Puts the picture that belongs at a place there, going by the one beside it. */
  private fill(place: number): void {
    if (this.places.has(place)) return;
    const way: Way = this.places.has(place - 1) ? 1 : -1;
    this.add(place, this.beside(this.placeAt(place - way).moment, way));
  }

  private add(place: number, moment: number): void {
    const pictures = this.options.devices.map((device) => {
      const picture = this.options.picture(moment, device);
      device.append(picture);
      return picture;
    });
    this.places.set(place, { moment, pictures });
  }

  private draw(at: number): void {
    this.at = at;
    for (const [place, { pictures }] of this.places) {
      const away = (place - at) * APART;
      const stillToCome = (place - at) * (place - this.goal) <= 0;
      if (Math.abs(away) >= 1 && !stillToCome) {
        for (const picture of pictures) picture.remove();
        this.places.delete(place);
      } else {
        for (const picture of pictures) picture.style.transform = away ? `translateX(${away * 100}%)` : "";
      }
    }
  }
}

/** How fast the row was pulled at the end, in pixels per second. */
function thrown(trail: Held["trail"]): number {
  const [until, to] = trail[trail.length - 1];
  if (performance.now() - until > STOPPED_MS) return 0;
  const [since, from] = trail.filter(([time]) => until - time > MEASURED_MS).pop() ?? trail[0];
  return until > since ? ((to - from) / (until - since)) * 1000 : 0;
}

/** Lets a finger, a pen or a held mouse button pull the row. Up and down is the browser's own (touch-action in the
    styles): it scrolls the page and ends the pointer here before the pictures have moved. */
export function pullByPointer(box: HTMLElement, row: Row, { touched, tapped }: { touched(): void; tapped(): void }): void {
  let start: { x: number; y: number; time: number } | null = null;
  let swiping = false;
  const end = () => {
    if (!start) return;
    start = null;
    box.classList.remove("held");
    if (swiping) row.release();
  };
  box.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button) return;
    start = { x: event.clientX, y: event.clientY, time: performance.now() };
    swiping = false;
    touched();
  });
  box.addEventListener("pointermove", (event) => {
    if (!start || !event.isPrimary) return;
    if (!event.buttons) return end();
    if (!swiping) {
      const [x, y] = [event.clientX - start.x, event.clientY - start.y];
      if (Math.abs(x) < START || Math.abs(x) <= Math.abs(y)) return;
      swiping = true;
      start.x += Math.sign(x) * START;
      box.setPointerCapture(event.pointerId);
      box.classList.add("held");
      row.hold(start.time);
    }
    row.pull(start.x - event.clientX);
  });
  for (const type of ["pointerup", "pointercancel"] as const) {
    box.addEventListener(type, (event) => event.isPrimary && end());
  }
  // A picture also reports this, when the box takes a finger over from it.
  box.addEventListener("lostpointercapture", (event) => event.target === box && end());
  // A mouse also clicks at the end of a swipe. That is not a tap.
  box.addEventListener("click", () => {
    if (!swiping) tapped();
    swiping = false;
  });
  box.addEventListener("dragstart", (event) => event.preventDefault());
}
