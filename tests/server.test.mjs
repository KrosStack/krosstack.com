// The built site behind a real Apache, which reads public/.htaccess the way the OVH hosting does: one mistake in that
// file and every page answers with an error. Run `npm run build` first. Skipped on a computer without Apache; the
// publishing workflow has it, and there a missing Apache is a failure.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { APP_IDS, POLICY_PAGES } from "../src/apps.ts";
import { freePort } from "./free-port.mjs";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const MODULES = "/usr/lib/apache2/modules";
const START_ATTEMPTS = 50;
const START_PAUSE_MS = 100;
const ANSWER_WITHIN_MS = 5000;

const hasApache = spawnSync("apache2", ["-v"]).status === 0;
const skip = hasApache || process.env.CI ? false : "Apache is not installed";
const folder = mkdtempSync(join(tmpdir(), "krosstack-apache-"));
let apache;
let port;

// The name says https and its port, as on the hosting: on port 80 every answer would be the redirect to https.
const configuration = () => `
ServerName https://krosstack.com:443
Listen 127.0.0.1:${port}
PidFile ${folder}/apache.pid
ErrorLog ${folder}/error.log
LoadModule mpm_event_module ${MODULES}/mod_mpm_event.so
LoadModule authz_core_module ${MODULES}/mod_authz_core.so
LoadModule autoindex_module ${MODULES}/mod_autoindex.so
LoadModule dir_module ${MODULES}/mod_dir.so
LoadModule mime_module ${MODULES}/mod_mime.so
LoadModule rewrite_module ${MODULES}/mod_rewrite.so
TypesConfig /etc/mime.types
DocumentRoot ${DIST}
<Directory ${DIST}>
  Options +Indexes +FollowSymLinks
  AllowOverride All
  Require all granted
  DirectoryIndex index.html
</Directory>
`;

/** The answer to a request, without following a redirect. */
function get(path, host = "krosstack.com") {
  return new Promise((resolve, reject) => {
    const timely = AbortSignal.timeout(ANSWER_WITHIN_MS);
    request({ host: "127.0.0.1", port, path, headers: { host }, signal: timely }, (response) => {
      response.resume();
      response.on("end", () => resolve({ status: response.statusCode, location: response.headers.location }));
    })
      .on("error", reject)
      .end();
  });
}

before(async () => {
  if (skip) return;
  assert.ok(existsSync(join(DIST, ".htaccess")), "dist/.htaccess is missing");
  port = await freePort();
  writeFileSync(join(folder, "apache.conf"), configuration());
  apache = spawn("apache2", ["-X", "-f", join(folder, "apache.conf")], { stdio: "inherit" });
  let problem;
  for (let attempt = 0; attempt < START_ATTEMPTS; attempt++) {
    try {
      await get("/");
      return;
    } catch (error) {
      problem = error;
      await new Promise((resolve) => setTimeout(resolve, START_PAUSE_MS));
    }
  }
  throw new Error("Apache did not start", { cause: problem });
});

after(() => {
  apache?.kill();
  const log = join(folder, "error.log");
  if (existsSync(log)) console.log(readFileSync(log, "utf8"));
  rmSync(folder, { recursive: true, force: true });
});

test("pages, policies, the AdMob file and the Discord file answer", { skip }, async () => {
  for (const path of ["/", "/nl/", "/privacy/", ...POLICY_PAGES, "/app-ads.txt", "/.well-known/discord"]) {
    assert.equal((await get(path)).status, 200, path);
  }
});

test("no folder lists its files", { skip }, async () => {
  assert.equal((await get("/_astro/")).status, 403);
});

test("the bare address of an app opens its own page, or else its card on the homepage", { skip }, async () => {
  for (const app of APP_IDS) {
    const { status, location } = await get(`/${app}/`);
    if (existsSync(join(DIST, app, "index.html"))) assert.equal(status, 200, app);
    else assert.deepEqual([status, location], [302, `https://krosstack.com/#${app}`], app);
  }
});

test("a shared puzzle opens, and a day without one opens KrosWoord's own page", { skip }, async () => {
  for (const path of ["/kroswoord/2026-12-24/", "/kroswoord/2026-12-24/preview.png"]) assert.equal((await get(path)).status, 200, path);
  assert.deepEqual(await get("/kroswoord/2099-01-01/"), { status: 302, location: "https://krosstack.com/kroswoord/" });
});

test("a shared question opens with its answers, and one without a page opens KrosTheory's own page", { skip }, async () => {
  for (const path of ["/krostheory/", "/krostheory/privacy/", "/krostheory/voorrang-001/", "/krostheory/voorrang-001/b/", "/krostheory/voorrang-001/preview.jpg"]) assert.equal((await get(path)).status, 200, path);
  for (const path of ["/krostheory/bestuurder-002/", "/Krostheory", "/KROSTHEORY/", "/krostheory/VOORRANG-001/"]) assert.deepEqual(await get(path), { status: 302, location: "https://krosstack.com/krostheory/" }, path);
});

test("a shared hand opens, and a day without one opens Te Gjyshi's own page in the same language", { skip }, async () => {
  for (const home of ["/tegjyshi/", "/tegjyshi/en/"]) {
    for (const path of [home, `${home}2026-12-23/`, `${home}2026-12-23/preview.jpg`, `${home}privacy/`]) assert.equal((await get(path)).status, 200, path);
    assert.deepEqual(await get(`${home}2099-01-01/`), { status: 302, location: `https://krosstack.com${home}` }, home);
  }
});

test("www. goes to the same page without it", { skip }, async () => {
  assert.deepEqual(await get("/nl/", "www.krosstack.com"), { status: 301, location: "https://krosstack.com/nl/" });
});
