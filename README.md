# krosstack.com

One-page website for KrosStack, built with [Astro](https://astro.build) as static files.

```sh
npm install
npm run dev       # http://localhost:4321, reloads on save
npm run check     # type check
npm run build     # writes the site to dist/
```

- `src/site.ts`: business details and the draft switch.
- `src/services.ts`: the four services and their texts.
- `src/projects.ts`: the projects section; add an entry and it appears.
- The look is a blueprint (owner's pick, 3/12/2026): `src/components/Drawing.astro` is the drawing, `src/drawing.ts` holds the zoomed views, the callouts that name each service's items and the title block's sheet names. `src/components/Projects.astro` draws one sheet per project.
- The logo (owner's pick, 9/12/2026): `src/components/Header.astro` draws its compact mark beside the name, and `public/favicon.svg` is its icon. Both are copies; the logo's own files are kept outside this repository.
- `src/scripts/journey.ts`: every animation and the stops between them, all tied to the scroll position.
- `src/scripts/steps.ts`: with a mouse or a trackpad, scrolling moves in steps (owner's choice, 2/12/2026). One wheel click, key press or swipe on a touch screen plays one whole section, about 1.6 seconds, and input during it is dropped. The contact form scrolls normally. No scrolling library: an earlier one made scrolling feel ignored. Phones and tablets scroll freely instead (owner's choice, 10/12/2026): steps were too bothersome there.
- `src/pages/contact.php.ts`: generates `dist/contact.php`, the form handler. It needs web hosting with PHP and mail.

## Publishing

Merging into `main` publishes the site; nothing is uploaded by hand.

1. `.github/workflows/deploy.yml` type-checks and builds every pull request and every merge into `main`.
2. For a merge, it commits the built site (`dist/`) to the `deploy` branch. Never commit to that branch yourself.
3. The site is hosted on OVHcloud Web Hosting (Starter plan). Its Git settings follow the `deploy` branch, and a GitHub webhook tells OVH to pull each new commit into the site's `www` folder.
4. The domain stays registered at Squarespace, whose DNS points krosstack.com and www to the OVH hosting. Its mail records (Google) and the SPF record, which also allows OVH to send the form's e-mails, must stay.

## Before it goes online

- Set `IS_DRAFT` in `src/site.ts` to `false`; until then search engines are asked not to list the site.
- Add a short privacy notice: the form collects a name, an e-mail address and a message, and `contact.php` keeps a hash of each sender's IP address for one day to limit abuse (in `contact-limits/`, next to the hosting's `www` folder).
- Check the [public KBO page](https://kbopub.economie.fgov.be/kbopub/toonondernemingps.html?lang=en&ondernemingsnummer=1045749971). Its data of 30/11/2026 showed no trade name, establishment unit or activities yet.
- Check the VAT number in [VIES](https://ec.europa.eu/taxation_customs/vies/). On 1/12/2026 VIES did not know it yet.
- The address, e-mail and VAT number on the page are [required on a Belgian business website](https://news.economie.fgov.be/203683-deze-info-moet-u-zeker-vermelden-op-uw-bedrijfswebsite/) (FPS Economy notice of 22 October 2021; check that it is still current).
- One more project waits in `.backup/waiting-project/` until its own site is online; its README says how to show it again. That folder is never published.
- Confirm the headline and the texts under each service; they are proposals.
