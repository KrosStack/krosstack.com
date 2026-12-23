// The projects on the page, in order. To add one: its name in PROJECT_IDS, its entry here, its card in
// src/components/Projects.astro and its texts in every language in src/texts.
import type { ImageMetadata } from "astro";
import type { AppId } from "./apps";
import type { Locale } from "./locales";

export const PROJECT_IDS = ["dsdent", "kroscourt", "krosscope"] as const;
export type ProjectId = (typeof PROJECT_IDS)[number];

export type Device = "desktop" | "phone" | "watch";
export type Moment = "top" | "services" | "before-after" | "work" | "setup" | "match" | "match-point" | "result";

/** Pictures of the same moments on two devices. The visitor swipes through the moments. */
export interface Showcase {
  devices: readonly Device[];
  moments: readonly Moment[];
  first: Moment;
}

export interface Project {
  name: string;
  /** Where the project can be opened. */
  link: string;
  colour: "gold" | "lime" | "blue";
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
  krosscope: { name: "KrosScope", link: "https://github.com/KrosStack/KrosScope", colour: "blue" },
};

export const SHOWCASES = {
  dsdent: { devices: ["desktop", "phone"], moments: ["top", "services", "before-after", "work"], first: "top" },
  kroscourt: { devices: ["phone", "watch"], moments: ["setup", "match", "match-point", "result"], first: "match-point" },
} as const satisfies Partial<Record<ProjectId, Showcase>>;
export type ShowcaseId = keyof typeof SHOWCASES;

const PICTURES = import.meta.glob<ImageMetadata>("./assets/projects/*.webp", { eager: true, import: "default" });

export function pictureOf(project: ShowcaseId, moment: Moment, locale: Locale, device: Device): ImageMetadata {
  const file = `./assets/projects/${project}-${moment}-${locale}-${device}.webp`;
  const picture = PICTURES[file];
  if (!picture) throw new Error(`There is no picture ${file}`);
  return picture;
}
