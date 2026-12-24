// The built site behind a real Apache, which reads public/.htaccess the way the OVH hosting does: one mistake in that
// file and every page answers with an error. Run `npm run build` first. Skipped on a computer without Apache; the
// publishing workflow has it, and there a missing Apache is a failure.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const PORT = 8099;
const MODULES = "/usr/lib/apache2/modules";
const START_ATTEMPTS = 50;
const START_PAUSE_MS = 100;

const hasApache = spawnSync("apache2", ["-v"]).status === 0;
const skip = hasApache || process.env.CI ? false : "Apache is not installed";
const folder = mkdtempSync(join(tmpdir(), "krosstack-apache-"));
let apache;

const configuration = `
ServerName krosstack.com
Listen 127.0.0.1:${PORT}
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
    request({ host: "127.0.0.1", port: PORT, path, headers: { host } }, (response) => {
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
  writeFileSync(join(folder, "apache.conf"), configuration);
  apache = spawn("apache2", ["-X", "-f", join(folder, "apache.conf")], { stdio: "inherit" });
  for (let attempt = 0; attempt < START_ATTEMPTS; attempt++) {
    try {
      await get("/");
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, START_PAUSE_MS));
    }
  }
  assert.fail("Apache did not start");
});

after(() => {
  apache?.kill();
  rmSync(folder, { recursive: true, force: true });
});

test("pages, policies and the AdMob file answer", { skip }, async () => {
  for (const path of ["/", "/nl/", "/privacy/", "/kroscourt/privacy/", "/kroskaart/privacy/", "/kroswoord/privacy/", "/app-ads.txt"]) {
    assert.equal((await get(path)).status, 200, path);
  }
});

test("no folder lists its files", { skip }, async () => {
  assert.equal((await get("/_astro/")).status, 403);
});

test("the bare address of an app opens its card on the homepage", { skip }, async () => {
  for (const app of ["kroscourt", "kroskaart", "kroswoord"]) {
    for (const path of [`/${app}`, `/${app}/`]) {
      assert.deepEqual(await get(path), { status: 302, location: `https://krosstack.com/#${app}` }, path);
    }
  }
});

test("www. goes to the same page without it", { skip }, async () => {
  assert.deepEqual(await get("/nl/", "www.krosstack.com"), { status: 301, location: "https://krosstack.com/nl/" });
});
