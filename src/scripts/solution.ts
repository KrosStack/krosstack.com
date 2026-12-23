// The blocks a visitor picks decide which screens the contact form is spread over, and what it asks. Untouched, the form
// has the three screens of the logo and sends no plan.
import type { Have, Shape } from "../texts/client";
import { byId, one } from "./dom";
import { calm } from "./motion";
import { mountShapes, type Part } from "./shape";
import { TEXT } from "./texts";

const SHAPE_OF: Record<string, Shape> = {
  "desk no": "browser",
  "desk yes": "monitor",
  "move no": "phone-web",
  "move yes": "phone",
  "both no": "pair",
  "both yes": "all",
};
type Screen = "phone" | "browser" | "monitor";
/** Which screen holds which part of the form. Screens without a part are not shown. */
const SCREENS: Record<Shape, Record<Part, Screen>> = {
  all: { ask: "phone", who: "browser", send: "monitor" },
  pair: { ask: "phone", who: "browser", send: "browser" },
  browser: { ask: "browser", who: "browser", send: "browser" },
  monitor: { ask: "monitor", who: "monitor", send: "monitor" },
  phone: { ask: "phone", who: "phone", send: "phone" },
  "phone-web": { ask: "phone", who: "phone", send: "phone" },
};
// Always in this order, so the Tab key follows what the eye sees.
const PARTS: readonly Part[] = ["ask", "who", "send"];

export function mountSolution(): void {
  const questions = byId<HTMLFormElement>("questions");
  const form = byId<HTMLFormElement>("message-form");
  const [name, line, ask, partOld] = [byId("plan-name"), byId("plan-line"), byId("ask"), byId("part-old")];
  const [old, plan] = [byId<HTMLInputElement>("old"), byId<HTMLInputElement>("plan")];
  const reshape = mountShapes(byId("contact"));
  const first = { name: name.textContent, line: line.textContent };

  const show = () => {
    const picked = new FormData(questions);
    const place = picked.get("place");
    // Where people use it decides the shape. Until they say it must work without internet, it need not.
    const chosen = place ? SHAPE_OF[`${String(place)} ${String(picked.get("offline") ?? "no")}`] : undefined;
    const shape = chosen ?? "all";
    if (form.dataset.shape !== shape) {
      for (const part of PARTS) one(form, `[data-screen=${SCREENS[shape][part]}] .inside`).append(byId(`part-${part}`));
      form.dataset.shape = shape;
    }
    const words = chosen ? TEXT.plans[chosen] : first;
    name.textContent = words.name;
    line.textContent = words.line;
    const have = (picked.get("have") ?? "nothing") as Have;
    ask.textContent = TEXT.ask[have];
    partOld.hidden = have !== "software";
    old.disabled = have !== "software"; // A field nobody sees is not sent.
    plan.value = [chosen ? `${TEXT.plans[chosen].name}.` : "", ...answers(questions)].filter(Boolean).join(" ");
  };
  questions.addEventListener("change", () => {
    if (calm.matches) show();
    else reshape(show);
  });
  // A browser can bring the visitor's earlier picks back: before this script runs, or, as Chrome does, after the page has
  // loaded, just before "pageshow". While a message is being sent the picks are locked, and the form stays as it is.
  const bringBack = () => {
    if (questions.querySelector("input:checked:enabled")) show();
  };
  bringBack();
  window.addEventListener("pageshow", bringBack);
}

/** Every answered question, in the words on the page. */
function answers(questions: HTMLFormElement): string[] {
  return [...questions.querySelectorAll<HTMLInputElement>("input:checked")].map((input) => {
    const question = one(input.closest("fieldset")!, "legend").textContent;
    return `${question} ${input.labels?.[0]?.textContent?.trim()}.`;
  });
}
