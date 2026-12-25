// The button that sends an answer back to the chat where the link to an app page came from.
import { one } from "./dom";

const COPIED_FOR_MS = 2500;

type Outcome = "sent" | "copied" | "refused";

/** Offers the text to the visitor's apps, or copies it. Some browsers inside an app allow neither. */
async function send(text: string): Promise<Outcome> {
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return "sent";
    }
  } catch (problem) {
    if (problem instanceof DOMException && problem.name === "AbortError") return "sent"; // Closed by the visitor.
    console.warn("Sharing did not work, so the text is copied", problem);
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch (problem) {
    console.warn("Copying did not work, so the text is shown", problem);
    return "refused";
  }
}

/** Makes the button send the text. Where no way works, [byHand] opens with the text in its <pre>. */
export function prepareShare(share: HTMLButtonElement, byHand: HTMLElement, text: string, copied = "Gekopieerd, plak het in je chat"): void {
  const label = one(share, "[data-share-label]");
  const wording = label.textContent;
  share.addEventListener("click", async () => {
    const outcome = await send(text);
    if (outcome === "copied") {
      label.textContent = copied;
      setTimeout(() => (label.textContent = wording), COPIED_FOR_MS);
    } else if (outcome === "refused") {
      one(byHand, "pre").textContent = text;
      byHand.hidden = false;
    }
  });
}
