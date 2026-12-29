// The projects on the page, in order. To add one: its name in PROJECT_IDS, its entry here, its card in
// src/components/Projects.astro and its texts in every language in src/texts.
import type { ImageMetadata } from "astro";
import { APP_NAMES, STORE_PAGES, type AppId } from "./apps";
import type { Locale } from "./locales";

export const PROJECT_IDS = ["dsdent", "kroscourt", "kroskaart", "kroswoord", "krostheory", "tegjyshi", "krosscope"] as const;
export type ProjectId = (typeof PROJECT_IDS)[number];

export type Device = "desktop" | "phone" | "watch";
export type Moment =
  | ("top" | "services" | "before-after" | "work")
  | ("setup" | "match" | "match-point" | "result")
  | ("menu" | "bid" | "play")
  | ("puzzle" | "hint" | "solved" | "calendar")
  | ("question" | "answer" | "topics")
  | ("table" | "looks" | "dare");

/** Pictures of the same moments on one or two devices. The visitor swipes through the moments. */
export interface Showcase {
  devices: readonly Device[];
  moments: readonly Moment[];
  first: Moment;
  /** An app that isn't in every language of the site shows the same pictures on every page. */
  onlyIn?: Locale;
}

export interface Project {
  name: string;
  /** Where the project can be opened. */
  link: string;
  colour: "gold" | "lime" | "sky" | "brick" | "asphalt" | "petrol" | "blue";
  /** Two of these in a row share it. */
  half?: true;
  /** The app whose privacy policy belongs to this project. */
  app?: AppId;
}

export const PROJECTS: Record<ProjectId, Project> = {
  dsdent: { name: "D&S Belgium Auto Dent Group", link: "https://dsdentgroup.be/", colour: "gold" },
  kroscourt: {
    name: "KrosCourt",
    link: STORE_PAGES.kroscourt,
    colour: "lime",
    app: "kroscourt",
  },
  kroskaart: {
    name: "KrosKaart",
    link: STORE_PAGES.kroskaart,
    colour: "sky",
    half: true,
    app: "kroskaart",
  },
  kroswoord: {
    name: "KrosWoord",
    link: STORE_PAGES.kroswoord,
    colour: "brick",
    half: true,
    app: "kroswoord",
  },
  krostheory: {
    name: APP_NAMES.krostheory,
    link: STORE_PAGES.krostheory,
    colour: "asphalt",
    half: true,
    app: "krostheory",
  },
  tegjyshi: {
    name: APP_NAMES.tegjyshi,
    link: STORE_PAGES.tegjyshi,
    colour: "petrol",
    half: true,
    app: "tegjyshi",
  },
  krosscope: { name: "KrosScope", link: "https://github.com/KrosStack/KrosScope", colour: "blue" },
};

export const SHOWCASES = {
  dsdent: { devices: ["desktop", "phone"], moments: ["top", "services", "before-after", "work"], first: "top" },
  kroscourt: { devices: ["phone", "watch"], moments: ["setup", "match", "match-point", "result"], first: "match-point" },
  kroskaart: { devices: ["phone"], moments: ["menu", "bid", "play", "result"], first: "menu" },
  kroswoord: { devices: ["phone"], moments: ["puzzle", "hint", "solved", "calendar"], first: "puzzle", onlyIn: "nl" },
  krostheory: { devices: ["phone"], moments: ["question", "answer", "topics", "result"], first: "question", onlyIn: "nl" },
  tegjyshi: { devices: ["phone"], moments: ["menu", "table", "looks", "dare"], first: "menu", onlyIn: "en" },
} as const satisfies Partial<Record<ProjectId, Showcase>>;
export type ShowcaseId = keyof typeof SHOWCASES;

const PICTURES = import.meta.glob<ImageMetadata>("./assets/projects/*.webp", { eager: true, import: "default" });

export function pictureOf(project: ShowcaseId, moment: Moment, locale: Locale, device: Device): ImageMetadata {
  const { onlyIn }: Showcase = SHOWCASES[project];
  const file = `./assets/projects/${project}-${moment}-${onlyIn ?? locale}-${device}.webp`;
  const picture = PICTURES[file];
  if (!picture) throw new Error(`There is no picture ${file}`);
  return picture;
}
