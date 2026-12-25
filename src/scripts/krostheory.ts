// The page of an answer works without this; only sending that answer back needs a script. Nothing is stored or sent.
import { one } from "./dom";
import { prepareShare } from "./share";

const share = one<HTMLButtonElement>(document, "[data-share]");
const reply = one(document, "[data-reply]");
/** The page was written with its own letters. Whoever came with another order sends the letter they saw, and that order. */
const withTheirLetter = (text: string) => one(document, ".chosen .letter").textContent + text.slice(1);
reply.textContent = withTheirLetter(reply.textContent ?? "");
prepareShare(share, one(document, "[data-by-hand]"), withTheirLetter(share.dataset.share ?? "") + (one(document, ".lanes").dataset.order ?? ""));
share.hidden = false;
