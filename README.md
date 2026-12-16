# krosstack.com

One-page website for KrosStack, built with [Astro](https://astro.build) as static files.

```sh
npm install
npm run dev       # http://localhost:4321, reloads on save
npm run check     # type check
npm run build     # writes the site to dist/
```

- `src/site.ts`: business details, the accounts the page links to and the draft switch.
- `src/texts/en.ts` and `src/texts/nl.ts`: every text of the site, once per language. `en.ts` also holds the shape; a text missing in Dutch fails `npm run check`.
- `src/services.ts`: the four services, in page order.
- `src/projects.ts`: the projects section. A new project needs its name in `PROJECT_IDS`, its entry there and its texts in every language.
- The look is a blueprint (owner's pick, 3/12/2026): `src/components/Drawing.astro` is the drawing, `src/views.ts` holds the zoomed views, `src/drawing.ts` the callouts that name each service's items and the title block's sheet names. `src/components/Projects.astro` draws one sheet per project.
- The logo (owner's pick, 9/12/2026): `src/components/Header.astro` draws its compact mark beside the name, and `public/favicon.svg` is its icon. Both are copies; the logo's own files are kept outside this repository.
- `src/scripts/journey.ts`: every animation. Each one plays by itself, in its own time, when its part of the page arrives.
- The page scrolls freely on every device (owner's choice, 10/12/2026) and no animation holds it up (11/12/2026): the texts scroll like any page, and the drawing keeps its place beside them and moves to the service whose text is being read. Before that the page moved in whole steps, one section per wheel click, key press or swipe (2/12/2026; felt blocked), and then stood still for a window height per service while scrolling played the animations (felt stuck). So nothing in the site cancels scroll input, moves the page by itself or ties an animation to the scroll position, and links within the page are plain browser jumps. No scrolling library either: an earlier one made scrolling feel ignored.
- `src/pages/contact.php.ts`: generates `dist/contact.php`, the form handler. It needs web hosting with PHP and mail.
- What search engines and shared links read is in `src/layouts/Base.astro`: the title and description (from `src/texts`), the pictures other sites show (described in `src/pictures.ts`: `share.png` for a shared link, `logo.png` for search engines, `favicon.png` because search engines list no SVG among the icon formats they read, `apple-touch-icon.png`; all copies in `public/`, drawn by the logo's generator) and the business's details as schema.org data. `src/pages/robots.txt.ts` and `src/pages/sitemap.xml.ts` build `robots.txt` and `sitemap.xml`; a new page needs a line in the sitemap.
- `public/kroscourt/privacy/index.html`: the privacy policy of the KrosCourt app, in English, Dutch, French, Italian and Spanish. Google Play links to it, so its address must stay. It is plain HTML, published as it is. Change it, and its date, when the app changes what it stores, shares or asks permission for.
- `src/pages/kroscourt/[group].astro`: the two pages for people who test KrosCourt, `/kroscourt/friends/` (unlocks are free) and `/kroscourt/test/` (unlocks cost money), in the same five languages. The owner shares them as QR codes, so their addresses must stay. Nothing links to them, they ask search engines not to list them and they are left out of the sitemap. Set `INSTALL_URL` there once Google shows the address of the closed test.

## Languages

- The site is written in English (`/`) and Dutch (`/nl/`), owner's choice of 14/12/2026. `src/locales.ts` lists the languages; `src/pages` has one small file per language, and each part of the page takes its texts by language. Anchors (`#contact`, `#hosting`) are the same in both.
- The page shows in the device's language (owner's choice, same day): a script in the head of the page at `/` (`src/layouts/Base.astro`) passes a visitor on to the first language their device asks for that the site has. Only `/` does this, so a page opened by its own address stays, and a search engine, which reads pages without a device language, finds both. The link in the header switches language and the browser keeps that choice (`localStorage`, name `language`), which then wins over the device.
- Google's guidance advises against automatic language redirects (read 14/12/2026: "Avoid automatically redirecting users from one language version of a site to a different language version"). The limits above are there for that reason: each page names the other with `hreflang`, the switch is always visible, and nothing redirects away from `/nl/`.
- Without JavaScript, `contact.php` answers with a page of its own; the form tells it the page's language in a hidden field.
- A new language: its code in `LOCALES`, a file in `src/texts`, its entries in `TEXTS` and `SHARE_LOCALES`, and a folder with an `index.astro` in `src/pages`.

## Publishing

Merging into `main` publishes the site; nothing is uploaded by hand.

1. `.github/workflows/deploy.yml` type-checks and builds every pull request and every merge into `main`.
2. For a merge, it commits the built site (`dist/`) to the `deploy` branch. Never commit to that branch yourself.
3. The site is hosted on OVHcloud Web Hosting (Starter plan). Its Git settings follow the `deploy` branch, and a GitHub webhook tells OVH to pull each new commit into the site's `www` folder.
4. The domain stays registered at Squarespace, whose DNS points krosstack.com and www to the OVH hosting. Its mail records (Google) and the SPF record, which also allows OVH to send the form's e-mails, must stay.

## Before it goes online

- `IS_DRAFT` in `src/site.ts` is `false` since 14/12/2026, so search engines may list the site; `true` asks them not to.
- The privacy notice stands above the form's button (`form.privacy` in `src/texts`, once per language): the form collects a name, an e-mail address and a message, and `contact.php` keeps a hash of each sender's IP address for one day to limit abuse (in `contact-limits/`, next to the hosting's `www` folder). Change the text when `contact.php` changes what it keeps.
- The [public KBO page](https://kbopub.economie.fgov.be/kbopub/toonondernemingps.html?lang=en&ondernemingsnummer=1045749971) showed on 14/12/2026: active, subject to VAT since 1/12/2026, one establishment unit and the activities. The name KrosStack is not on that page.
- [VIES](https://ec.europa.eu/taxation_customs/vies/) answered on 14/12/2026 that the VAT number is valid.
- The address, e-mail and VAT number on the page are [required on a Belgian business website](https://news.economie.fgov.be/203683-deze-info-moet-u-zeker-vermelden-op-uw-bedrijfswebsite/) (FPS Economy notice of 22 October 2021; check that it is still current).
- One more project waits in `.backup/waiting-project/` until its own site is online; its README says how to show it again. That folder is never published.
- Confirm the headline and the texts under each service; they are proposals. So are all Dutch texts, written on 14/12/2026 and not yet read by the owner; they address the reader as "u".
- `http://` and `www.` still answer with their own copy of the page instead of redirecting to `https://krosstack.com` (seen 14/12/2026). The canonical link names the right address; a redirect on the hosting is not set up.
- After it is listed: add the site to Google Search Console and hand it `sitemap.xml`.
