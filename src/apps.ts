// The apps on Google Play, each with a privacy policy of its own. The policies are plain pages in public/. Google Play, AdMob
// and the apps themselves send people there, so the addresses must stay.
import type { Locale } from "./locales";

export const APP_IDS = ["kroscourt", "kroskaart", "kroswoord", "krostheory", "tegjyshi"] as const;
export type AppId = (typeof APP_IDS)[number];

/** KrosTheory is only the name in addresses and in the code. On a phone and in the store the app has this one. */
export const APP_NAMES: Record<AppId, string> = {
  kroscourt: "KrosCourt",
  kroskaart: "KrosKaart",
  kroswoord: "KrosWoord",
  krostheory: "Theorie Trainer B",
  tegjyshi: "Te Gjyshi",
};

/** Each of these has all its languages one below the other, and every page has an "en" and an "nl" part. */
const partOf = (path: string): Record<Locale, string> => ({ en: `${path}#en`, nl: `${path}#nl` });
const POLICY_LINKS: Record<AppId, Record<Locale, string>> = {
  kroscourt: partOf("/kroscourt/privacy/"),
  kroskaart: partOf("/kroskaart/privacy/"),
  kroswoord: partOf("/kroswoord/privacy/"),
  // Only in Dutch, like the app.
  krostheory: { en: "/krostheory/privacy/", nl: "/krostheory/privacy/" },
  // The app is in Albanian and English.
  tegjyshi: { en: "/tegjyshi/en/privacy/", nl: "/tegjyshi/en/privacy/" },
};

/** The policy of an app for a reader of this language: that part of it, or the page that such a reader most likely understands. */
export function policyLink(app: AppId, locale: Locale): string {
  return POLICY_LINKS[app][locale];
}

/** Every page with a policy: those above, and Te Gjyshi's in Albanian, which only the app and the English one lead to. */
export const POLICY_PAGES = [...new Set([...APP_IDS.flatMap((app) => Object.values(POLICY_LINKS[app])).map((link) => link.split("#")[0]), "/tegjyshi/privacy/"])];

/** The terms of use of all the apps, on one page with every language. */
export const TERMS_PAGE = "/terms/";
export const termsLink = (locale: Locale): string => `${TERMS_PAGE}#${locale}`;

export const STORE_PAGES: Record<AppId, string> = {
  kroscourt: "https://play.google.com/store/apps/details?id=com.krosstack.kroscourt",
  kroskaart: "https://play.google.com/store/apps/details?id=be.krosstack.kroskaart",
  kroswoord: "https://play.google.com/store/apps/details?id=be.krosstack.kroswoord",
  krostheory: "https://play.google.com/store/apps/details?id=be.krosstack.theorie",
  tegjyshi: "https://play.google.com/store/apps/details?id=be.krosstack.tegjyshi",
};

/** Where the homepage sends a reader of this language to try an app. KrosCourt has no page yet. #today is in TodayLink.astro. */
export const TRY_LINKS = {
  kroskaart: { en: "/kroskaart/en/", nl: "/kroskaart/" },
  // These two are only in Dutch, like the apps.
  kroswoord: { en: "/kroswoord/#today", nl: "/kroswoord/#today" },
  krostheory: { en: "/krostheory/", nl: "/krostheory/" },
  // The app is in Albanian and English.
  tegjyshi: { en: "/tegjyshi/en/#today", nl: "/tegjyshi/en/#today" },
} as const satisfies Partial<Record<AppId, Record<Locale, string>>>;
export type AppToTry = keyof typeof TRY_LINKS;
export const canTry = (app: AppId): app is AppToTry => app in TRY_LINKS;

/** Pages of an app that belong in the sitemap. The pages for one shared link do not. */
export const APP_PAGES = ["/kroskaart/", "/kroskaart/en/", "/kroskaart/fr/", "/krostheory/", "/kroswoord/", "/tegjyshi/", "/tegjyshi/en/"];
