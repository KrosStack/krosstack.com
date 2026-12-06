// The services in page order. Each one is a part of the blueprint drawing (src/components/Drawing.astro, src/drawing.ts).
export const SERVICES = [
  {
    id: "software",
    name: "Software development",
    line: "Built around the way your business works.",
    items: ["Web applications", "Android apps", "Desktop software", "Integrations"],
  },
  {
    id: "publishing",
    name: "Software publishing and licensing",
    line: "Finished software, licensed to your business.",
    items: ["Business licences", "Installation", "Updates"],
  },
  {
    id: "hosting",
    name: "Hosting and cloud services",
    line: "A place for your software and data to run.",
    items: ["Websites", "Applications", "Databases", "Backups"],
  },
  {
    id: "consultancy",
    name: "IT consultancy",
    line: "Advice before you build, buy or change something.",
    items: ["Systems", "Architecture", "Choosing software", "Planning"],
  },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];
