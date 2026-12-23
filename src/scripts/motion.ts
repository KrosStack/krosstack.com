// Everything that glides because of a visitor moves on this one clock. A new answer never restarts a movement: it gives
// the running one a new goal, from where it is and with the speed it has. Nothing here listens to or changes scrolling.

export const calm = matchMedia("(prefers-reduced-motion: reduce)");

export const PULL = 17; // Per second. A movement comes to rest in about a third of a second, without swinging past its goal.
const SLOWEST = 90; // Pixels per second. Without it the last few pixels would tick by one at a time.
const LONGEST_STEP = 0.064; // Seconds. A slow frame makes the movement later, not jumpier.
const moving = new Set<Glide>();
let last = 0;

/** A few numbers that move together, such as the four sides of a frame. */
export class Glide {
  at: number[];
  speed: number[];
  private goal: number[];
  private whenThere?: () => void;

  constructor(
    at: readonly number[],
    speed: readonly number[] = at.map(() => 0),
    private readonly draw: (at: readonly number[]) => void = () => {},
  ) {
    this.at = [...at];
    this.speed = [...speed];
    this.goal = [...at];
  }

  /** Heads for `goal`. `whenThere` runs once, unless another goal comes first. */
  to(goal: readonly number[], whenThere?: () => void): void {
    this.goal = [...goal];
    this.whenThere = whenThere;
    this.draw(this.at);
    if (!moving.size) {
      last = performance.now();
      requestAnimationFrame(tick);
    }
    moving.add(this);
  }

  stop(): void {
    moving.delete(this);
  }

  arrive(): void {
    this.stop();
    this.at = [...this.goal];
    this.speed = this.speed.map(() => 0);
    this.draw(this.at);
    this.whenThere?.();
  }

  step(time: number): void {
    const fade = Math.exp(-PULL * time);
    this.at.forEach((at, i) => {
      const [goal, speed] = [this.goal[i], this.speed[i]];
      const away = at - goal;
      const push = speed + PULL * away;
      let next = goal + (away + push * time) * fade;
      // On its way to the goal: not too slow, and never past it.
      if (speed * away <= 0) {
        const least = SLOWEST * time;
        if (Math.abs(next - at) < least) next = at - Math.sign(away) * least;
        if ((next - goal) * away <= 0) next = goal;
      }
      this.at[i] = next;
      this.speed[i] = next === goal ? 0 : (speed - PULL * push * time) * fade;
    });
    if (this.at.every((at, i) => at === this.goal[i])) this.arrive();
    else this.draw(this.at);
  }
}

function tick(now: number): void {
  const time = Math.min(LONGEST_STEP, Math.max(0, (now - last) / 1000));
  last = now;
  for (const glide of [...moving]) glide.step(time);
  if (moving.size) requestAnimationFrame(tick);
}

// A new width makes every measured goal wrong, so whatever moves arrives at once. The height does not matter: a phone
// changes it all the time, by hiding its address bar while someone scrolls.
let width = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === width) return;
  width = innerWidth;
  for (const glide of [...moving]) glide.arrive();
});
