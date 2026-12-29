// What a privacy policy has to say about ads, in every language that it has. A language that loses one of these sentences
// tells its readers something else than the others do.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

/**
 * What somebody has to find in the policy of each app, in each of its languages and in the order of the policy. The legal basis of
 * limited ads and the right to object to it are one piece, as both words also stand elsewhere.
 */
const POLICIES = {
  kroswoord: {
    nl: {
      "who runs the ads": /Google regelt de reclame in de app\./,
      "what the advertising ID is for": /reclame-id van Android, een code die je toestel herkent<\/td><td>Reclame tonen, meten en op jou afstemmen, fraude tegengaan</,
      // Google Play does not allow this one to serve ads.
      "what the app set ID is for": /app set-id, een code die de apps van KrosStack op je toestel herkent<\/td><td>Statistiek, fraude tegengaan</,
      "codes of an account": /andere codes, die horen bij een account waarmee je op je toestel bent aangemeld</,
      "personal ads only with consent": /gebruiken gegevens zoals de reclame-id ook om reclame op jou af te stemmen\. Waar de app je toestemming vraagt, gebeurt dat alleen als je die geeft\./,
      "where the data goes": /buiten de Europese Economische Ruimte worden verwerkt\./,
      "ads after a refusal": /dan kun je nog beperkte reclame zien\..*Die is niet op jou afgestemd\./,
      "the ad on the device": /De reclame zelf kan dan tijdelijk op je toestel bewaard worden\./,
      "storage without consent": /Google kan ook zonder je toestemming gegevens op je toestel bewaren en lezen om fraude/,
      "the basis of ads with consent": /is je toestemming, waar de app die vraagt \(artikel 6\.1\.a AVG\)\./,
      "the basis of limited ads": /Beperkte reclame steunt op ons gerechtvaardigd belang [^.]*\(artikel 6\.1\.f AVG\)\. [^.]*\. Je hebt het recht om daar bezwaar tegen te maken\./,
    },
    en: {
      "who runs the ads": /Google runs the ads in the app\./,
      "what the advertising ID is for": /Android advertising ID, a code that recognises your device<\/td><td>Showing, measuring and personalising ads, fraud prevention</,
      "what the app set ID is for": /app set ID, a code that recognises the apps of KrosStack on your device<\/td><td>Analytics, fraud prevention</,
      "codes of an account": /other codes, which belong to an account that is signed in on your device</,
      "personal ads only with consent": /use data such as the advertising ID to personalise ads\. Where the app asks for your consent, that only happens if you give it\./,
      "where the data goes": /may be processed outside the European Economic Area\./,
      "ads after a refusal": /you may still see limited ads\..*They are not personalised\./,
      "the ad on the device": /The ad itself may then be kept on your device for a while\./,
      "storage without consent": /Google may also store and read data on your device without your consent to detect fraud/,
      "the basis of ads with consent": /is your consent, where the app asks for it \(article 6\.1\.a GDPR\)\./,
      "the basis of limited ads": /Limited ads rely on our legitimate interest [^.]*\(article 6\.1\.f GDPR\)\. [^.]*\. You have the right to object to this\./,
    },
  },
  kroskaart: {
    nl: {
      "who runs the ads": /Google regelt de advertenties in de app\./,
      "what the advertising ID is for": /gebruiken gegevens zoals de reclame-ID om advertenties te tonen en te meten, om fraude tegen te gaan en om advertenties af te stemmen op jou\./,
      "what the app set ID is for": /app set-ID, een code die de apps van KrosStack op je toestel herkent\. Die dient voor statistiek en om fraude tegen te gaan\./,
      "codes of an account": /andere codes die horen bij een account waarmee je op je toestel bent aangemeld,/,
      "personal ads only with consent": /af te stemmen op jou\. Waar de app je toestemming vraagt, gebeurt dat laatste alleen als je die geeft\./,
      "where the data goes": /buiten de Europese Economische Ruimte worden verwerkt\./,
      "ads after a refusal": /dan kan je nog beperkte advertenties zien\..*Die zijn niet op jou afgestemd\./,
      "the ad on the device": /De advertentie zelf kan dan tijdelijk op je toestel bewaard worden\./,
      "storage without consent": /Google kan ook zonder je toestemming gegevens op je toestel bewaren en lezen om fraude/,
      "the basis of ads with consent": /is je toestemming, waar de app die vraagt \(artikel 6\.1\.a AVG\)\./,
      "the basis of limited ads": /Beperkte advertenties steunen op ons gerechtvaardigd belang [^.]*\(artikel 6\.1\.f AVG\)\. [^.]*\. Je hebt het recht om daar bezwaar tegen te maken\./,
    },
    fr: {
      "who runs the ads": /Google gère les publicités dans l’application\./,
      "what the advertising ID is for": /utilisent des données comme l’identifiant publicitaire pour afficher et mesurer les publicités, pour lutter contre la fraude et pour personnaliser les publicités\./,
      "what the app set ID is for": /\(app set ID\), un code qui permet de reconnaître les applications de KrosStack sur ton appareil\. Il sert aux statistiques et à la lutte contre la fraude\./,
      "codes of an account": /d’autres codes liés à un compte connecté sur ton appareil,/,
      "personal ads only with consent": /Là où l’application te demande ton consentement, cette personnalisation n’a lieu que si tu le donnes\./,
      "where the data goes": /traitées en dehors de l’Espace économique européen\./,
      "ads after a refusal": /tu peux encore voir des publicités limitées\..*Elles ne sont pas personnalisées\./,
      "the ad on the device": /La publicité elle-même peut alors être conservée temporairement sur ton appareil\./,
      "storage without consent": /Google peut aussi, sans ton consentement, conserver et lire des données sur ton appareil pour détecter la fraude/,
      "the basis of ads with consent": /est ton consentement, là où l’application te le demande \(article 6\.1\.a du RGPD\)\./,
      "the basis of limited ads": /Les publicités limitées reposent sur notre intérêt légitime [^.]*\(article 6\.1\.f du RGPD\)\. [^.]*\. Tu as le droit de t’y opposer\./,
    },
    en: {
      "who runs the ads": /Google runs the ads in the app\./,
      "what the advertising ID is for": /use data such as the advertising ID to show and measure ads, to fight fraud and to personalise ads\./,
      "what the app set ID is for": /app set ID, a code that recognises the apps of KrosStack on your device\. It serves analytics and fraud prevention\./,
      "codes of an account": /other codes that belong to an account that is signed in on your device,/,
      "personal ads only with consent": /Where the app asks for your consent, that personalising only happens if you give it\./,
      "where the data goes": /may be processed outside the European Economic Area\./,
      "ads after a refusal": /you may still see limited ads\..*They are not personalised\./,
      "the ad on the device": /The ad itself may then be kept on your device for a while\./,
      "storage without consent": /Google may also store and read data on your device without your consent to detect fraud/,
      "the basis of ads with consent": /is your consent, where the app asks for it \(article 6\.1\.a GDPR\)\./,
      "the basis of limited ads": /Limited ads rely on our legitimate interest [^.]*\(article 6\.1\.f GDPR\)\. [^.]*\. You have the right to object to this\./,
    },
  },
  tegjyshi: {
    sq: {
      "an ad only after a tap": /Reklamë sheh vetëm pasi e prek butonin për një video të tillë, dhe askund tjetër në lojë\./,
      "who runs the ads": /Reklamat i drejton Google\./,
      "what the advertising ID is for": /Google dhe partnerët e tij i përdorin të dhëna si identifikuesi i reklamave edhe për t’i përshtatur reklamat për ty\./,
      "what the app set ID is": /“app set ID”, një kod që i njeh aplikacionet e KrosStack në pajisjen tënde;/,
      "codes of an account": /kode të tjera, që i përkasin një llogarie të hapur në pajisjen tënde;/,
      "personal ads only with consent": /Aty ku loja të kërkon leje, kjo ndodh vetëm nëse e jep\./,
      "where the data goes": /mund të përpunohen jashtë Zonës Ekonomike Evropiane\./,
      "ads after a refusal": /Edhe nëse nuk pranon asgjë, mund të vijë një video me reklamë të kufizuar\..*Ajo nuk është përshtatur për ty\./,
      "the ad on the device": /Vetë reklama mund të mbetet pastaj për njëfarë kohe në pajisje\./,
      "storage without consent": /Ne e lejojmë Google edhe të ruajë e të lexojë të dhëna në pajisjen tënde pa lejen tënde, vetëm për të gjetur mashtrime/,
      "how to get no ad": /Nëse nuk do asnjë reklamë, mos e prek butonin për një video\./,
      "for whom the game is": /Që nga versioni 2\.0\.0 loja është për njerëz nga 16 vjeç e lart\./,
      "the basis of ads with consent": /është leja jote, aty ku loja e kërkon \(neni 6\.1\.a i GDPR-së\)\./,
      "the basis of limited ads": /Reklamat e kufizuara mbështeten te interesi ynë [^.]*\(neni 6\.1\.f\)\. [^.]*\(neni 6\.1\.f\)\. Ke të drejtë ta kundërshtosh këtë\./,
    },
    en: {
      "an ad only after a tap": /You see an advert only after you tap for such a video, and nowhere else in the game\./,
      "who runs the ads": /Google runs the adverts\./,
      "what the advertising ID is for": /Google and its partners also use data such as the advertising ID to fit adverts to you\./,
      "what the app set ID is": /app set ID, a code that recognises the apps of KrosStack on your device;/,
      "codes of an account": /other codes, which belong to an account that is signed in on your device;/,
      "personal ads only with consent": /Where the game asks for your permission, that only happens if you give it\./,
      "where the data goes": /can be processed outside the European Economic Area\./,
      "ads after a refusal": /If you refuse everything, you can still get a video with a limited advert\..*It is not fitted to you\./,
      "the ad on the device": /The advert itself can then stay on your device for a while\./,
      "storage without consent": /We also let Google store and read data on your device without your permission, only to find fraud/,
      "how to get no ad": /If you want no advert at all, do not tap for a video\./,
      "for whom the game is": /From version 2\.0\.0 on the game is meant for people of 16 and older\./,
      "the basis of ads with consent": /is your permission, where the game asks for it \(article 6\.1\.a of the GDPR\)\./,
      "the basis of limited ads": /Limited adverts rest on our interest [^.]*\(article 6\.1\.f\)\. [^.]*\(article 6\.1\.f\)\. You have the right to object to this\./,
    },
  },
};
/** The policies with a page for each language. The others are one page with a section for each. */
const PAGES = { tegjyshi: { sq: "tegjyshi/privacy", en: "tegjyshi/en/privacy" } };
const UPDATED = { nl: "Laatst bijgewerkt op", fr: "Dernière mise à jour le", sq: "Ndryshuar së fundi më", en: "Last updated on" };
/** Google explains limited ads in the language of the policy, but not in Albanian. */
const EXPLAINED = { sq: "en" };

/** The part of a policy in one language, with its line breaks as spaces. */
function sectionOf(app, language) {
  const page = PAGES[app]?.[language];
  const html = readFileSync(new URL(`../public/${page ?? `${app}/privacy`}/index.html`, import.meta.url), "utf8").replace(/\s+/g, " ");
  return new RegExp(page ? `<html lang="${language}".*</html>` : `<section id="${language}"[^>]*>.*?</section>`).exec(html)?.[0];
}

/** The date in a section as year, month and day. */
function dateIn(section, language) {
  const [, day, month, year] = new RegExp(`${UPDATED[language]} (\\d{1,2}) (\\p{L}+) (\\d{4})`, "u").exec(section) ?? [];
  const months = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat(language, { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, index)));
  return [Number(year), months.indexOf(month) + 1, Number(day)];
}

for (const [app, pages] of Object.entries(PAGES)) {
  test(`the policy of ${app} names the same versions under each heading in every language`, () => {
    const [first, ...others] = Object.keys(pages).map((language) => sectionOf(app, language).split("<h2>").map((part) => (part.match(/\b\d\.\d\.\d\b/g) ?? []).sort()));
    assert.ok(first.flat().length > 0);
    for (const versions of others) assert.deepEqual(versions, first);
  });
}

for (const [app, sentences] of Object.entries(POLICIES)) {
  const languages = Object.keys(sentences);

  test(`the policy of ${app} says the same about ads in every language`, () => {
    const subjects = languages.map((language) => Object.keys(sentences[language]));
    assert.deepEqual(subjects, subjects.map(() => subjects[0]));
    for (const language of languages) {
      const section = sectionOf(app, language);
      assert.ok(section, `${language} is there`);
      for (const [subject, sentence] of Object.entries(sentences[language])) assert.match(section, sentence, `${language}: ${subject}`);
      assert.ok(section.includes(`href="https://support.google.com/admob/answer/10105530?hl=${EXPLAINED[language] ?? language}"`), `${language} links to Google's explanation of limited ads`);
    }
  });

  test(`the policy of ${app} has one date`, () => {
    const dates = languages.map((language) => dateIn(sectionOf(app, language), language));
    assert.ok(dates.flat().every((part) => part > 0), JSON.stringify(dates));
    assert.deepEqual(dates, dates.map(() => dates[0]));
  });
}
