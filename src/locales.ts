// The languages the site is written in. The first one is the page at "/", which is also what a visitor gets whose
// device asks for none of them; every other language has its own folder.
import { EN, type Texts } from "./texts/en";
import { NL } from "./texts/nl";

export const LOCALES = ["en", "nl"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = LOCALES[0];

export const TEXTS: Record<Locale, Texts> = { en: EN, nl: NL };

/** The language and country other sites are told a shared link is written in. */
export const SHARE_LOCALES: Record<Locale, string> = { en: "en_GB", nl: "nl_BE" };

/** The pages that exist in every language, with their address inside a language's folder. */
const PAGES = { home: "", privacy: "privacy/" } as const;
export type Page = keyof typeof PAGES;
export const PAGE_IDS = Object.keys(PAGES) as Page[];

/** Where a page is in a language, from the root of the site. */
export function pathOf(page: Page, locale: Locale): string {
  return `${locale === DEFAULT_LOCALE ? "/" : `/${locale}/`}${PAGES[page]}`;
}

/** Under this name the browser keeps the language a visitor picked with the header's switch. */
export const CHOICE_KEY = "language";
