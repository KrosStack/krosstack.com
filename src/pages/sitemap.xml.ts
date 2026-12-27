// Builds dist/sitemap.xml: the site's own pages in each language, the pages of the apps and their privacy policies.
import type { APIRoute } from "astro";
import { APP_PAGES, POLICY_PAGES, TERMS_PAGE } from "../apps";
import { LOCALES, PAGE_IDS, pathOf } from "../locales";
import { SITE } from "../site";

const PAGES = [...PAGE_IDS.flatMap((page) => LOCALES.map((locale) => pathOf(page, locale))), ...APP_PAGES, ...POLICY_PAGES, TERMS_PAGE];

const source = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map((path) => `  <url><loc>${new URL(path, SITE.url).href}</loc></url>`).join("\n")}
</urlset>
`;

export const GET: APIRoute = () => new Response(source, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
