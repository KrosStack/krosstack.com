// The projects on the page, in order. Add one here and it appears.
import type { ImageMetadata } from "astro";

type Media =
  | { kind: "site"; desktop: ImageMetadata; phone: ImageMetadata; address: string }
  | { kind: "terminal"; lines: readonly string[] };

export interface Project {
  name: string;
  line: string;
  facts: readonly string[];
  /** Null while there is nothing public to open. */
  link: { href: string; label: string } | null;
  media: Media;
}

export const PROJECTS: readonly Project[] = [
  {
    name: "KrosScope",
    line: "A command line tool that reads a Kotlin, Android or Kotlin Multiplatform project and tells you which files a task touches.",
    facts: ["Open source", "Apache 2.0", "Kotlin"],
    link: { href: "https://github.com/KrosStack/KrosScope", label: "KrosScope on GitHub" },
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
