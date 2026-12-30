// The built site in dist/: run `npm run build` first. Every page, link and picture is there, and everybody can reach the
// privacy policy of each app.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { SITE } from "../src/site.ts";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const read = (path) => readFileSync(join(DIST, path), "utf8");
const files = readdirSync(DIST, { recursive: true }).map((file) => file.replaceAll("\\", "/"));
const htmlFiles = files.filter((file) => file.endsWith(".html"));
/** The address of a page in dist/, as a visitor sees it. */
const addressOf = (file) => `/${file.replace(/index\.html$/, "")}`;
const fileAt = (address) => (address.endsWith("/") ? `${address}index.html` : address).slice(1);

const APPS = { kroscourt: "KrosCourt", kroskaart: "KrosKaart", kroswoord: "KrosWoord", krostheory: "Theorie Trainer B", tegjyshi: "Te Gjyshi" };
const PACKAGES = {
  kroscourt: "com.krosstack.kroscourt",
  kroskaart: "be.krosstack.kroskaart",
  kroswoord: "be.krosstack.kroswoord",
  krostheory: "be.krosstack.theorie",
  tegjyshi: "be.krosstack.tegjyshi",
};
const PAGES = { home: { en: "/", nl: "/nl/" }, privacy: { en: "/privacy/", nl: "/nl/privacy/" } };
/** Te Gjyshi opens these from its settings. */
const TEGJYSHI_POLICIES = { sq: "/tegjyshi/privacy/", en: "/tegjyshi/en/privacy/" };
const THEORY_POLICY = "/krostheory/privacy/";
/** Where a visitor reads the policy of an app: the part in their language, or the page in the language that they most likely know. */
const POLICY_LINKS = {
  en: { kroscourt: "/kroscourt/privacy/#en", kroskaart: "/kroskaart/privacy/#en", kroswoord: "/kroswoord/privacy/#en", krostheory: THEORY_POLICY, tegjyshi: TEGJYSHI_POLICIES.en },
  nl: { kroscourt: "/kroscourt/privacy/#nl", kroskaart: "/kroskaart/privacy/#nl", kroswoord: "/kroswoord/privacy/#nl", krostheory: THEORY_POLICY, tegjyshi: TEGJYSHI_POLICIES.en },
};
const POLICIES = ["/kroscourt/privacy/", "/kroskaart/privacy/", "/kroswoord/privacy/", THEORY_POLICY, ...Object.values(TEGJYSHI_POLICIES)];
/** The terms of use of the apps, with these languages one below the other. */
const TERMS_PAGE = "/terms/";
const TERMS_LANGUAGES = ["en", "nl", "fr", "it", "es"];
/** Shared as QR codes with the people who test KrosCourt, and in no list. */
const FOR_TESTERS = ["/kroscourt/friends/", "/kroscourt/test/"];
const PUZZLES = JSON.parse(readFileSync(new URL("../src/kroswoord/days.json", import.meta.url), "utf8")).map(({ date }) => `/kroswoord/${date}/`);
/** The pages of apps that search engines may show. */
const TEGJYSHI = ["/tegjyshi/", "/tegjyshi/en/"];
const APP_PAGES = ["/kroskaart/", "/kroskaart/en/", "/kroskaart/fr/", "/krostheory/", "/kroswoord/", ...TEGJYSHI];
const THEORY_PAGES = [...JSON.parse(readFileSync(new URL("../src/krostheory/questions.json", import.meta.url), "utf8")).flatMap(({ id }) => ["", "a/", "b/", "c/"].map((answer) => `/krostheory/${id}/${answer}`))];
const HANDS = JSON.parse(readFileSync(new URL("../src/tegjyshi/hands.json", import.meta.url), "utf8")).flatMap(({ date }) => TEGJYSHI.map((home) => `${home}${date}/`));
/** Where the card of an app on the homepage leads to try it. KrosCourt has no page. */
const TRY_LINKS = {
  en: { kroskaart: "/kroskaart/en/", kroswoord: "/kroswoord/#today", krostheory: "/krostheory/", tegjyshi: "/tegjyshi/en/#today" },
  nl: { kroskaart: "/kroskaart/", kroswoord: "/kroswoord/#today", krostheory: "/krostheory/", tegjyshi: "/tegjyshi/en/#today" },
};
const everyPage = Object.values(PAGES).flatMap((page) => Object.entries(page).map(([locale, address]) => ({ locale, address })));

test("the site has exactly the pages it should have", () => {
  const expected = [...everyPage.map(({ address }) => address), ...POLICIES, TERMS_PAGE, ...FOR_TESTERS, ...APP_PAGES, ...PUZZLES, ...THEORY_PAGES, ...HANDS];
  assert.deepEqual(htmlFiles.map(addressOf).sort(), expected.sort());
});

test("every link, picture and file on every page exists", () => {
  let checked = 0;
  for (const file of htmlFiles) {
    const html = read(file).replaceAll("&quot;", '"');
    const links = [...html.matchAll(/\s(?:href|src|action)="([^"]*)"/g), ...html.matchAll(/"src":"([^"]*)"/g)].map((match) => match[1]);
    for (const link of links) {
      const { origin, pathname, hash, protocol } = new URL(link, SITE.url + addressOf(file));
      if (!/^https?:$/.test(protocol) || origin !== SITE.url) continue;
      const target = fileAt(pathname);
      assert.ok(existsSync(join(DIST, target)), `${file} links to ${link}`);
      if (hash) assert.match(read(target), new RegExp(`\\sid="${hash.slice(1)}"`), `${file} links to ${link}`);
      checked++;
    }
  }
  assert.ok(checked > 100, `only ${checked} links were found`);
});

test("each page names itself and the same page in the other language", () => {
  for (const page of Object.values(PAGES)) {
    for (const [locale, address] of Object.entries(page)) {
      const html = read(fileAt(address));
      assert.match(html, new RegExp(`<html lang="${locale}"`));
      assert.ok(html.includes(`<link rel="canonical" href="${SITE.url}${address}"`), address);
      for (const [other, otherAddress] of Object.entries(page)) {
        assert.ok(html.includes(`hreflang="${other}" href="${SITE.url}${otherAddress}"`), `${address} names ${other}`);
      }
      const [other, otherAddress] = Object.entries(page).find(([each]) => each !== locale);
      assert.match(html, new RegExp(`<a href="${otherAddress}" lang="${other}"[^>]*data-language="${other}"`), `the switch on ${address}`);
    }
  }
});

test("only / (the device's language), a link to today and a puzzle or hand of a day to come send visitors on", () => {
  const sendsOn = (file) => /\blocation(?:\.href)?=[^=]|\blocation\.(?:replace|assign)\(/.test(read(file));
  assert.deepEqual(htmlFiles.filter(sendsOn).map(addressOf).sort(), ["/", "/kroswoord/", ...TEGJYSHI, ...HANDS].sort());
  const scripts = files.filter((file) => file.endsWith(".js") && sendsOn(file)).map((file) => file.split("/").at(-1));
  const loading = htmlFiles.filter((file) => scripts.some((script) => read(file).includes(script)));
  assert.deepEqual(loading.map(addressOf).sort(), PUZZLES.toSorted());
});

test("the listed page of a daily app shows a link to today, and sends on only a visitor who asked for today", (t) => {
  const zone = process.env.TZ;
  t.after(() => (zone === undefined ? delete process.env.TZ : (process.env.TZ = zone)));
  const listed = [["/kroswoord/", PUZZLES], ...TEGJYSHI.map((home) => [home, HANDS.filter((address) => address.startsWith(`${home}2`))])];
  for (const [home, days] of listed) {
    const html = read(fileAt(home));
    assert.match(html, /<a id="today"[^>]*\shidden/, `${home} without JavaScript`);
    /** What the head's scripts do for a visitor who opens the page with this ending, and taps the link on [tapped]. */
    const visit = (opened, hash, tapped = opened) => {
      let now = new Date(opened);
      const on = {};
      const addEventListener = (event, listener) => (on[event] = listener);
      const sentTo = [];
      const link = { hidden: true, addEventListener };
      let isRead = false;
      const document = { getElementById: (id) => (isRead && id === "today" ? link : null), addEventListener };
      const context = { document, location: { hash, replace: (to) => sentTo.push(to) }, Date: function () { return now; } };
      const scripts = [...html.split("</head>")[0].matchAll(/<script(?![^>]*\ssrc=)[^>]*>(.*?)<\/script>/gs)].map((match) => match[1]);
      assert.ok(scripts.length > 0, home);
      for (const script of scripts) runInNewContext(script, context);
      // Later than this, the page would already be on the screen.
      const sentAtOnce = [...sentTo];
      isRead = true;
      on.DOMContentLoaded();
      now = new Date(tapped);
      on.click();
      assert.deepEqual(sentTo, sentAtOnce, home);
      return { hidden: link.hidden, href: link.href, sentTo };
    };
    const dayOf = (address) => address.slice(home.length, -1);
    const dayAfter = new Date(Date.parse(dayOf(days.at(-1))) + 86_400_000).toISOString().slice(0, 10);
    // Just after midnight and just before it, where the day has another date in UTC.
    for (const [zone, time] of [["Pacific/Kiritimati", "T00:30"], ["Pacific/Pago_Pago", "T23:30"]]) {
      process.env.TZ = zone;
      for (const address of [days[0], days.at(-1)]) {
        assert.deepEqual(visit(dayOf(address) + time, ""), { hidden: false, href: address, sentTo: [] });
        assert.deepEqual(visit(dayOf(address) + time, "#today"), { hidden: false, href: address, sentTo: [address] });
      }
      assert.deepEqual(visit(dayAfter + time, "#today"), { hidden: true, href: undefined, sentTo: [] }, `${home} after its last day`);
      assert.equal(visit(dayOf(days[0]) + time, "", dayOf(days[1]) + time).href, days[1], `${home} left open until the next day`);
    }
  }
});

test("the homepage leads to the page of every app that has one, in the reader's language", () => {
  for (const [locale, address] of Object.entries(PAGES.home)) {
    for (const app of Object.keys(APPS)) {
      const card = read(fileAt(address)).match(new RegExp(`<article[^>]*id="${app}".*?</article>`, "s"))?.[0] ?? "";
      const own = [...card.matchAll(/<a href="(\/[^"]*)"/g)].map((match) => match[1]).filter((link) => link !== POLICY_LINKS[locale][app]);
      assert.deepEqual(own, app in TRY_LINKS[locale] ? [TRY_LINKS[locale][app]] : [], `the ${app} card on ${address}`);
      for (const link of own) assert.ok(APP_PAGES.includes(link.split("#")[0]), `${link} is in the sitemap`);
    }
  }
});

test("every page of an app that search engines list is linked from another page that they list", () => {
  const listed = [...everyPage.map(({ address }) => address), ...POLICIES, TERMS_PAGE, ...APP_PAGES];
  const linkedFrom = (address) => listed.filter((other) => other !== address && new RegExp(`<a [^>]*href="${address}(?:#[^"]*)?"`).test(read(fileAt(other))));
  for (const address of APP_PAGES) assert.ok(linkedFrom(address).length > 0, address);
});

test("whoever comes for today from a page of another day gets there at once", () => {
  const codeOf = (address) => {
    const html = read(fileAt(address));
    return [html, ...[...html.matchAll(/src="(\/_astro\/[^"]+\.js)"/g)].map((match) => read(match[1].slice(1)))].join("\n");
  };
  assert.match(read(fileAt(PUZZLES[0])), /<a href="\/kroswoord\/#today"/);
  assert.match(codeOf(PUZZLES[0]), /location\.replace\([`"']\/kroswoord\/#today/);
  for (const home of TEGJYSHI) {
    const hand = HANDS.find((address) => address.startsWith(`${home}2`));
    assert.match(read(fileAt(hand)), new RegExp(`<a [^>]*href="${home}#today" data-over`));
    assert.match(codeOf(hand), /location\.replace\([^)]*#today/);
  }
});

test("the policy of every app can be opened from every page, in the page's language", () => {
  for (const { locale, address } of everyPage) {
    const footer = read(fileAt(address)).split("<footer")[1];
    for (const [app, name] of Object.entries(APPS)) {
      assert.match(footer, new RegExp(`<a href="${POLICY_LINKS[locale][app]}"[^>]*>\\s*${name}`), `${name} on ${address}`);
    }
    assert.ok(footer.includes(`href="${PAGES.privacy[locale]}"`), `the site's own privacy page on ${address}`);
  }
  for (const [locale, address] of Object.entries(PAGES.privacy)) {
    const list = read(fileAt(address)).split("<footer")[0];
    for (const [app, name] of Object.entries(APPS)) assert.ok(list.includes(`href="${POLICY_LINKS[locale][app]}"`), `${name} in the list on ${address}`);
  }
  for (const [locale, address] of Object.entries(PAGES.home)) {
    for (const [app, name] of Object.entries(APPS)) {
      const card = read(fileAt(address)).match(new RegExp(`<article[^>]*id="${app}".*?</article>`, "s"))?.[0] ?? "";
      assert.ok(card.includes(`href="${POLICY_LINKS[locale][app]}"`), `the ${name} card on ${address}`);
      const store = `href="https://play.google.com/store/apps/details?id=${PACKAGES[app]}"`;
      assert.ok(card.includes(store), `the ${name} card on ${address} opens its own page on Google Play`);
    }
  }
});

test("Te Gjyshi's policy is there in both of the app's languages", () => {
  for (const [language, address] of Object.entries(TEGJYSHI_POLICIES)) {
    const html = read(fileAt(address));
    assert.match(html, new RegExp(`<html lang="${language}">`));
    assert.ok(html.includes(`<link rel="canonical" href="${SITE.url}${address}">`), address);
    for (const [other, otherAddress] of Object.entries(TEGJYSHI_POLICIES)) {
      assert.ok(html.includes(`<link rel="alternate" hreflang="${other}" href="${SITE.url}${otherAddress}">`), `${address} names ${other}`);
      if (other !== language) assert.ok(html.includes(`<a href="${otherAddress}" lang="${other}"`), `${address} leads to ${other}`);
    }
  }
});

test("Theorie Trainer B has its policy, in Dutch like the app", () => {
  const html = read(fileAt(THEORY_POLICY));
  assert.match(html, /<html lang="nl">/);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE.url}${THEORY_POLICY}">`));
});

test("the terms are there in every language, with the business's details, and every page leads to them", () => {
  const html = read(fileAt(TERMS_PAGE));
  const parts = html.split("<article ").slice(1);
  assert.deepEqual(parts.map((part) => part.match(/id="(..)"/)[1]), TERMS_LANGUAGES);
  const count = (part, tag) => part.split(`<${tag}`).length;
  for (const part of parts) {
    for (const detail of ["owner", "street", "postalCode", "city", "vat"]) assert.ok(part.includes(SITE[detail]), detail);
    assert.ok(part.includes('href="mailto:info@krosstack.com"'));
    assert.doesNotMatch(part.split("</article>")[0], /[{}]/);
    for (const name of Object.values(APPS)) assert.ok(part.includes(`>${name}</dt>`), name);
    for (const tag of ["section", "p>", "dd"]) assert.equal(count(part.split("</article>")[0], tag), count(parts[0].split("</article>")[0], tag), tag);
  }
  for (const { locale, address } of everyPage) assert.ok(read(fileAt(address)).split("<footer")[1].includes(`href="${TERMS_PAGE}#${locale}"`), address);
});

test("every page says who is behind the site", () => {
  for (const { address } of everyPage) {
    const footer = read(fileAt(address)).split("<footer")[1];
    for (const detail of ["owner", "street", "postalCode", "city", "email", "vat"]) {
      assert.ok(footer.includes(SITE[detail]), `${detail} on ${address}`);
    }
  }
});

test("search engines get every public page, and not the pages behind a shared link", () => {
  const listed = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  const expected = [...everyPage.map(({ address }) => address), ...POLICIES, TERMS_PAGE, ...APP_PAGES].map((address) => SITE.url + address);
  assert.deepEqual(listed.sort(), expected.sort());
  for (const address of [...FOR_TESTERS, ...PUZZLES, ...THEORY_PAGES, ...HANDS]) assert.match(read(fileAt(address)), /<meta name="robots" content="noindex/, address);
  for (const address of APP_PAGES) assert.doesNotMatch(read(fileAt(address)), /noindex/, address);
});

test("AdMob finds the seller line it looks for", () => {
  assert.match(read("app-ads.txt"), /^google\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0\s*$/m);
});

test("the build keeps the timing of every animation", () => {
  // It turns `animation: 1s both`, without a name, into `none`; the K at the top of the page then just disappears.
  const css = files
    .filter((file) => file.endsWith(".css"))
    .map(read)
    .join("\n");
  assert.match(css, /animation-name:stem-out/);
  const dropped = [...css.matchAll(/([^{}]*)\{[^{}]*animation:none(?!!)[^{}]*\}/g)].map((match) => match[1]);
  assert.deepEqual(dropped, []);
});
