// Sends the contact form to contact.php without leaving the page, together with how long the form was open (contact.php
// refuses instant or untimed messages as bots). Without JavaScript the browser still posts the form, contact.php cannot
// verify it and answers with a page offering the e-mail address. When the handler cannot be reached or does not answer in
// JSON (for example on a static preview), the visitor gets the e-mail link too.
import type { Required } from "../texts/client";
import { byId, one } from "./dom";
import { TEXT, fill } from "./texts";

type Outcome = "sent" | "invalid" | "unverified" | "failed" | "busy";
type Field = HTMLInputElement | HTMLTextAreaElement;
type Control = Field | HTMLButtonElement;

const REQUIRED: readonly Required[] = ["name", "email", "message"];
const REQUEST_TIMEOUT_MS = 15000;

async function send(form: HTMLFormElement, data: FormData): Promise<Outcome> {
  try {
    const response = await fetch(form.action, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!(response.headers.get("content-type") ?? "").includes("application/json")) return "failed";
    const answer: unknown = await response.json();
    if (typeof answer !== "object" || answer === null) return "failed";
    const { ok, code } = answer as { ok?: unknown; code?: unknown };
    if (ok === true) return "sent";
    if (code === "invalid" || code === "unverified" || code === "busy") return code;
    return "failed";
  } catch {
    return "failed";
  }
}

export function mountContactForm(): void {
  const form = byId<HTMLFormElement>("message-form");
  const status = byId("message-status");
  const button = one<HTMLButtonElement>(form, "button[type=submit]");
  const mailLink = byId<HTMLTemplateElement>("mail-link");
  const shownAt = performance.now();
  const idleLabel = button.textContent;
  // The page names what is missing itself, in one line, instead of the browser one field at a time.
  form.noValidate = true;

  const askFor = (missing: readonly Required[]) => {
    const words = missing.map((id) => TEXT.form.fields[id]);
    const fields = new Intl.ListFormat(document.documentElement.lang).format(words);
    status.textContent = fill(TEXT.form.missing, { fields });
    byId(missing[0]).focus();
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const missing = REQUIRED.filter((id) => {
      const field = byId<Field>(id);
      return !field.value.trim() || !field.validity.valid;
    });
    if (missing.length) return askFor(missing);

    const data = new FormData(form);
    data.set("elapsed", String(Math.round((performance.now() - shownAt) / 1000)));
    // Locked while sending, so nothing typed now can be lost when the form is emptied afterwards. The blocks too: they
    // decide which fields the form has.
    const controls = [byId("questions"), form].flatMap((each) => [...each.querySelectorAll<Control>("input, textarea, button")]);
    const locked = controls.filter((each) => !each.disabled);
    for (const each of locked) each.disabled = true;
    button.textContent = TEXT.form.sending;
    status.textContent = "";

    const outcome = await send(form, data);

    for (const each of locked) each.disabled = false;
    button.textContent = idleLabel;
    if (outcome === "sent") {
      status.textContent = TEXT.form.sent;
      return form.reset();
    }
    // The page checks everything else as the server does; only about an e-mail address the server is stricter.
    if (outcome === "invalid") askFor(["email"]);
    else status.textContent = TEXT.form[outcome];
    status.append(mailLink.content.cloneNode(true));
  });
}
