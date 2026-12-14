// The services in page order. Each one is a part of the blueprint drawing (src/components/Drawing.astro,
// src/drawing.ts); its name, line and items are in src/texts, once per language.
export const SERVICE_IDS = ["software", "publishing", "hosting", "consultancy"] as const;

export type ServiceId = (typeof SERVICE_IDS)[number];
