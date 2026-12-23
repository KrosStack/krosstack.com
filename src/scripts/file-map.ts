// KrosScope's card: one square per file of a sample project. A square with a dot can be clicked: it turns white, and the
// files KrosScope says it affects light up. The page is built with the first one picked (src/components/FileMap.astro).
import { byId } from "./dom";
import { TEXT, fill } from "./texts";

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function mountFileMap(): void {
  const map = byId("map");
  const reach = byId("map-reach");
  const squares = [...map.querySelectorAll<HTMLElement>("[data-file]")];
  const buttons = [...map.querySelectorAll("button")];

  const change = (picked: HTMLButtonElement) => {
    const affects = JSON.parse(picked.dataset.affects ?? "") as Record<string, number>;
    for (const square of squares) {
      const steps = affects[square.dataset.file ?? ""];
      // Only what differs is touched: a file that stays affected stays lit.
      if (steps && !square.classList.contains("hit")) square.style.setProperty("--step", String(steps));
      square.classList.toggle("hit", Boolean(steps));
    }
    for (const button of buttons) {
      button.classList.toggle("changed", button === picked);
      button.tabIndex = button === picked ? 0 : -1;
      button.setAttribute("aria-pressed", String(button === picked));
    }
    const count = Object.keys(affects).length;
    reach.textContent = fill(count === 1 ? TEXT.map.one : TEXT.map.more, { file: picked.dataset.file ?? "", count });
  };
  map.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (button) change(button);
  });
  // One stop for the Tab key; the arrow keys walk over the buttons.
  map.addEventListener("keydown", (event) => {
    const step = STEPS[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return; // Alt and an arrow is the browser's Back.
    event.preventDefault();
    const at = buttons.findIndex((button) => button === document.activeElement);
    const next = buttons[(at + step + buttons.length) % buttons.length];
    change(next);
    next.focus();
  });
}
