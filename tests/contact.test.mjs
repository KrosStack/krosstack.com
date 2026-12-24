// Runs the built contact.php on PHP's own server, with a stand-in for the mail program that writes each mail to a file.
// Run `npm run build` first. Nothing is sent.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash, createPublicKey, verify } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, beforeEach, test } from "node:test";
import { LIMITS } from "../src/form-limits.ts";
import { SITE } from "../src/site.ts";

const hasPhp = spawnSync("php", ["-v"]).status === 0;
// On a computer without PHP these are skipped; the check on GitHub has it and must run them.
const onWindows = process.platform === "win32";
const options = { skip: !hasPhp && !process.env.CI && "PHP is not installed" };

const folder = mkdtempSync(join(tmpdir(), "krosstack-contact-"));
const [web, mails, record] = [join(folder, "www"), join(folder, "mails"), join(folder, "contact-limits")];
const keyFile = join(folder, "contact-key", "form.pem");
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
    $body = base64_decode(preg_split('/\\R\\R/', $mail, 2)[1]);
    if (strpos($body, 'the mail program refuses this') !== false) exit(1);
    file_put_contents(__DIR__ . '/mails/' . count(scandir(__DIR__ . '/mails')) . '.txt', $mail);`,
  );
  const port = await freePort();
  address = `http://127.0.0.1:${port}/contact.php`;
  // PHP for Windows makes no key without a settings file for OpenSSL, and comes without one in the place it looks.
  const settings = join(folder, "openssl.cnf");
  writeFileSync(settings, "[req]\ndistinguished_name = name\n[name]\n");
  const env = onWindows ? { ...process.env, OPENSSL_CONF: settings } : process.env;
  server = spawn("php", ["-d", `sendmail_path=php ${mailer}`, "-S", `127.0.0.1:${port}`, "-t", web], { stdio: "ignore", env });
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
const rawMails = () => readdirSync(mails).map((file) => readFileSync(join(mails, file), "utf8").replaceAll("\r\n", "\n"));
const partsOf = (mail) => [mail.slice(0, mail.indexOf("\n\n")), mail.slice(mail.indexOf("\n\n") + 2)];
/** The mails as a reader sees them: the headers, and the text that travels as base64. */
const sentMails = () =>
  rawMails().map((mail) => {
    const [headers, body] = partsOf(mail);
    return `${headers}\n\n${Buffer.from(body, "base64").toString("utf8")}`;
  });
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

/** The key a receiver finds in DNS, from the record that contact.php shows. */
const publishedKey = async () => {
  const response = await fetch(`${address}?dns-record`);
  assert.equal(response.status, 200);
  const [name, value] = (await response.text()).split("\n");
  assert.equal(name, `${SITE.formSignature}._domainkey.krosstack.com`);
  const base64 = value.match(/^v=DKIM1; k=rsa; p=([A-Za-z0-9+/]+=*)$/)?.[1];
  assert.ok(base64, value);
  return createPublicKey({ key: Buffer.from(base64, "base64"), format: "der", type: "spki" });
};
/** Checks a mail the way a receiver does (RFC 6376, relaxed/relaxed): the tags, or an error that says what is wrong. */
const checkSignature = (mail, key) => {
  const [head, body] = partsOf(mail);
  const headers = new Map(head.split("\n").map((line) => [line.slice(0, line.indexOf(":")).toLowerCase(), line.slice(line.indexOf(":") + 1)]));
  const relaxed = (name, value) => `${name}:${value.replace(/[ \t]+/g, " ").trim()}`;
  const signature = headers.get("dkim-signature");
  assert.ok(signature, "the mail is signed");
  const tags = Object.fromEntries(signature.split(";").map((tag) => [tag.slice(0, tag.indexOf("=")).trim(), tag.slice(tag.indexOf("=") + 1).trim()]));
  const signedBody = `${body.replace(/\n+$/, "")}\n`.replaceAll("\n", "\r\n");
  assert.equal(tags.bh, createHash("sha256").update(signedBody).digest("base64"), "the body is what was signed");
  const signedHeaders = [
    ...tags.h.split(":").map((name) => relaxed(name, headers.get(name))),
    relaxed("dkim-signature", signature.replace(/b=[^;]*$/, "b=")),
  ].join("\r\n");
  assert.ok(verify("sha256", Buffer.from(signedHeaders), key, Buffer.from(tags.b, "base64")), "the headers are what was signed");
  return tags;
};

test("each mail is signed as the domain in its From address, with the key that DNS shows", options, async () => {
  const key = await publishedKey();
  // A paragraph longer than the 998 characters that a line of a mail may have.
  const changes = { name: "Zoë  de  Wit", message: `Eén regel: ${"é€ ".repeat(600)}\n\n\nEinde  \n`, plan: "Een app.", old: "Excel" };
  assert.equal((await post(changes)).code, "sent");
  assert.equal((await post()).code, "sent");
  const signed = rawMails();
  assert.equal(signed.length, 2);
  for (const mail of signed) {
    assert.ok(mail.split("\n").every((line) => line.length <= 998));
    const tags = checkSignature(mail, key);
    assert.equal(mail.match(/^From: .*<[^@>]+@([^>]+)>$/m)[1], tags.d);
    assert.deepEqual([tags.d, tags.s], ["krosstack.com", SITE.formSignature]);
    for (const name of ["from", "to", "subject", "reply-to", "date"]) assert.ok(tags.h.split(":").includes(name), name);
    assert.throws(() => checkSignature(mail.replace(/^Reply-To: .*$/m, "Reply-To: other@example.com"), key), /headers/);
  }
  assert.equal(existsSync(join(web, "contact-key")), false, "the key is kept outside the web folder");
});

test("a key that cannot be read is kept, and the message goes out unsigned", options, async () => {
  await publishedKey();
  const good = readFileSync(keyFile, "utf8");
  try {
    writeFileSync(keyFile, "damaged");
    assert.equal((await post()).code, "sent");
    const [mail] = sentMails();
    assert.doesNotMatch(mail, /^DKIM-Signature:/m);
    assert.ok(mail.trimEnd().endsWith("Hello"), mail);
    assert.equal(readFileSync(keyFile, "utf8"), "damaged");
    assert.equal((await fetch(`${address}?dns-record`)).status, 500);
  } finally {
    writeFileSync(keyFile, good);
  }
});

// PHP for Windows calls every mail sent, whatever the mail program answers. The check on GitHub runs on Linux.
test("a mail program that fails is not called sent", { skip: options.skip || (onWindows && "PHP for Windows does not tell") }, async () => {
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
