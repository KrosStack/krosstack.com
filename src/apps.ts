// The apps with a privacy policy of their own. The policies are plain pages in public/. Google Play, AdMob and the apps
// themselves send people there, so the addresses must stay. Each page has its languages one below the other, and every
// page has an "en" and an "nl" part.
import type { Locale } from "./locales";

export const APP_IDS = ["kroscourt", "kroskaart", "kroswoord"] as const;
export type AppId = (typeof APP_IDS)[number];

/** KrosTheory is only the name in addresses and in the code. On a phone and in the store the app has this one. */
export const APP_NAMES: Record<AppId | "krostheory", string> = { kroscourt: "KrosCourt", kroskaart: "KrosKaart", kroswoord: "KrosWoord", krostheory: "Theorie Trainer B" };

export function policyPath(app: AppId): string {
  return `/${app}/privacy/`;
}

/** The part of the policy that is written in this language. */
export function policyLink(app: AppId, locale: Locale): string {
  return `${policyPath(app)}#${locale}`;
}

export const STORE_PAGES: Record<AppId | "krostheory", string> = {
  kroscourt: "https://play.google.com/store/apps/details?id=com.krosstack.kroscourt",
  kroskaart: "https://play.google.com/store/apps/details?id=be.krosstack.kroskaart",
  kroswoord: "https://play.google.com/store/apps/details?id=be.krosstack.kroswoord",
  krostheory: "https://play.google.com/store/apps/details?id=be.krosstack.theorie",
};

/** Pages of an app that belong in the sitemap. The pages for one shared link do not. /krostheory/ waits for its app, and gets its link to Google Play with it. */
export const APP_PAGES = ["/kroswoord/", "/kroskaart/", "/kroskaart/en/", "/kroskaart/fr/"];
