# krosstack.com

Website for KrosStack: a homepage and a privacy page, in English and Dutch, built with [Astro](https://astro.build) as static files.

```sh
npm install
npm run dev       # http://localhost:4321, reloads on save
npm run check     # type check
npm run build     # writes the site to dist/
npm test          # checks the score counter and the built site; needs PHP for contact.php
```

- `src/site.ts`: business details, the accounts the page links to and the draft switch.
- `src/texts/en.ts` and `src/texts/nl.ts`: every text of the site, once per language. `en.ts` also holds the shape; a text missing in Dutch fails `npm run check`.
- `src/projects.ts`: the projects section and its pictures (`src/assets/projects/`, one per moment, language and device; those of the apps come from the screenshot tests in their own repositories). A new project needs its name in `PROJECT_IDS`, its entry there and its texts in every language.
- `src/apps.ts`: the apps on Google Play, each with a privacy policy. The footer, the privacy page, the cards of the apps and the sitemap take their links from it.
- The look (owner's pick, 23/12/2026) comes from the logo: yellow, and one thing shown on a phone, a browser window and a monitor. `src/components/Hero.astro` is the logo's drawing with a padel match on its three screens, `src/components/Solution.astro` the contact form on the same screens. The page stays short on purpose: one line per project, no paragraphs.
- The logo (owner's pick, 9/12/2026): `src/components/Header.astro` draws its compact mark beside the name, and `public/favicon.svg` is its icon. Both are copies; the logo's own files are kept outside this repository.
- `src/scripts/home.ts` starts every script of the homepage:
  - `hero.ts` runs the match at the top; `match.ts`, `padel.ts` (the score) and `screens.ts` (what each device shows) belong to it. This repository is public and KrosCourt's is not, so the score is counted by code written for this page, not by the app's own.
  - `showcase.ts` shows a project's pictures; `carousel.ts` is the row that a dot, a tap, a finger or a mouse moves.
  - `file-map.ts` is KrosScope's card. Its data, `src/krosscope-sample.ts`, is what KrosScope answered about a sample project.
  - `solution.ts` picks the form's screens from the visitor's answers, `shape.ts` lets those screens glide to their new places, `contact-form.ts` sends the message.
  - `motion.ts` is the one clock that everything gliding uses, so a new action takes over a movement from where it is.
- The page scrolls freely on every device (owner's choice, 10/12/2026, and again on 22/12/2026): every click of the wheel moves the page. Nothing in the site cancels scroll input, moves the page by itself or ties an animation to the scroll position, and links within the page are plain browser jumps. No scrolling library either. Swiping a project's pictures uses pointer events and `touch-action`, so a finger that goes up or down over them still scrolls.
- The build shortens the styles, and turns an `animation` without a name (`animation: 1s both`) into `none`. Write `animation-duration` and the others out there; a test checks it.
- `public/.htaccess`: the rules for the OVH web server: one address per page, no folder that lists its files, the bare address of an app without a page (`/kroskaart/`) opens its card on the homepage, and a day without a KrosWoord puzzle or a hand of Te Gjyshi opens the page of that app. One mistake in it breaks every page, so `tests/server.test.mjs` asks a real Apache for the site's addresses. The publishing workflow has Apache; a computer without it skips that test.
- `src/pages/contact.php.ts`: generates `dist/contact.php`, the form handler. It needs web hosting with PHP and mail.
- The form's e-mails are signed (DKIM) as krosstack.com, because OVH sends them with a return address of its own and without a signature, which fails DMARC. `contact.php` makes the key on first use in `contact-key/`, next to the hosting's `www` folder; the secret half stays there. `https://krosstack.com/contact.php?dns-record` shows the name and value of the TXT record with the public half. When that folder is lost (a move to other hosting, for example) a new key is made, and the record must get the new value; until then the e-mails still go out but fail the check.
- What search engines and shared links read is in `src/layouts/Base.astro`: the title and description (from `src/texts`), the pictures other sites show (described in `src/pictures.ts`: `share.png` for a shared link, `logo.png` for search engines, `favicon.png` because search engines list no SVG among the icon formats they read, `apple-touch-icon.png`; all copies in `public/`, drawn by the logo's generator) and the business's details as schema.org data. `src/pages/robots.txt.ts` and `src/pages/sitemap.xml.ts` build `robots.txt` and `sitemap.xml`; a new page goes into `PAGE_IDS` in `src/locales.ts`, a new app into `APP_IDS` in `src/apps.ts` and a page of an app into `APP_PAGES` there.
- `src/texts/PrivacyEn.astro` and `PrivacyNl.astro`: the website's own privacy text, at `/privacy/` and `/nl/privacy/`. Change both, and their dates, when `contact.php`, the hosting, the e-mail provider or what the browser remembers changes.
- `public/kroscourt/privacy/index.html`: the privacy policy of the KrosCourt app, in English, Dutch, French, Italian and Spanish. Google Play links to it, so its address must stay. It is plain HTML, published as it is. Change it, and its date, when the app changes what it stores, shares or asks permission for.
- `public/kroskaart/privacy/` and `public/kroswoord/privacy/`: the same for KrosKaart and KrosWoord. Those two show ads: `public/app-ads.txt` tells AdMob who may sell them, and must stay too.
- `public/tegjyshi/privacy/` (Albanian) and `public/tegjyshi/en/privacy/` (English): the same for Te Gjyshi, which opens the one in its own language from its settings. The website links to the English one, also from its Dutch pages, because the app has no Dutch.
- `public/krostheory/privacy/`: the same for Theorie Trainer B, which is only called KrosTheory in addresses and in its code. It is in Dutch, like the app. Change the text here: this page is its source, not a copy in the app's repository. The app opens it from its list of topics, and Google Play links to it, so its address must stay.
- `src/pages/kroswoord/[date]/index.astro`: the page behind a link shared from KrosWoord. `/kroswoord/2026-12-24/` plays the puzzle of that day, and `/kroswoord/` passes on to today's. The app sends these addresses, so they must stay. `src/scripts/kroswoord.ts` plays it, `src/kroswoord/` holds the rules, the drawing of the house, the colours and the picture for chats, all with the measures of the app.
  - `src/kroswoord/days.json` is made by the app's own code, because only that knows in which order the letters lie. A word is there only as the start of the SHA-256 of `<date>:<word>`, since this repository is public and nobody should read an answer by accident. Only its first letter is written out, for the help of the page. When the app's list of words changes, for days that are still to come, export it again with `tools/ExportKrosWoord.kt`. The last day is 12 October 2028. The app then starts its list again with the letters in another order, so the days after it need an export of their own before that date.
  - `src/kroswoord/capitals.json` holds the outlines of the capitals of Gemunu Libre (SIL Open Font License), so the letters on the house and in the picture need no font.
  - The page stores nothing, counts nobody and asks no other server for anything; a test checks it. The privacy page of the website promises the same, so change both.
  - Whole puzzle or only the first word was tested on 24/12/2026: readers called one word a free sample. On the same day readers said that a link to the store, shown when they are stuck, would feel like a trick, so the page itself gives the first letter, on every phone. The reply starts with the time and not with the question, because it goes to the one who asked it.
- `src/pages/krostheory/[id]/`: the pages behind a question shared from KrosTheory. `/krostheory/voorrang-001/` asks it, and `/krostheory/voorrang-001/b/` says whether B was right, shows how it ends and gives the rule. The answers have pages of their own, so the page of the question and the picture in a chat know nothing about them. Asking and answering work without JavaScript; sending an answer and the order below need it. The app mixes the answers and puts its order behind the #: `/krostheory/voorrang-001/#201` has the third answer as A, the first as B and the second as C. An order that isn't exactly that leaves the page as it is. The pages of the answers keep their own letter in the address and show the letter that the friend saw. `/krostheory/` is for a question without a page (the paid ones, and those without a picture) and for the app itself.
  - `node tools/import-krostheory.mjs <folder>` takes the questions and pictures that the app exports. The id of a question never changes, because people keep the links.
  - The app is not from the government and every page says so.
  - The app is on Google Play as early access, and only in Belgium: the pages say so beside the link. `/krostheory/` says that it is about the exam in Flanders, because the Netherlands have one with the same name and other rules, and Brussels and Wallonia have other speed limits. A question alone does not link to it: that link comes with the answer.
  - `src/krostheory/road-letters.ttf` is the app's own lettering, with capitals and digits only.
- `src/pages/tegjyshi/[date]/index.astro`, and the same under `en/`: the page behind a link shared from Te Gjyshi. `/tegjyshi/2026-12-23/` shows the hand of that day and until when it can be played, which is seven days (`DAYS_BACK`, as in the app); `/tegjyshi/` passes on to today's. The app sends these addresses, so they must stay. `src/tegjyshi/` holds the words, the cards, the woven borders and the picture for chats, all with the measures of the app, and `src/scripts/tegjyshi.ts` knows the visitor's day and device.
  - `src/tegjyshi/hands.json` is made by the app's own engine, because only that knows how a day is dealt. Export it again with `tools/ExportTeGjyshi.kt` before its last day, and when the engine changes what a day deals.
  - `public/.well-known/assetlinks.json` tells Android that the app may open these links itself. It names the three keys that Google Play signs the app with: Android 8 to 16 check the first, Android 17 the other two. Google Play shows them under App signing with "Copy all certificate fingerprints"; the ready-made file at the bottom of that page has only one. The app takes every address that begins with `/tegjyshi/2` or `/tegjyshi/en/2`, so no other page there may begin with a 2.
  - The jacks, queens and kings in `src/tegjyshi/courts/` are by Adrian Kennard, in the public domain (CC0).
  - The page stores nothing, counts nobody and asks no other server for anything; a test checks it.
- `src/pages/kroscourt/[group].astro`: the two pages for people who test KrosCourt, `/kroscourt/friends/` (unlocks are free) and `/kroscourt/test/` (unlocks cost money), in the same five languages. The owner shares them as QR codes, so their addresses must stay. Nothing links to them, they ask search engines not to list them and they are left out of the sitemap. Set `INSTALL_URL` there once Google shows the address of the closed test.

## Languages

- The site is written in English (`/`) and Dutch (`/nl/`), owner's choice of 14/12/2026. `src/locales.ts` lists the languages; `src/pages` has one small file per language, and each part of the page takes its texts by language. Anchors (`#contact`, `#projects`) are the same in both.
- The page shows in the device's language (owner's choice, same day): a script in the head of the page at `/` (`src/layouts/Base.astro`) passes a visitor on to the first language their device asks for that the site has. Only `/` does this, so a page opened by its own address stays, and a search engine, which reads pages without a device language, finds both. The link in the header switches language and the browser keeps that choice (`localStorage`, name `language`), which then wins over the device.
- Google's guidance advises against automatic language redirects (read 14/12/2026: "Avoid automatically redirecting users from one language version of a site to a different language version"). The limits above are there for that reason: each page names the other with `hreflang`, the switch is always visible, and nothing redirects away from `/nl/`.
- Without JavaScript, `contact.php` answers with a page of its own; the form tells it the page's language in a hidden field.
- A new language: its code in `LOCALES`, a file and a privacy text in `src/texts`, pictures of the projects, its entries in `TEXTS` and `SHARE_LOCALES`, a folder with an `index.astro` for each page in `src/pages`, and that language in every app's policy (or another choice in `policyLink`).

## Publishing

Merging into `main` publishes the site; nothing is uploaded by hand.

1. `.github/workflows/deploy.yml` type-checks, builds and tests every pull request and every merge into `main`.
2. For a merge, it commits the built site (`dist/`) to the `deploy` branch. Never commit to that branch yourself.
3. The site is hosted on OVHcloud Web Hosting (Starter plan). Its Git settings follow the `deploy` branch, and a GitHub webhook tells OVH to pull each new commit into the site's `www` folder.
4. The domain stays registered at Squarespace, whose DNS points krosstack.com and www to the OVH hosting. Its mail records (Google), the SPF record, which also allows OVH to send the form's e-mails, and `website._domainkey`, the key of the form's signature, must stay.

## Before it goes online

- `IS_DRAFT` in `src/site.ts` is `false` since 14/12/2026, so search engines may list the site; `true` asks them not to.
- The form collects a name, an e-mail address, a message, the picked blocks and the software somebody has now, and `contact.php` keeps a hash of each sender's IP address for one day to limit abuse (in `contact-limits/`, next to the hosting's `www` folder). The line under the form (`form.privacy` in `src/texts`) says what it is for and links to the privacy page, which says the rest.
- The [public KBO page](https://kbopub.economie.fgov.be/kbopub/toonondernemingps.html?lang=en&ondernemingsnummer=1045749971) showed on 14/12/2026: active, subject to VAT since 1/12/2026, one establishment unit and the activities. The name KrosStack is not on that page.
- [VIES](https://ec.europa.eu/taxation_customs/vies/) answered on 14/12/2026 that the VAT number is valid.
- The address, e-mail and VAT number in the footer are [required on a Belgian business website](https://news.economie.fgov.be/203683-deze-info-moet-u-zeker-vermelden-op-uw-bedrijfswebsite/) (FPS Economy notice of 22 October 2021; check that it is still current).
- All Dutch texts are proposals, rewritten on 23/12/2026 and not yet read by the owner; they address the reader as "u".
- After it is listed: add the site to Google Search Console and hand it `sitemap.xml`.
