// Sends the contact form to contact.php without leaving the page, together with how long
// the form was open (contact.php refuses instant or untimed submissions as bots). Without
// JavaScript the browser still posts the form, contact.php cannot verify it and answers with
// a page offering the e-mail address. When the handler cannot be reached or does not answer
// in JSON (for example on a static preview), the visitor gets the e-mail link too.

type Outcome = "sent" | "invalid" | "unverified" | "failed" | "busy";
const NEEDS_DIRECT_CONTACT: ReadonlySet<Outcome> = new Set(["unverified", "failed", "busy"]);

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

export function mountContactForm(form: HTMLFormElement): void {
  const status = form.querySelector<HTMLElement>("[data-status]");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const fields = form.querySelector<HTMLFieldSetElement>("fieldset");
  const fallback = form.querySelector<HTMLTemplateElement>("template[data-fallback]");
  if (!status || !button || !fields || !fallback) return;

  const shownAt = performance.now();
  const idleLabel = button.textContent ?? "";
  const messages: Record<Outcome | "sending", string> = {
    sending: form.dataset.sending ?? "",
    sent: form.dataset.sent ?? "",
    invalid: form.dataset.invalid ?? "",
    unverified: form.dataset.unverified ?? "",
    failed: form.dataset.failed ?? "",
    busy: form.dataset.busy ?? "",
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    data.set("elapsed", String(Math.round((performance.now() - shownAt) / 1000)));
    // Locked while sending, so nothing typed now can be lost when the form resets on success.
    fields.disabled = true;
    button.disabled = true;
    button.textContent = messages.sending;
    status.dataset.state = "sending";
    status.replaceChildren();

    const outcome = await send(form, data);

    fields.disabled = false;
    button.disabled = false;
    button.textContent = idleLabel;
    status.dataset.state = outcome;
    status.replaceChildren(document.createTextNode(messages[outcome]));
    if (NEEDS_DIRECT_CONTACT.has(outcome)) status.append(fallback.content.cloneNode(true));
    if (outcome === "sent") form.reset();
  });
}
