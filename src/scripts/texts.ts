// The page brings the texts the scripts need along, in its own language (src/components/Home.astro).
import type { ClientTexts } from "../texts/client";
import { byId } from "./dom";

export { fill } from "../texts/client";
export const TEXT = JSON.parse(byId("client-texts").textContent ?? "") as ClientTexts;
