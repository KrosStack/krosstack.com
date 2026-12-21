// Every text of the site in English, and the shape each other language has to fill in (see nl.ts).
// The logo's generator, outside this repository, reads the headline from this file.
import type { ProjectId } from "../projects";
import type { ServiceId } from "../services";

export interface Texts {
  /** The browser tab, the blue line of a search result and the title of a shared link. */
  title: string;
  headline: string;
  /** The line under the headline, and the page's description for search engines and shared links. */
  description: string;
  getInTouch: string;
  /** How the switch in the header names this language: a short code to read, the full name for screen readers. */
  language: { code: string; name: string };
  nav: { label: string; projects: string; contact: string };
  /** In page order. The items are also the labels of the drawing's callouts, in the same order. */
  services: Record<ServiceId, { name: string; line: string; items: readonly string[] }>;
  /** The short names written on the drawing itself. */
  drawingTags: Record<ServiceId, string>;
  projects: {
    heading: string;
    /** What a project's figure shows, read out after the project's name. */
    siteFigure: string;
    terminalFigure: string;
    appFigure: string;
    entries: Record<ProjectId, { line: string; facts: readonly string[]; link: string }>;
  };
  titleBlock: { project: string; drawing: string; sheet: string; of: string; overview: string };
  contact: {
    heading: string;
    country: string;
    /** The label of the field people never see; a bot that fills it in is ignored. */
    trap: string;
  };
  form: {
    name: string;
    email: string;
    message: string;
    send: string;
    sending: string;
    sent: string;
    invalid: string;
    unverified: string;
    failed: string;
    busy: string;
    back: string;
    /** What contact.php does with a message; change the two together. */
    privacy: string;
  };
  sharePictureAlt: string;
}

export const EN: Texts = {
  title: "KrosStack: software development and IT consultancy in Diest",
  headline: "Every layer of your software.",
  description: "Software development, publishing, hosting and IT consultancy in Diest, Belgium.",
  getInTouch: "Get in touch",
  language: { code: "EN", name: "English" },
  nav: { label: "Main", projects: "Projects", contact: "Contact" },
  services: {
    software: {
      name: "Software development",
      line: "Built around the way your business works.",
      items: ["Web applications", "Android apps", "Desktop software", "Integrations"],
    },
    publishing: {
      name: "Software publishing and licensing",
      line: "Finished software, licensed to your business.",
      items: ["Business licences", "Installation", "Updates"],
    },
    hosting: {
      name: "Hosting and cloud services",
      line: "A place for your software and data to run.",
      items: ["Websites", "Applications", "Databases", "Backups"],
    },
    consultancy: {
      name: "IT consultancy",
      line: "Advice before you build, buy or change something.",
      items: ["Systems", "Architecture", "Choosing software", "Planning"],
    },
  },
  drawingTags: { software: "Software", publishing: "Publishing", hosting: "Hosting", consultancy: "Advice" },
  projects: {
    heading: "Projects",
    siteFigure: "the website on a desktop and on a phone",
    terminalFigure: "its output in a terminal",
    appFigure: "the app on a phone and on a watch",
    entries: {
      kroscourt: {
        line: "Keeps the score of your padel or tennis match on your Android phone and Wear OS watch, in sync. Every rule, from golden point to super tiebreak.",
        facts: ["Padel", "Tennis", "Wear OS"],
        link: "KrosCourt on Google Play",
      },
      krosscope: {
        line: "A command line tool that reads a Kotlin, Android or Kotlin Multiplatform project and tells you which files a task touches.",
        facts: ["Open source", "Apache 2.0", "Kotlin"],
        link: "KrosScope on GitHub",
      },
    },
  },
  titleBlock: { project: "Project", drawing: "Drawing", sheet: "Sheet", of: "of", overview: "Overview" },
  contact: { heading: "Contact", country: "Belgium", trap: "Website" },
  form: {
    name: "Name",
    email: "E-mail",
    message: "Message",
    send: "Send message",
    sending: "Sending",
    sent: "Your message is sent.",
    invalid: "Fill in your name, e-mail and message.",
    unverified: "The message was not sent. Send it by e-mail instead:",
    failed: "The message was not sent. Send it by e-mail instead:",
    busy: "Too many messages were sent just now. Try again later, or send an e-mail instead:",
    back: "Back to the website",
    privacy:
      "Your name, e-mail address and message are sent to KrosStack by e-mail and used only to answer you. " +
      "To limit abuse, the server keeps a hash of your IP address for one day.",
  },
  sharePictureAlt: "The KrosStack logo: a K drawn across a phone, a browser window and a monitor.",
};
