// What the page of a shared hand cannot know when it is built: which day it is for the visitor, on what device, and how
// many points the sender made.
import { GAMES } from "../tegjyshi/games";
import { pointsIn, scoreText, withoutPoints } from "../tegjyshi/score";

/** No clock on earth is further ahead of UTC. */
const FURTHEST_AHEAD_MS = 14 * 60 * 60 * 1000;

const main = document.querySelector("main");
const { date, last, home } = main?.dataset ?? {};
const game = GAMES.find((each) => each === main?.dataset.game);
if (!main || !date || !last || !home || !game) throw new Error("This is not the page of a hand");

// A hand of a day that has not begun anywhere yet leads to today's hand.
if (date > new Date(Date.now() + FURTHEST_AHEAD_MS).toISOString().slice(0, 10)) location.replace(`${home}#today`);

const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
const isOver = today > last;
// The app is only for Android. An iPad says it is a Mac, but a Mac has no touch screen.
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

for (const part of main.querySelectorAll<HTMLElement>("[data-open], [data-over]")) {
  const { open, over, android, apple, send: dare } = part.dataset;
  const isForNow = isOver ? over !== undefined : open !== undefined;
  const isForDevice = isApple ? android === undefined : apple === undefined;
  part.hidden = !(isForNow && isForDevice && (dare === undefined || "share" in navigator));
}
main.classList.toggle("over", isOver);

const score = main.querySelector<HTMLElement>("[data-score]");
const pointless = score?.textContent ?? "";
const showPoints = () => {
  const points = pointsIn(location.hash, game);
  if (score) score.textContent = points === null ? pointless : scoreText(points, game, document.documentElement.lang === "en" ? "en" : "sq");
};
showPoints();
// Another link to the same day, opened in the same tab, only changes what is behind the #.
addEventListener("hashchange", showPoints);

const send = main.querySelector<HTMLElement>("[data-send]");
send?.addEventListener("click", () => {
  // Whoever sends the hand on did not make the points of the one who sent it to them.
  navigator.share({ text: send.dataset.send, url: withoutPoints(location.href) }).catch((problem: unknown) => {
    // Whoever closes the list of apps has changed their mind. In any other case the button is of no use here.
    send.hidden = !(problem instanceof DOMException && problem.name === "AbortError");
  });
});
