// Every text of the site in Dutch, written for Flanders and addressing the reader as "u". en.ts says what each text is for.
import type { Texts } from "./en";

export const NL: Texts = {
  title: "KrosStack: softwareontwikkeling en IT-consultancy in Diest",
  headline: "Elke laag van uw software.",
  description: "Softwareontwikkeling, software-uitgave, hosting en IT-consultancy in Diest, België.",
  getInTouch: "Neem contact op",
  language: { code: "NL", name: "Nederlands" },
  nav: { label: "Hoofdmenu", projects: "Projecten", contact: "Contact" },
  services: {
    software: {
      name: "Softwareontwikkeling",
      line: "Gebouwd rond de manier waarop uw bedrijf werkt.",
      items: ["Webapplicaties", "Android-apps", "Desktopsoftware", "Integraties"],
    },
    publishing: {
      name: "Software-uitgave en licenties",
      line: "Afgewerkte software, in licentie voor uw bedrijf.",
      items: ["Bedrijfslicenties", "Installatie", "Updates"],
    },
    hosting: {
      name: "Hosting en clouddiensten",
      line: "Een plek waar uw software en data draaien.",
      items: ["Websites", "Applicaties", "Databases", "Back-ups"],
    },
    consultancy: {
      name: "IT-consultancy",
      line: "Advies voordat u iets bouwt, koopt of verandert.",
      items: ["Systemen", "Architectuur", "Software kiezen", "Planning"],
    },
  },
  drawingTags: { software: "Software", publishing: "Uitgave", hosting: "Hosting", consultancy: "Advies" },
  projects: {
    heading: "Projecten",
    siteFigure: "de website op een desktop en op een telefoon",
    terminalFigure: "de uitvoer in een terminal",
    appFigure: "de app op een telefoon en op een horloge",
    entries: {
      kroscourt: {
        line: "Houdt de score van uw padel- of tenniswedstrijd bij op uw Android-telefoon en Wear OS-horloge, altijd gelijk. Elke regel, van golden point tot supertiebreak.",
        facts: ["Padel", "Tennis", "Wear OS"],
        link: "KrosCourt op Google Play",
      },
      krosscope: {
        line: "Een opdrachtregeltool die een Kotlin-, Android- of Kotlin Multiplatform-project leest en u vertelt welke bestanden een taak raakt.",
        facts: ["Open source", "Apache 2.0", "Kotlin"],
        link: "KrosScope op GitHub",
      },
    },
  },
  titleBlock: { project: "Project", drawing: "Tekening", sheet: "Blad", of: "van", overview: "Overzicht" },
  contact: { heading: "Contact", country: "België", trap: "Website" },
  form: {
    name: "Naam",
    email: "E-mail",
    message: "Bericht",
    send: "Bericht versturen",
    sending: "Bezig met versturen",
    sent: "Uw bericht is verzonden.",
    invalid: "Vul uw naam, e-mailadres en bericht in.",
    unverified: "Het bericht is niet verzonden. Stuur het in plaats daarvan per e-mail:",
    failed: "Het bericht is niet verzonden. Stuur het in plaats daarvan per e-mail:",
    busy: "Er zijn zonet te veel berichten verzonden. Probeer het later opnieuw of stuur een e-mail:",
    back: "Terug naar de website",
    privacy:
      "Uw naam, e-mailadres en bericht worden per e-mail naar KrosStack gestuurd en alleen gebruikt om u te antwoorden. " +
      "Om misbruik te beperken bewaart de server één dag een hash van uw IP-adres.",
  },
  sharePictureAlt: "Het logo van KrosStack: een K getekend over een telefoon, een browservenster en een monitor.",
};
