// What the tests of the app pages share: a built page in dist/ (run `npm run build` first) with everything it loads.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const DIST = fileURLToPath(new URL("../dist", import.meta.url));

/**
 * The page at this address and every script and style it loads, also through another one: the page comes first. It has to
 * load a file of each of these kinds, so that nothing is left out unseen.
 */
export function partsOf(address, kinds) {
  const parts = [readFileSync(join(DIST, address, "index.html"), "utf8")];
  const seen = new Set();
  for (const part of parts) {
    for (const [, file] of part.matchAll(/([\w.-]+\.(?:js|css))\b/g)) {
      const path = join(DIST, "_astro", file);
      if (seen.has(file) || !existsSync(path)) continue;
      seen.add(file);
      parts.push(readFileSync(path, "utf8"));
    }
  }
  for (const kind of kinds) assert.ok([...seen].some((file) => file.endsWith(kind)), `${kind} of ${address} among ${[...seen]}`);
  return parts;
}

/**
 * The privacy page of the website promises this for the pages behind a shared link. [hosts] are only in links that somebody
 * has to tap, [canonical] is the address that the page gives itself and [languages] are its addresses in every language.
 */
export function assertKeepsNothing(address, kinds, { canonical = address, languages = [], hosts = ["krosstack.com", "play.google.com"] } = {}) {
  const source = partsOf(address, kinds).join("\n");
  for (const way of ["localStorage", "sessionStorage", "indexedDB", "cookie=", "fetch(", "XMLHttpRequest", "sendBeacon", "WebSocket"]) {
    assert.ok(!source.includes(way), `${way} on ${address}`);
  }
  const named = new Set([...source.matchAll(/(?:https?:|["'(=])\/\/([\w.-]+)/g)].map((match) => match[1]));
  assert.deepEqual([...named].sort(), hosts);
  const loaded = [...source.matchAll(/<(?:script|img|link)\b[^>]*?\s(?:src|href)="((?:https?:)?\/\/[^"]*)"/g), ...source.matchAll(/(?:url\(|@import\s*)["']?((?:https?:)?\/\/[^"')]*)/g)];
  assert.deepEqual(loaded.map((match) => match[1]), [canonical, ...languages].map((own) => `https://krosstack.com${own}`), "only the page's own addresses");
}
