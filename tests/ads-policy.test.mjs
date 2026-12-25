// What a privacy policy has to say about ads, in every language that it has. A language that loses one of these sentences
// tells its readers something else than the others do.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

/** The languages of each policy that describes limited ads. */
const POLICIES = { kroswoord: ["nl", "en"] };
/** Who runs the ads, what somebody sees after a refusal, what is stored without consent, and what a reader can do about it. */
const SENTENCES = {
  nl: [/Google regelt de (reclame|advertenties) in de app\./, /dan (kun|kan) je nog beperkte (reclame|advertenties) zien\./, /Google kan ook zonder je toestemming gegevens op je toestel bewaren en lezen/, /Je hebt het recht om daar bezwaar tegen te maken\./],
  fr: [/Google gère les publicités dans l’application\./, /tu peux encore voir des publicités limitées\./, /Google peut aussi, sans ton consentement, conserver et lire des données sur ton appareil/, /Tu as le droit de t’y opposer\./],
  en: [/Google runs the ads in the app\./, /you may still see limited ads\./, /Google may also store and read data on your device without your consent/, /You have the right to object to this\./],
};
const UPDATED = { nl: "Laatst bijgewerkt op", fr: "Dernière mise à jour le", en: "Last updated on" };

/** The part of a policy in one language, with its line breaks as spaces. */
function sectionOf(app, language) {
  const html = readFileSync(new URL(`../public/${app}/privacy/index.html`, import.meta.url), "utf8").replace(/\s+/g, " ");
  return new RegExp(`<section id="${language}"[^>]*>.*?</section>`).exec(html)?.[0];
}

/** The date in a section as year, month and day. */
function dateIn(section, language) {
  const [, day, month, year] = new RegExp(`${UPDATED[language]} (\\d{1,2}) (\\p{L}+) (\\d{4})`, "u").exec(section) ?? [];
  const months = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat(language, { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, index)));
  return [Number(year), months.indexOf(month) + 1, Number(day)];
}

for (const [app, languages] of Object.entries(POLICIES)) {
  test(`the policy of ${app} says the same about ads in every language`, () => {
    for (const language of languages) {
      const section = sectionOf(app, language);
      assert.ok(section, `${language} is there`);
      for (const sentence of SENTENCES[language]) assert.match(section, sentence, language);
      for (const article of ["6.1.a", "6.1.f"]) assert.ok(section.includes(article), `${language} names article ${article}`);
      assert.ok(section.includes(`href="https://support.google.com/admob/answer/10105530?hl=${language}"`), `${language} links to Google's explanation of limited ads`);
    }
  });

  test(`the policy of ${app} has one date`, () => {
    const dates = languages.map((language) => dateIn(sectionOf(app, language), language));
    assert.ok(dates.flat().every((part) => part > 0), JSON.stringify(dates));
    assert.deepEqual(dates, dates.map(() => dates[0]));
  });
}
