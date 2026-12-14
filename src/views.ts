// The blueprint: where the camera looks for each step. The page's script reads this file, so it holds no texts.
import type { ServiceId } from "./services";

/** viewBox of the whole drawing, then of each service in page order. */
export const OVERVIEW = "60 60 1680 1120";
export const VIEWS: Record<ServiceId, string> = {
  software: "20 40 1100 860",
  publishing: "1040 100 940 680",
  hosting: "340 665 880 640",
  consultancy: "1000 700 1000 660",
};
