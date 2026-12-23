// A website or an app, shown with real pictures of the same moment on two devices.
import { Row, pullByPointer, type Way } from "./carousel";
import { one } from "./dom";

export function mountShowcase(form: HTMLElement): void {
  const devices = [...form.querySelectorAll<HTMLElement>(".picture")];
  const moments = [...form.querySelectorAll<HTMLInputElement>("input")];
  // Each choice brings the address and the description of its pictures along, one per device.
  const pictures = devices.map((device, d) =>
    moments.map((input) => {
      const { src, alt } = (JSON.parse(input.dataset.pictures ?? "") as { src: string; alt: string }[])[d];
      const picture = one<HTMLImageElement>(device, "img").cloneNode() as HTMLImageElement;
      return { picture: Object.assign(picture, { decoding: "sync", alt }), src };
    }),
  );
  // Made once and kept, so a picture that was fetched is there at once when it is needed again.
  const pictureOf = (moment: number, d: number): HTMLImageElement => {
    const { picture, src } = pictures[d][moment];
    if (picture.getAttribute("src") !== src) picture.src = src;
    return picture;
  };
  // Both devices change together, and only once both pictures are there. A picture that cannot be fetched holds nothing up.
  const ready = (moment: number) =>
    Promise.all(
      devices.map((_, d) =>
        pictureOf(moment, d)
          .decode()
          .catch(() => {}),
      ),
    );
  let latest = 0;
  const show = async (moment: number, way: Way) => {
    const turn = ++latest;
    moments[moment].checked = true;
    await ready(moment);
    if (turn === latest) row.pick(moment, way);
  };
  const first = moments.findIndex((input) => input.defaultChecked);
  const row = new Row({
    devices,
    count: moments.length,
    first,
    picture: (moment, device) => pictureOf(moment, devices.indexOf(device)).cloneNode() as HTMLElement,
    chosen: (moment) => {
      moments[moment].checked = true;
    },
    held: () => {
      latest++;
    },
  });
  const chosen = () => moments.findIndex((input) => input.checked);
  pullByPointer(one(form, ".frames"), row, {
    touched: () => {
      for (const way of [-1, 1] as const) void ready(row.beside(row.moment, way));
    },
    tapped: () => void show(row.beside(chosen(), 1), 1),
  });
  form.addEventListener("change", (event) => {
    const moment = moments.indexOf(event.target as HTMLInputElement);
    void show(moment, moment < row.moment ? -1 : 1);
  });
  // A browser can bring the visitor's last choice back.
  if (chosen() !== first) void show(chosen(), 1);
  // The other moments are fetched when the project comes near, so nobody waits for a picture.
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      near.disconnect();
      moments.forEach((_, moment) => void ready(moment));
    },
    { rootMargin: "600px" },
  );
  near.observe(form);
}
