// Draws the cards of KrosKaart, with the measures of ui/card/PlayingCard.kt and SuitShape.kt in its repository.
import { rankOf, suitOf, type Card } from "./hand";

const SVG = "http://www.w3.org/2000/svg";
const WIDTH = 200;
const HEIGHT = 290;
const ACE = 12;
const SPADES = 0;
/** Where the figure stands on a jack, queen or king. */
const FIGURE = { x: 52, y: 18, width: 134, height: 254 };

/** Spades, hearts, clubs and diamonds in a box of 1000 around zero. */
const SHAPES = [
  "M0-500c100 250 355 400 355 685a150 150 0 0 1-300 0 10 10 0 0 0-20 0c0 200 50 215 95 315h-260c45-100 95-115 95-315a10 10 0 0 0-20 0 150 150 0 0 1-300 0c0-285 255-435 355-685Z",
  "M0-300c0-100 100-200 200-200s200 100 200 250C400 0 0 400 0 500 0 400-400 0-400-250c0-150 100-250 200-250S0-400 0-300Z",
  "M30 150c5 235 55 250 100 350h-260c45-100 95-115 100-350a10 10 0 0 0-20 0 210 210 0 1 1-74-201 10 10 0 0 0 14-14 230 230 0 1 1 220 0 10 10 0 0 0 14 14 210 210 0 1 1-74 201 10 10 0 0 0-20 0Z",
  "M-400 0C-350 0 0-450 0-500 0-450 350 0 400 0 350 0 0 450 0 500 0 450-350 0-400 0Z",
];

const sides = (...heights: number[]) => heights.flatMap((y) => [[0, y], [1, y]]);
const middle = (...heights: number[]) => heights.map((y) => [0.5, y]);
/** Where the suits of a two to a ten stand, from 0 to 1 in both directions. */
const PIPS = [
  middle(0, 1),
  middle(0, 0.5, 1),
  sides(0, 1),
  [...sides(0, 1), ...middle(0.5)],
  sides(0, 0.5, 1),
  [...sides(0, 0.5, 1), ...middle(0.25)],
  [...sides(0, 0.5, 1), ...middle(0.25, 0.75)],
  [...sides(0, 0.333, 0.667, 1), ...middle(0.5)],
  [...sides(0, 0.333, 0.667, 1), ...middle(0.167, 0.833)],
];

function part(name: string, attributes: Record<string, string | number>, ...children: Node[]): SVGElement {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  element.append(...children);
  return element;
}

/** A suit of this height around a point. A negative height turns it over. */
const suitAt = (suit: number, x: number, y: number, height: number) => part("path", { d: SHAPES[suit], transform: `translate(${x} ${y}) scale(${height / 1000})` });

/** A suit on its own. The text next to it has to name it. */
export const drawSuit = (suit: number) => part("svg", { viewBox: "-500 -500 1000 1000", class: isRed(suit) ? "suit red" : "suit", "aria-hidden": "true" }, suitAt(suit, 0, 0, 1000));

const isRed = (suit: number) => suit % 2 === 1;

/** The face of a card, with what stands on its corner and the picture of its figure, if it has one. */
export function drawCard(card: Card, index: string, figure?: string): SVGElement {
  const suit = suitOf(card);
  const rank = rankOf(card);
  const corner = () => {
    // Only the ten is wider than its corner, so it is pressed together a little.
    const squeeze: Record<string, string | number> = index.length > 1 ? { textLength: 44, lengthAdjust: "spacingAndGlyphs" } : {};
    return [part("text", { x: 26.5, y: 55, "text-anchor": "middle", ...squeeze }, document.createTextNode(index)), suitAt(suit, 26.5, 84, 34)];
  };
  const face = figure
    ? [part("image", { ...FIGURE, href: figure, preserveAspectRatio: "none" }), part("rect", { ...FIGURE, class: "frame" })]
    : rank === ACE
      ? [suitAt(suit, 116, HEIGHT / 2, suit === SPADES ? 150 : 120)]
      : PIPS[rank].map(([x, y]) => suitAt(suit, 70 + x * 60, 50 + y * 190, y > 0.5 ? -40 : 40));
  // A court card has no room for a second index, and its figure already stands on its head.
  const turned = figure ? [] : [part("g", { transform: `rotate(180 ${WIDTH / 2} ${HEIGHT / 2})` }, ...corner())];
  return part("svg", { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: isRed(suit) ? "face red" : "face", "aria-hidden": "true" }, ...face, ...corner(), ...turned);
}
