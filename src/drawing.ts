// The blueprint: where the camera looks for each step, and where each service's callouts point.
// Callout labels are the service items from src/texts, in the same order; the geometry lives here.
import { LOCALES, TEXTS } from "./locales";
import { PROJECTS } from "./projects";
import { SERVICE_IDS, type ServiceId } from "./services";
import type { Texts } from "./texts/en";

/** A yellow callout: a dot on the drawing, a leader line, and where its label starts (or ends, when it reads leftwards). */
export interface Callout {
  dot: readonly [number, number];
  leader: string;
  label: readonly [number, number];
  readsLeft?: boolean;
}

/** viewBox of the whole drawing, then of each service in page order. */
export const OVERVIEW = "60 60 1680 1120";
export const VIEWS: Record<ServiceId, string> = {
  software: "20 40 1100 860",
  publishing: "1040 100 940 680",
  hosting: "340 665 880 640",
  consultancy: "1000 700 1000 660",
};

export const CALLOUTS: Record<ServiceId, readonly Callout[]> = {
  software: [
    { dot: [600, 160], leader: "M600 160L640 100H760", label: [770, 107] },
    { dot: [890, 300], leader: "M890 300L930 260H960", label: [970, 267] },
    { dot: [200, 775], leader: "M200 775V860H240", label: [250, 867] },
    { dot: [676, 680], leader: "M676 680L760 760H800", label: [810, 767] },
  ],
  publishing: [
    { dot: [1690, 250], leader: "M1690 250L1730 210H1760", label: [1770, 217] },
    { dot: [1330, 620], leader: "M1330 620L1380 585H1420", label: [1430, 592] },
    { dot: [1640, 560], leader: "M1640 560L1690 610H1720", label: [1730, 617] },
  ],
  hosting: [
    { dot: [560, 930], leader: "M560 930L520 905H470", label: [460, 912], readsLeft: true },
    { dot: [560, 990], leader: "M560 990H470", label: [460, 997], readsLeft: true },
    { dot: [960, 920], leader: "M960 920L1000 870H1040", label: [1050, 877] },
    { dot: [1005, 1140], leader: "M1005 1140L1045 1170H1080", label: [1090, 1177] },
  ],
  consultancy: [
    { dot: [1210, 965], leader: "M1210 965H1150L1120 935", label: [1110, 941], readsLeft: true },
    { dot: [1385, 1100], leader: "M1385 1100V1180H1420", label: [1430, 1187] },
    { dot: [1674, 1090], leader: "M1674 1090H1760", label: [1770, 1097] },
    { dot: [1690, 939], leader: "M1690 939L1730 900H1760", label: [1770, 907] },
  ],
};

for (const locale of LOCALES) {
  for (const id of SERVICE_IDS) {
    const { items } = TEXTS[locale].services[id];
    if (CALLOUTS[id].length !== items.length) {
      throw new Error(`drawing.ts: ${id} has ${items.length} items in "${locale}" but ${CALLOUTS[id].length} callouts`);
    }
  }
}

/** The title block's drawing names in one language, one per sheet of the page, in order. */
export function sheetNames(texts: Texts): readonly string[] {
  return [
    texts.titleBlock.overview,
    ...SERVICE_IDS.map((id) => texts.services[id].name),
    ...PROJECTS.map((project) => project.name),
    texts.contact.heading,
  ];
}
