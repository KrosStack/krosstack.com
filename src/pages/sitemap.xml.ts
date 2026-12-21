// Builds dist/sitemap.xml. The site is one page in each language, plus the privacy policies of the apps
// (plain files in public/); another kind of page gets its own entry here.
import type { APIRoute } from "astro";
import { LOCALES, homePath } from "../locales";
import { SITE } from "../site";

const PAGES = [...LOCALES.map(homePath), "/kroscourt/privacy/", "/kroskaart/privacy/", "/kroswoord/privacy/"];

const source = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map((path) => `  <url><loc>${new URL(path, SITE.url).href}</loc></url>`).join("\n")}
</urlset>
`;

export const GET: APIRoute = () => new Response(source, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
