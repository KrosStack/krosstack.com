// The projects on the page, in order. To add one: its name in PROJECT_IDS, its entry here, and its texts in every
// language in src/texts.
import type { ImageMetadata } from "astro";

type Media =
  | { kind: "site"; desktop: ImageMetadata; phone: ImageMetadata; address: string }
  | { kind: "terminal"; lines: readonly string[] };

export const PROJECT_IDS = ["krosscope"] as const;
export type ProjectId = (typeof PROJECT_IDS)[number];

export interface Project {
  id: ProjectId;
  name: string;
  /** Where the project can be opened. Null while there is nothing public to open. */
  link: string | null;
  media: Media;
}

export const PROJECTS: readonly Project[] = [
  {
    id: "krosscope",
    name: "KrosScope",
    link: "https://github.com/KrosStack/KrosScope",
    // Real output of kscope 0.1.0-SNAPSHOT on the sample workspace in its own repository.
    media: {
      kind: "terminal",
      lines: [
        "$ kscope scan",
        "Reading the build model: 35 source sets (2.0 s)",
        "Analysing sources: 68 units (6.6 s)",
        "Done in 9.6 s.",
        "",
        "$ kscope info",
        "Indexed 154 files in 14 modules: 1,039 symbols and 3,563 relationships.",
        "",
        "Structure",
        "  Repositories  1",
        "  Build roots   2",
        "  Modules       14",
        "  Source sets   35",
        "  Targets       17",
        "  Variants      14",
      ],
    },
  },
];
