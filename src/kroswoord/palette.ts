// KrosWoord's colours: every weekday has its own house under its own sky, by day and by night. The values are the
// app's own (DayPalette.kt in its repository), so the page and the app show the same house on the same day.

/** What each part of the scene is painted with: a colour, or in the page a CSS variable that holds it. */
export interface Paint {
  sky: string;
  onSky: string;
  wall: string;
  stone: string;
  glass: string;
  bars: string;
  pane: string;
  onPane: string;
  fresh: string;
  door: string;
  street: string;
  onStreet: string;
  onStreetMuted: string;
  joint: string;
  tool: string;
  tileEdge: string;
  /** The houses on the other side of the square, and their stones. */
  far: string;
  farStone: string;
  error: string;
  action: string;
  onAction: string;
}

interface Facade {
  sky: string;
  nightSky: string;
  wall: string;
  nightWall: string;
  fresh: string;
  door: string;
}

const INK = "#1e1b22";
const WHITE = "#ffffff";
const FAR_BY_DAY = 0.1;
const FAR_BY_NIGHT = 0.08;
/** How much paler the stones are than the walls, from so far away. */
const STONE_HAZE = 0.45;
/** Below this luminance white letters on a wall have more contrast than dark ones. */
const DARK_WALL = 0.18;

/** From Sunday to Saturday, as `Date` counts the days of a week. */
const FACADES: readonly Facade[] = [
  { sky: "#dcd6ee", nightSky: "#241d3b", wall: "#74452f", nightWall: "#8a5438", fresh: "#ffc23d", door: "#2b5e4c" },
  { sky: "#f7d9c6", nightSky: "#2a2233", wall: "#55748c", nightWall: "#5c7e99", fresh: "#ffc23d", door: "#8c2f28" },
  { sky: "#c4e4f2", nightSky: "#14283f", wall: "#cf3f2e", nightWall: "#cb4534", fresh: "#ffc23d", door: "#1f5a47" },
  { sky: "#f6d3d0", nightSky: "#2b1d2e", wall: "#23614e", nightWall: "#2c7560", fresh: "#ffc23d", door: "#9a2f27" },
  { sky: "#cde9e1", nightSky: "#12302f", wall: "#d8692a", nightWall: "#d96f32", fresh: "#a9dbf5", door: "#24564a" },
  { sky: "#f8e3ae", nightSky: "#2c2413", wall: "#744a73", nightWall: "#85568a", fresh: "#ffb04a", door: "#1f4f5c" },
  { sky: "#bcd8f0", nightSky: "#21301f", wall: "#e0a02f", nightWall: "#d99a2c", fresh: "#9fd4f5", door: "#8a2d26" },
];

const channels = (colour: string) => [1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16));

function mix(from: string, to: string, share: number): string {
  const target = channels(to);
  const mixed = channels(from).map((value, i) => Math.round(value + (target[i] - value) * share));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

/** The colours of the houses in the distance under a sky. */
function distance(sky: string, shade: string, share: number): Pick<Paint, "far" | "farStone"> {
  const far = mix(sky, shade, share);
  return { far, farStone: mix(far, sky, STONE_HAZE) };
}

function luminance(colour: string): number {
  const [red, green, blue] = channels(colour).map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function byDay(weekday: number): Paint {
  const { sky, wall, fresh, door } = FACADES[weekday];
  return {
    sky,
    onSky: INK,
    wall,
    stone: WHITE,
    glass: "#2b2a33",
    bars: "#6d6c78",
    pane: WHITE,
    onPane: INK,
    fresh,
    door,
    street: "#cfcbc5",
    onStreet: INK,
    onStreetMuted: "#4a4751",
    joint: "#bdb8b1",
    tool: "#eceae6",
    tileEdge: "#8b8680",
    ...distance(sky, INK, FAR_BY_DAY),
    error: "#a32014",
    action: wall,
    onAction: luminance(wall) < DARK_WALL ? WHITE : INK,
  };
}

export function byNight(weekday: number): Paint {
  const { nightSky, nightWall, fresh, door } = FACADES[weekday];
  return {
    sky: nightSky,
    onSky: WHITE,
    wall: nightWall,
    stone: "#f2e6d0",
    glass: "#1c1a24",
    bars: "#5b5866",
    pane: "#ffe7a3",
    onPane: INK,
    fresh,
    door,
    street: "#1b1920",
    onStreet: WHITE,
    onStreetMuted: "#b4b0bc",
    joint: "#26232c",
    tool: "#37333f",
    tileEdge: "#8c7b4c",
    ...distance(nightSky, WHITE, FAR_BY_NIGHT),
    error: "#ff9a8a",
    action: "#ffe7a3",
    onAction: INK,
  };
}

const PARTS = Object.keys(byDay(0)) as (keyof Paint)[];

/** Every part painted with the CSS variable of its name, so the page can go from day to night. */
export const VARIABLES = Object.fromEntries(PARTS.map((part) => [part, `var(--${part})`])) as unknown as Paint;

const declarations = (paint: Paint) => PARTS.map((part) => `--${part}:${paint[part]}`).join(";");

/** The colours of a weekday as CSS: by night on a device set to dark, and once the puzzle is solved. */
export function paletteCss(weekday: number): string {
  const night = declarations(byNight(weekday));
  return `:root{${declarations(byDay(weekday))}}@media (prefers-color-scheme:dark){:root{${night}}}:root.night{${night}}`;
}
