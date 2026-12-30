// The texts of the site in English, and the shape each other language has to fill in (see nl.ts). The privacy page is
// too long for a list like this: it is in PrivacyEn.astro and PrivacyNl.astro, beside this file.
// The logo's generator, outside this repository, reads the headline from this file.
import type { AppId, AppToTry } from "../apps";
import type { Device, Moment, ProjectId, ShowcaseId } from "../projects";
import type { ClientTexts } from "./client";

export interface Texts {
  /** The browser tab, the blue line of a search result and the title of a shared link. */
  title: string;
  /** Up to the comma it stays on one line. */
  headline: string;
  intro: string;
  /** The page's description for search engines and shared links. */
  description: string;
  /** How the switch in the header names this language: a short code to read, the full name for screen readers. */
  language: { code: string; name: string };
  nav: { label: string; services: string; projects: string; contact: string };
  /** In page order. */
  services: readonly string[];
  projects: {
    entries: Record<ProjectId, { line: string; link: string }>;
    /** The link to the page of an app on this site. */
    tries: Record<AppToTry, string>;
    /** Read out with the name of the app in front of it. */
    policy: string;
    /** What the dots under the pictures choose, for screen readers. */
    moments: Record<Moment, string>;
    momentsLabel: Record<ShowcaseId, string>;
    /** Follows a project's name in the description of its pictures. */
    devices: Record<Device, string>;
    map: { label: string; hint: string };
  };
  solution: {
    heading: string;
    place: { question: string; desk: string; move: string; both: string };
    offline: { question: string; yes: string; no: string };
    have: { question: string; nothing: string; sheets: string; software: string };
    /** What the form shows before anything is picked. */
    first: { name: string; line: string };
    old: string;
  };
  form: {
    name: string;
    email: string;
    send: string;
    /** What contact.php does with a message; change the two together. */
    privacy: string;
    /** The label of the field people never see; a bot that fills it in is ignored. */
    trap: string;
    /** Only the page contact.php answers with when there is no JavaScript says these two. */
    invalid: string;
    back: string;
  };
  footer: {
    /** {owner} is the owner's name. */
    business: string;
    country: string;
    email: string;
    enterpriseNumber: string;
    vatNumber: string;
    privacy: string;
    thisWebsite: string;
    terms: string;
    elsewhere: string;
  };
  privacy: { title: string; description: string; ourApps: string; apps: Record<AppId, string> };
  sharePictureAlt: string;
  /** What the scripts say. It is sent along with the page, so the other language is not. */
  client: ClientTexts;
}

export const EN: Texts = {
  title: "KrosStack: software development and IT consultancy in Diest",
  headline: "Your software, on every screen.",
  intro: "KrosStack builds apps, websites and business software in Diest, Belgium.",
  description: "Software development, publishing, hosting and IT consultancy in Diest, Belgium.",
  language: { code: "EN", name: "English" },
  nav: { label: "Main", services: "Services", projects: "Projects", contact: "Contact" },
  services: ["Software development", "Software publishing and licensing", "Hosting and cloud services", "IT consultancy"],
  projects: {
    entries: {
      dsdent: { line: "A website for a dent repair business, in three languages.", link: "Open the website" },
      kroscourt: { line: "Padel and tennis scores, on phone and watch.", link: "Open on Google Play" },
      kroskaart: { line: "Flemish card games against the computer, also offline.", link: "Open on Google Play" },
      kroswoord: { line: "A daily word puzzle in Dutch.", link: "Open on Google Play" },
      krostheory: { line: "Practice for the driving theory exam in Flanders, in Dutch.", link: "Open on Google Play" },
      tegjyshi: { line: "Five card games Albanians grow up with: online, with friends or against the computer.", link: "Open on Google Play" },
      krosscope: { line: "Shows developers what a change will touch.", link: "Open on GitHub" },
    },
    tries: {
      kroskaart: "About the two games",
      kroswoord: "Play in your browser",
      krostheory: "Try a question",
      tegjyshi: "See today’s hand",
    },
    policy: "Privacy policy",
    moments: {
      top: "First screen",
      services: "Services",
      "before-after": "Before and after",
      work: "Work",
      setup: "Set up",
      match: "Match",
      "match-point": "Match point",
      result: "Result",
      menu: "Menu",
      bid: "Bidding",
      play: "A trick",
      puzzle: "Puzzle",
      solved: "Solved",
      calendar: "Calendar",
      question: "Question",
      answer: "Answer",
      topics: "Topics",
      table: "A game of murlan",
      hint: "A hint",
      looks: "Tables and cards to choose",
      dare: "A dare for a friend",
    },
    momentsLabel: {
      dsdent: "Part of the website",
      kroscourt: "Moment of the match",
      kroskaart: "Moment of the game",
      kroswoord: "Moment of the puzzle",
      krostheory: "Part of the app",
      tegjyshi: "Moment of the game",
    },
    devices: { desktop: "on a desktop", phone: "on a phone", watch: "on a watch" },
    map: { label: "Files of a sample project", hint: "Click a square with a dot." },
  },
  solution: {
    heading: "Build your solution",
    place: { question: "Where will people use it?", desk: "At a desk", move: "On the move", both: "Both" },
    offline: { question: "Must it work without internet?", yes: "Yes", no: "No" },
    have: { question: "What do you have now?", nothing: "Nothing", sheets: "Spreadsheets", software: "Old software" },
    first: { name: "Your solution", line: "Pick your blocks, or just write." },
    old: "Which software?",
  },
  form: {
    name: "Name",
    email: "E-mail",
    send: "Send",
    privacy: "Used only to answer you.",
    trap: "Website",
    invalid: "Fill in your name, e-mail and message.",
    back: "Back to the website",
  },
  footer: {
    business: "Business name of {owner}, sole trader (eenmanszaak)",
    country: "Belgium",
    email: "E-mail",
    enterpriseNumber: "Enterprise number",
    vatNumber: "VAT number",
    privacy: "Privacy",
    thisWebsite: "This website",
    terms: "Terms of our apps",
    elsewhere: "Elsewhere",
  },
  privacy: {
    title: "Privacy and cookies",
    description: "What KrosStack does with your data on this website, and the privacy policy of each app.",
    ourApps: "Our apps",
    apps: {
      kroscourt: "Padel and tennis scores. No ads.",
      kroskaart: "Card games. Ads from Google; one purchase removes them.",
      kroswoord: "A daily word puzzle in Dutch. Ads from Google; one purchase removes them.",
      krostheory: "Practice for the driving theory exam in Flanders. No ads. The policy is in Dutch, like the app.",
      tegjyshi: "Card games Albanians grow up with. Ads from Google only when you tap for a video.",
    },
  },
  sharePictureAlt: "The KrosStack logo: a K drawn across a phone, a browser window and a monitor.",
  client: {
    match: {
      point: "Point for {side}",
      undoLast: "Undo last point",
      end: "End match",
      done: "Done",
      undo: "Undo",
      side: { us: "Us", them: "Them" },
      result: { us: "We won", them: "They won" },
      won: "Won",
      lost: "Lost",
      winners: "{side} win",
      sport: "Padel",
      stats: { pointsWon: "Points", breaks: "Breaks", bestRun: "Best run" },
      changeEnds: "Change ends",
      matchPoint: "Match point",
      setPoint: "Set point",
      goldenPoint: "Golden point",
      tiebreak: "Tiebreak",
    },
    commentary: {
      invite: "Tap a side to score a point.",
      goldenPoint: "Golden point. The next one takes the game.",
      matchPoint: "Match point for {side}.",
      setPoint: "Set point for {side}.",
      game: "Game, {side}.",
      set: "Set, {side}.",
      match: "{side} win the match.",
    },
    map: { one: "{file} affects 1 other file.", more: "{file} affects {count} other files." },
    plans: {
      browser: { name: "A web application", line: "Opens in the browser. Nothing to install." },
      monitor: { name: "Desktop software", line: "Keeps working when the connection does not." },
      "phone-web": { name: "A website for phones", line: "A link or a QR code is enough." },
      phone: { name: "An Android app", line: "Works offline, sends everything on later." },
      pair: { name: "One web application", line: "The same one at a desk and on a phone." },
      all: { name: "One solution, on every screen", line: "Phones and computers stay in step." },
    },
    ask: { nothing: "What should it do?", sheets: "What is in the spreadsheets?", software: "What must the new software keep?" },
    form: {
      missing: "Fill in {fields}.",
      fields: { name: "your name", email: "your e-mail address", message: "a message" },
      sending: "Sending",
      sent: "Your message is sent.",
      unverified: "The message was not sent. Send it by e-mail instead:",
      failed: "The message was not sent. Send it by e-mail instead:",
      busy: "Too many messages were sent just now. Try again later, or send an e-mail instead:",
    },
  },
};
