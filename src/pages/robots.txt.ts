// Builds dist/robots.txt. Every page may be read: while the site is a draft, the page's own "noindex" keeps it out
// of search results, and a crawler has to be allowed to read the page to see that.
import type { APIRoute } from "astro";
import { SITE } from "../site";

const source = `User-agent: *
Allow: /

Sitemap: ${new URL("/sitemap.xml", SITE.url).href}
`;

export const GET: APIRoute = () => new Response(source, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
