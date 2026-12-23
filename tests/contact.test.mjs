// Runs the built contact.php on PHP's own server, with a stand-in for the mail program that writes each mail to a file.
// Run `npm run build` first. Nothing is sent.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, beforeEach, test } from "node:test";
import { LIMITS } from "../src/form-limits.ts";

const hasPhp = spawnSync("php", ["-v"]).status === 0;
// On a computer without PHP these are skipped; the check on GitHub has it and must run them.
const options = { skip: !hasPhp && !process.env.CI && "PHP is not installed" };

const folder = mkdtempSync(join(tmpdir(), "krosstack-contact-"));
const [web, mails, record] = [join(folder, "www"), join(folder, "mails"), join(folder, "contact-limits")];
let server;
let address;

const freePort = () =>
  new Promise((resolve) => {
    const probe = createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

before(async () => {
  if (options.skip) return;
  mkdirSync(web);
  mkdirSync(mails);
  copyFileSync(fileURLToPath(new URL("../dist/contact.php", import.meta.url)), join(web, "contact.php"));
  const mailer = join(folder, "mailer.php").replaceAll("\\", "/");
  writeFileSync(
    mailer,
    `<?php $mail = stream_get_contents(STDIN);
    if (strpos($mail, 'the mail program refuses this') !== false) exit(1);
    file_put_contents(__DIR__ . '/mails/' . count(scandir(__DIR__ . '/mails')) . '.txt', $mail);`,
  );
  const port = await freePort();
  address = `http://127.0.0.1:${port}/contact.php`;
  server = spawn("php", ["-d", `sendmail_path=php ${mailer}`, "-S", `127.0.0.1:${port}`, "-t", web], { stdio: "ignore" });
  for (let tries = 0; tries < 50; tries++) {
    if (await fetch(address).catch(() => null)) return;
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error("PHP's server did not start");
});
beforeEach(() => {
  for (const path of [record, mails]) rmSync(path, { recursive: true, force: true });
  if (!options.skip) mkdirSync(mails);
});
after(async () => {
  if (server) {
    const ended = new Promise((done) => server.once("exit", done));
    server.kill();
    await ended;
  }
  rmSync(folder, { recursive: true, force: true });
});

const GOOD = {
  name: "A visitor",
  email: "visitor@example.com",
  message: "Hello",
  elapsed: "20",
  lang: "en",
  plan: "",
  old: "",
  website: "",
};
const post = async (changes = {}, accept = "application/json") => {
  const response = await fetch(address, {
    method: "POST",
    body: new URLSearchParams({ ...GOOD, ...changes }),
    headers: { Accept: accept },
  });
  const body = await response.text();
  return { status: response.status, ...(accept === "application/json" ? JSON.parse(body) : { body }) };
};
const sentMails = () => readdirSync(mails).map((file) => readFileSync(join(mails, file), "utf8").replaceAll("\r\n", "\n"));
const nothingSent = () => assert.deepEqual(sentMails(), []);

test("a message arrives with the visitor's address to answer to", options, async () => {
  assert.deepEqual(await post(), { status: 200, ok: true, code: "sent" });
  const [mail, ...more] = sentMails();
  assert.equal(more.length, 0);
  assert.match(mail, /^Reply-To: visitor@example\.com$/m);
  assert.ok(mail.trimEnd().endsWith("Name: A visitor\nE-mail: visitor@example.com\n\nHello"), mail);
});

test("the picked blocks and the software of today come along", options, async () => {
  assert.equal((await post({ plan: "Een webapplicatie.\nWaar wordt het gebruikt? Aan een bureau.", old: "Excel é" })).code, "sent");
  const [mail] = sentMails();
  assert.ok(mail.includes("\nPicked: Een webapplicatie. Waar wordt het gebruikt? Aan een bureau.\nSoftware now: Excel é\n\nHello"), mail);
});

/** An address of this length that is right in every other way. */
const addressOf = (length) => {
  const domain = `${`${"b".repeat(60)}.`.repeat(4)}be`;
  return `visitor@${domain.slice(domain.length - (length - "visitor@".length))}`;
};

test("missing, wrong and too long fields are refused", options, async () => {
  const wrong = [{ name: " " }, { email: "" }, { message: "" }, { email: "not an address" }, { email: "visitor@example" }];
  const tooLong = Object.entries(LIMITS).map(([field, limit]) => ({
    [field]: field === "email" ? addressOf(limit + 1) : "é".repeat(limit + 1),
  }));
  assert.equal(tooLong.length, 5);
  for (const changes of [...wrong, ...tooLong]) {
    assert.deepEqual(await post(changes), { status: 400, ok: false, code: "invalid" }, Object.keys(changes)[0]);
  }
  nothingSent();
  assert.equal(addressOf(LIMITS.email).length, LIMITS.email);
  const atTheLimit = {
    email: addressOf(LIMITS.email),
    name: "é".repeat(LIMITS.name),
    message: "é".repeat(LIMITS.message),
    plan: "é".repeat(LIMITS.plan),
    old: "é".repeat(LIMITS.old),
  };
  assert.equal((await post(atTheLimit)).code, "sent");
});

test("a line break in a field cannot add a mail header", options, async () => {
  assert.equal((await post({ email: "visitor@example.com\r\nBcc: other@example.com" })).code, "invalid");
  assert.equal((await post({ name: "A visitor\r\nBcc: other@example.com" })).code, "sent");
  const [mail] = sentMails();
  assert.doesNotMatch(mail, /^Bcc:/m);
});

test("robots are not let through", options, async () => {
  assert.deepEqual(await post({ website: "https://example.com" }), { status: 200, ok: true, code: "sent" }, "it is not told");
  assert.equal((await post({ elapsed: "2" })).code, "unverified");
  assert.equal((await post({ elapsed: "" })).code, "unverified");
  assert.equal((await fetch(address)).status, 405);
  nothingSent();
});

test("a fourth message within ten minutes has to wait", options, async () => {
  for (let i = 0; i < 3; i++) assert.equal((await post()).code, "sent");
  assert.deepEqual(await post(), { status: 429, ok: false, code: "busy" });
  assert.equal(sentMails().length, 3);
});

test("the server keeps a time and a code, never the address, and drops them after a day", options, async () => {
  mkdirSync(record);
  const now = Math.floor(Date.now() / 1000);
  const [old, recent] = [
    [now - 86401, "old"],
    [now - 80000, "recent"],
  ];
  writeFileSync(join(record, "sent.json"), JSON.stringify([old, recent]));
  assert.equal((await post()).code, "sent");
  const kept = JSON.parse(readFileSync(join(record, "sent.json"), "utf8"));
  assert.equal(kept.length, 2);
  assert.deepEqual(kept[0], recent);
  assert.ok(Math.abs(kept[1][0] - now) < 10);
  assert.match(kept[1][1], /^[0-9a-f]{64}$/);
});

// PHP for Windows calls every mail sent, whatever the mail program answers. The check on GitHub runs on Linux.
const onWindows = process.platform === "win32" && "PHP for Windows does not tell";
test("a mail program that fails is not called sent", { skip: options.skip || onWindows }, async () => {
  assert.deepEqual(await post({ message: "the mail program refuses this" }), { status: 500, ok: false, code: "failed" });
  nothingSent();
});

test("without JavaScript the answer is a page in the language of the form", options, async () => {
  const dutch = await post({ lang: "nl", elapsed: "" }, "text/html");
  assert.equal(dutch.status, 400);
  assert.match(dutch.body, /<html lang="nl">/);
  assert.ok(
    dutch.body.includes("Het bericht is niet verzonden") &&
      dutch.body.includes('href="mailto:') &&
      dutch.body.includes('href="/nl/#contact"'),
    dutch.body,
  );
  assert.match((await post({ lang: "xx" }, "text/html")).body, /<html lang="en">/);
  assert.equal(existsSync(join(web, "contact-limits")), false, "the record is kept outside the web folder");
});
