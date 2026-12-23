// The projects on the page, in order. To add one: its name in PROJECT_IDS, its entry here, its card in
// src/components/Projects.astro and its texts in every language in src/texts.
import type { ImageMetadata } from "astro";
import type { AppId } from "./apps";
import type { Locale } from "./locales";

export const PROJECT_IDS = ["dsdent", "kroscourt", "kroskaart", "kroswoord", "krosscope"] as const;
export type ProjectId = (typeof PROJECT_IDS)[number];

export type Device = "desktop" | "phone" | "watch";
export type Moment =
  | ("top" | "services" | "before-after" | "work")
  | ("setup" | "match" | "match-point" | "result")
  | ("menu" | "bid" | "play" | "score")
  | ("puzzle" | "solved" | "stats");

/** Pictures of the same moments on one or two devices. The visitor swipes through the moments. */
export interface Showcase {
  devices: readonly Device[];
  moments: readonly Moment[];
  first: Moment;
  /** An app in one language shows the same pictures on every page. */
  onlyIn?: Locale;
}

export interface Project {
  name: string;
  /** Where the project can be opened. */
  link: string;
  colour: "gold" | "lime" | "felt" | "amber" | "blue";
  /** Two of these in a row share it. */
  half?: true;
  /** The app whose privacy policy belongs to this project. */
  app?: AppId;
}

export const PROJECTS: Record<ProjectId, Project> = {
  dsdent: { name: "D&S Belgium Auto Dent Group", link: "https://dsdentgroup.be/", colour: "gold" },
  kroscourt: {
    name: "KrosCourt",
    link: "https://play.google.com/store/apps/details?id=com.krosstack.kroscourt",
    colour: "lime",
    app: "kroscourt",
  },
  kroskaart: {
    name: "KrosKaart",
    link: "https://play.google.com/store/apps/details?id=be.krosstack.kroskaart",
    colour: "felt",
    half: true,
    app: "kroskaart",
  },
  kroswoord: {
    name: "KrosWoord",
    link: "https://play.google.com/store/apps/details?id=be.krosstack.kroswoord",
    colour: "amber",
    half: true,
    app: "kroswoord",
  },
  krosscope: { name: "KrosScope", link: "https://github.com/KrosStack/KrosScope", colour: "blue" },
};

export const SHOWCASES = {
  dsdent: { devices: ["desktop", "phone"], moments: ["top", "services", "before-after", "work"], first: "top" },
  kroscourt: { devices: ["phone", "watch"], moments: ["setup", "match", "match-point", "result"], first: "match-point" },
  kroskaart: { devices: ["phone"], moments: ["menu", "bid", "play", "score"], first: "play" },
  kroswoord: { devices: ["phone"], moments: ["menu", "puzzle", "solved", "stats"], first: "puzzle", onlyIn: "nl" },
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
