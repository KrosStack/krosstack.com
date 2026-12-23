// The screens of the contact form change shape. The page has its new layout at once; only the frames glide to it, and
// what is inside a frame shows as far as the frame reaches. Nothing fades, and no field is ever there twice.
import { one } from "./dom";
import { Glide } from "./motion";

const PARTS = ["ask", "who", "send"] as const;
export type Part = (typeof PARTS)[number];

/** Left, top, right and bottom in the form, the radius of the corners and the height of the stand. */
type Place = readonly number[];

/** A screen as it was before a change. When it is no longer needed it goes on as an empty copy, until it is under the
    screen that took over its part. */
interface Frame {
  screen: string;
  part: Part;
  place: Place;
  glide: Glide;
  sheet: HTMLElement;
  copy: HTMLElement;
}

/** Runs `change` and lets every screen glide from where it was to where it now belongs. */
export type Reshape = (change: () => void) => void;

export function mountShapes(box: HTMLElement): Reshape {
  const form = one<HTMLFormElement>(box, "form");
  const devices = [...form.querySelectorAll<HTMLElement>(".device")];
  const glides = new Map<HTMLElement, Glide>(); // Of the devices that are on their way.
  const leaving = new Set<Frame>();
  let height: Glide | null = null;

  const holder = (part: Part) => one(form, `[data-part=${part}]`).closest<HTMLElement>(".device")!;
  /** The devices that are shown, each with the first part of the form it holds. */
  const shown = () =>
    devices.flatMap((device) => {
      const part = PARTS.find((each) => holder(each) === device);
      return part && device.getClientRects().length ? [{ device, part }] : [];
    });

  const rest = (device: HTMLElement) => {
    glides.get(device)?.stop();
    glides.delete(device);
    for (const element of [device, one(device, ".edge"), one(device, ".face")]) element.removeAttribute("style");
  };
  const placeOf = (device: HTMLElement): Place => {
    const [own, all, edge] = [device.getBoundingClientRect(), form.getBoundingClientRect(), one(device, ".edge")];
    const radius = parseFloat(getComputedStyle(edge).borderTopLeftRadius);
    const stand = parseFloat(getComputedStyle(edge, "::after").height);
    return [own.left - all.left, own.top - all.top, own.right - all.left, own.bottom - all.top, radius, stand];
  };

  const frameOf = (device: HTMLElement, part: Part): Frame => {
    const running = glides.get(device);
    rest(device);
    const place = placeOf(device);
    return { screen: device.dataset.screen ?? "", part, place, glide: running ?? new Glide(place), ...emptyCopy(form, device, place) };
  };
  const drop = (frame: Frame) => {
    frame.glide.stop();
    frame.sheet.remove();
    leaving.delete(frame);
  };

  return (change) => {
    const from = height?.at[0] ?? box.getBoundingClientRect().height;
    const before = shown().map(({ device, part }) => frameOf(device, part));
    const screenOf = Object.fromEntries(PARTS.map((part) => [part, holder(part).dataset.screen]));
    const frameWith = (part: Part) => before.find(({ screen }) => screen === screenOf[part])!;
    change();
    box.style.height = "";

    const now = shown().map((each) => ({ ...each, place: placeOf(each.device) }));
    const goesOn = new Set<Frame>();
    for (const { device, part, place } of now) {
      const old = frameWith(part);
      // The same part in front: the old screen becomes this one. Otherwise it turns round if it was just leaving, or
      // comes out from under the screen that had its part.
      const returning = [...leaving].find((frame) => frame.screen === device.dataset.screen);
      if (old.part === part) goesOn.add(old);
      const start = old.part === part ? old.glide : (returning?.glide ?? new Glide(withoutStand(old.glide.at), old.glide.speed));
      if (returning) drop(returning);
      const glide = new Glide(start.at, start.speed, drawing(device, place));
      glides.set(device, glide);
      glide.to(place, () => rest(device));
    }
    for (const old of before) {
      if (goesOn.has(old)) continue;
      old.glide = new Glide(old.glide.at, old.glide.speed, drawing(old.copy, old.place));
      leaving.add(old);
      box.prepend(old.sheet);
    }
    for (const frame of leaving) {
      const over = now.find(({ device }) => device === holder(frame.part))!;
      frame.glide.to(withoutStand(over.place), () => drop(frame));
    }

    // The form can get shorter or longer, most of all where its screens are stacked. What is below it moves along.
    const to = box.getBoundingClientRect().height;
    const speed = height?.speed;
    height?.stop();
    height = null;
    if (Math.abs(to - from) < 1) return;
    height = new Glide([from], speed, ([current]) => (box.style.height = `${pixel(current)}px`));
    height.to([to], () => {
      height = null;
      box.style.height = "";
    });
  };
}

const withoutStand = (place: Place): Place => [...place.slice(0, -1), 0];

function emptyCopy(form: HTMLFormElement, device: HTMLElement, place: Place): Pick<Frame, "sheet" | "copy"> {
  const sheet = Object.assign(document.createElement("div"), { className: "form copy", inert: true });
  sheet.dataset.shape = form.dataset.shape;
  const copy = device.cloneNode(false) as HTMLElement;
  const face = one(device, ".face").cloneNode(false) as HTMLElement;
  const [left, top, right, bottom] = place;
  copy.style.cssText = `position: absolute; left: ${left}px; top: ${top}px; width: ${right - left}px; height: ${bottom - top}px; min-height: 0; margin: 0`;
  face.append(device.querySelector(".bar")?.cloneNode(true) ?? "");
  copy.append(one(device, ".edge").cloneNode(false), face);
  sheet.append(copy);
  return { sheet, copy };
}

/** Every side lands on a whole pixel of the screen. A side that stands still would tremble otherwise. */
const pixel = (value: number) => Math.round(value * devicePixelRatio) / devicePixelRatio;

/** Returns what draws the frame of a device that is laid out at `place` somewhere else. */
function drawing(device: HTMLElement, place: Place): (at: Place) => void {
  const [edge, face] = [one(device, ".edge"), one(device, ".face")];
  const [ownLeft, ownTop, ownRight, ownBottom] = place;
  return (at) => {
    const line = parseFloat(getComputedStyle(device).paddingTop);
    const [left, right] = [pixel(at[0] - ownLeft), pixel(at[2] - ownLeft)];
    const [top, bottom] = [pixel(at[1] - ownTop), pixel(at[3] - ownTop)];
    const [width, height] = [right - left, bottom - top];
    const [radius, stand] = [at[4], pixel(at[5])];
    device.style.transform = `translate(${left}px, ${top}px)`;
    edge.style.cssText = `width: ${width}px; height: ${height}px; border-radius: ${radius}px; --stand: ${stand}px`;
    // The face ends under the middle of the edge, so no gap can show between the two.
    const half = line / 2;
    face.style.clipPath = `inset(${-half}px ${ownRight - ownLeft - width - half}px ${ownBottom - ownTop - height - half}px ${-half}px round ${Math.max(0, radius - half)}px)`;
  };
}
