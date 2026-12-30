// The terms of use of the apps, in the five languages of KrosCourt. Every language says the same: change all five together,
// and TERMS_DATE. The business's own details come from src/site.ts. What stands here about an app must be true of that app:
// look at it again when an app gets a purchase, ads or a server. The Italian and Spanish were not read by a native speaker.
import { SITE } from "../site";

export const TERMS_DATE = "2026-12-30";
/** The apps give this address too. */
export const TERMS_EMAIL = "info@krosstack.com";

export const TERMS_LANGUAGES = ["en", "nl", "fr", "it", "es"] as const;
export type TermsLanguage = (typeof TERMS_LANGUAGES)[number];

interface Section {
  title: string;
  paragraphs: string[];
}

interface Terms {
  language: string;
  /** The language and country in which the date is written. */
  dates: string;
  title: string;
  updated: string;
  privacy: string;
  lead: string;
  sections: Section[];
  apps: { title: string; lead: string; items: { name: string; points: string[] }[] };
}

const number = SITE.vat.replace(/^BE\s*/, "");
const address = (country: string) => `${SITE.street}, ${SITE.postalCode} ${SITE.city}, ${country}`;

export const TERMS: Record<TermsLanguage, Terms> = {
  en: {
    language: "English",
    dates: "en-GB",
    title: "Terms of use of our apps",
    updated: "Last updated:",
    privacy: "Privacy policy of each app",
    lead: "These terms apply when you use an app made by KrosStack. Please read them together with the privacy policy of the app.",
    sections: [
      {
        title: "1. Who we are",
        paragraphs: [
          `KrosStack is the business name of ${SITE.owner}, sole trader (eenmanszaak), ${address("Belgium")}. Enterprise number ${number}, VAT number ${SITE.vat}.`,
          "Questions or problems: {email}.",
        ],
      },
      {
        title: "2. The apps",
        paragraphs: [
          "We make apps for Android phones and tablets and for Wear OS watches. You get them from Google Play, where each app is described on its own page. An app in a test or in early access is not finished, and can have more errors.",
          "We improve the apps over time, so features can change. If a change affects something you paid for, you keep the rights the law gives you.",
        ],
      },
      {
        title: "3. What you may do with an app",
        paragraphs: [
          "You may use the app for yourself, on devices linked to your Google account. Except where the law allows it, you may not copy, sell, rent or change the app, remove its protection against copying, or get around its free limits or paid unlocks.",
          "The app, its design and its texts remain ours, apart from parts made by others, which keep their own licences. An app can check that it is the real version from Google Play. A changed copy can refuse to run.",
        ],
      },
      {
        title: "4. Free use and purchases",
        paragraphs: [
          "The apps are free to install. Some have a free limit, show ads or give access to only a part, and a one-time purchase in the app lifts that limit or removes the ads. Google Play shows the price before you pay. Google Play handles the payment; we never see your card details.",
          "A one-time purchase is not a subscription: you pay once. It belongs to the Google account you paid with, and works on suitable devices with that account.",
        ],
      },
      {
        title: "5. Right of withdrawal and refunds",
        paragraphs: [
          "What you buy in an app is digital content that you get as soon as Google Play has confirmed the payment. In the European Economic Area and the United Kingdom, Google Play’s terms say that you agree to this when you buy, and so give up the 14-day right of withdrawal.",
          "The legal guarantee of conformity applies. If the app or a purchase does not work as described or as you may reasonably expect, you can ask for it to be put right and, where the law says so, for a lower price or your money back.",
          "You can ask Google Play for a refund under Google’s own rules. If something went wrong with a purchase, you can also write to us.",
        ],
      },
      {
        title: "6. Using an app with care",
        paragraphs: [
          "The apps are made for leisure and practice. Keep your attention on what happens around you, for example on the court or in traffic. Do not rely on an app where an error could cause harm or loss.",
        ],
      },
      {
        title: "7. Liability",
        paragraphs: [
          "We make the apps with care, but we cannot promise that they are free of errors or always available. As far as the law allows, we are not liable for indirect damage, such as lost time.",
          "This does not limit our liability for intent, gross fault, death or injury, or for failing to meet our main obligations to you. Nothing in these terms takes away rights that consumer law gives you.",
        ],
      },
      {
        title: "8. Changes to these terms",
        paragraphs: [
          "We can update these terms, for example when an app gets new features or the law changes. The new version then appears on this page with a new date. If you do not agree with it, you can stop using the app. Your legal rights for what you already bought stay the same.",
        ],
      },
      {
        title: "9. Law and disputes",
        paragraphs: [
          "Belgian law applies. If you are a consumer in another country, you keep the protection of the law there that cannot be set aside. Please write to us first when there is a problem. If we do not find a solution, the court that the law points to decides; as a consumer you can usually go to the court where you live.",
        ],
      },
    ],
    apps: {
      title: "More about each app",
      lead: "These points add to the terms above.",
      items: [
        {
          name: "KrosCourt",
          points: [
            "The first 5 matches on the phone and the first 5 on the watch are free. They are counted per device, not per Google account, and the count can move to a new phone with your Android backup. A match you end early can count too. Clearing the app’s data or reinstalling it does not give a right to new free matches.",
            "The phone and the watch are unlocked apart, each with its own one-time purchase. You buy the one for the watch in the app on your phone.",
            "The phone and the watch exchange the data of the match through Google’s services for Wear OS and the connection between both devices.",
            "The app helps you to keep the score. The players and the referee, if there is one, decide the real score.",
          ],
        },
        { name: "KrosKaart", points: ["The app is free and shows ads from Google. A one-time purchase removes the ads."] },
        { name: "KrosWoord", points: ["The puzzle of the day is free, with ads from Google. The one-time purchase KrosWoord Plus gives access to earlier days and extra puzzles, and removes the ads."] },
        {
          name: "Theorie Trainer B",
          points: [
            "A part of the questions is free. A one-time purchase gives access to all of them.",
            "The app is about the theory exam in Flanders. It does not come from the government or an exam centre. The questions were made for this app from the highway code; they are not official exam questions. The highway code always comes first, and it can change. Practising with the app does not guarantee that you pass.",
          ],
        },
        {
          name: "Te Gjyshi",
          points: [
            "Points and gold have no value in money. You get gold by playing, as a gift and from the wheel, and you pay with it for other tables and cards, which only look different. Gold cannot be bought, sold or paid out.",
            "Everything in the game is free except one thing: a device that lies in the middle and is only the table, while everyone holds their cards on their own phone. The first evening with it is free, until five in the morning. After that, a one-time purchase opens it. Pesëqindësh has no such table. The purchase also gives one more rug in the game. The videos with adverts stay.",
            "If Te Gjyshi was already on a device before version 1.4.0, the table stays free on that device, as long as the game and its data stay on it.",
            "Playing over the internet needs our servers. They have a daily limit and can be unavailable for a while. Friends can also join in their browser; these terms apply there too.",
            "Online you play with people you don’t know. The computer takes the empty places, also those of whoever leaves. Every turn has a time limit. When it is over, the game passes for you, plays one card of its choice or gives one to another player, and that counts two against you. Each turn that you finish yourself takes one off again. At four you are out: after two times in a row, or the third time if you miss every second turn. Whoever is out or leaves before the end has lost the match and cannot come back to it. If your connection breaks, you can still come back for a short while. Whoever has not played a turn themselves does not win. If nobody comes, you play only against the computer.",
            "From version 2.0.2 on you win an online match at once when no other person is left in it. For that you must have played a whole deal with the last one who left or was put out, and have nothing against you for missed turns, and the server must not take the two of you for one household because of your IP addresses. If your connection is down just then, you have the time of one turn to come back. In all other cases the match goes on against the computer. The first three such wins of a day each bring all the gold of a win, later ones only the gold for the deals. A deal that you join halfway brings you no points, won or lost, unless somebody at the table has an older version. In no case can it win you the match. Pesëqindësh has new rules from version 2.0.2 on. For a while, older versions can still play it online, but only with each other, and the rest of this paragraph does not apply at their tables.",
            "The wheel turns once more when you watch a video with an advert from Google. That is your choice. There are no other adverts in the game.",
          ],
        },
      ],
    },
  },
  nl: {
    language: "Nederlands",
    dates: "nl-BE",
    title: "Gebruiksvoorwaarden van onze apps",
    updated: "Laatst bijgewerkt:",
    privacy: "Privacybeleid van elke app",
    lead: "Deze voorwaarden gelden als je een app van KrosStack gebruikt. Lees ze samen met het privacybeleid van de app.",
    sections: [
      {
        title: "1. Wie we zijn",
        paragraphs: [
          `KrosStack is de handelsnaam van ${SITE.owner}, eenmanszaak, ${address("België")}. Ondernemingsnummer ${number}, btw-nummer ${SITE.vat}.`,
          "Vragen of problemen: {email}.",
        ],
      },
      {
        title: "2. De apps",
        paragraphs: [
          "We maken apps voor Android-telefoons en -tablets en voor Wear OS-horloges. Je haalt ze op Google Play, waar elke app op een eigen pagina beschreven staat. Een app in een test of in vroege toegang is niet af en kan meer fouten bevatten.",
          "We verbeteren de apps in de loop van de tijd, dus functies kunnen veranderen. Raakt een wijziging aan iets waarvoor je betaald hebt, dan behoud je de rechten die de wet je geeft.",
        ],
      },
      {
        title: "3. Wat je met een app mag doen",
        paragraphs: [
          "Je mag de app voor jezelf gebruiken, op toestellen die aan je Google-account gekoppeld zijn. Behalve waar de wet het toelaat, mag je de app niet kopiëren, verkopen, verhuren of aanpassen, de beveiliging tegen kopiëren niet verwijderen, en de gratis limieten of betaalde ontgrendelingen niet omzeilen.",
          "De app, het ontwerp en de teksten blijven van ons, behalve delen die door anderen gemaakt zijn; die houden hun eigen licentie. Een app kan nagaan of het de echte versie van Google Play is. Een aangepaste kopie kan weigeren te werken.",
        ],
      },
      {
        title: "4. Gratis gebruik en aankopen",
        paragraphs: [
          "De apps installeren is gratis. Sommige hebben een gratis limiet, tonen reclame of geven maar toegang tot een deel, en een eenmalige aankoop in de app heft die limiet op of haalt de reclame weg. Google Play toont de prijs voor je betaalt. Google Play regelt de betaling; wij zien je kaartgegevens nooit.",
          "Een eenmalige aankoop is geen abonnement: je betaalt één keer. Ze hoort bij het Google-account waarmee je betaald hebt en werkt op geschikte toestellen met dat account.",
        ],
      },
      {
        title: "5. Herroepingsrecht en terugbetaling",
        paragraphs: [
          "Wat je in een app koopt, is digitale inhoud die je krijgt zodra Google Play de betaling bevestigd heeft. In de Europese Economische Ruimte en het Verenigd Koninkrijk bepalen de voorwaarden van Google Play dat je daarmee akkoord gaat wanneer je koopt, en zo afziet van het herroepingsrecht van 14 dagen.",
          "De wettelijke garantie van conformiteit geldt. Werkt de app of een aankoop niet zoals beschreven of zoals je redelijk mag verwachten, dan kun je vragen om dat in orde te brengen en, waar de wet dat bepaalt, om een lagere prijs of je geld terug.",
          "Je kunt Google Play om een terugbetaling vragen volgens de eigen regels van Google. Ging er iets mis met een aankoop, dan kun je ook ons schrijven.",
        ],
      },
      {
        title: "6. Een app met aandacht gebruiken",
        paragraphs: [
          "De apps zijn gemaakt voor ontspanning en om te oefenen. Hou je aandacht bij wat er rond je gebeurt, bijvoorbeeld op het terrein of in het verkeer. Vertrouw niet op een app waar een fout schade of verlies kan veroorzaken.",
        ],
      },
      {
        title: "7. Aansprakelijkheid",
        paragraphs: [
          "We maken de apps met zorg, maar we kunnen niet beloven dat ze zonder fouten of altijd beschikbaar zijn. Voor zover de wet het toelaat, zijn we niet aansprakelijk voor indirecte schade, zoals verloren tijd.",
          "Dat beperkt onze aansprakelijkheid niet voor opzet, zware fout, overlijden of lichamelijk letsel, of wanneer we onze belangrijkste verplichtingen tegenover jou niet nakomen. Niets in deze voorwaarden neemt rechten weg die het consumentenrecht je geeft.",
        ],
      },
      {
        title: "8. Wijzigingen van deze voorwaarden",
        paragraphs: [
          "We kunnen deze voorwaarden aanpassen, bijvoorbeeld wanneer een app nieuwe functies krijgt of de wet verandert. De nieuwe versie verschijnt dan op deze pagina met een nieuwe datum. Ga je er niet mee akkoord, dan kun je stoppen met de app te gebruiken. Je wettelijke rechten voor wat je al gekocht hebt, blijven dezelfde.",
        ],
      },
      {
        title: "9. Recht en geschillen",
        paragraphs: [
          "Het Belgische recht is van toepassing. Ben je consument in een ander land, dan behoud je de dwingende bescherming van het recht van dat land. Schrijf ons eerst als er een probleem is. Vinden we geen oplossing, dan beslist de rechtbank die de wet aanwijst; als consument kun je meestal naar de rechtbank van je woonplaats.",
        ],
      },
    ],
    apps: {
      title: "Meer over elke app",
      lead: "Deze punten vullen de voorwaarden hierboven aan.",
      items: [
        {
          name: "KrosCourt",
          points: [
            "De eerste 5 wedstrijden op de telefoon en de eerste 5 op het horloge zijn gratis. Ze worden per toestel geteld, niet per Google-account, en de telling kan met je Android-back-up meegaan naar een nieuwe telefoon. Ook een wedstrijd die je vroeger stopt, kan meetellen. De gegevens van de app wissen of de app opnieuw installeren geeft geen recht op nieuwe gratis wedstrijden.",
            "De telefoon en het horloge ontgrendel je apart, elk met een eigen eenmalige aankoop. Die voor het horloge koop je in de app op je telefoon.",
            "De telefoon en het horloge wisselen de gegevens van de wedstrijd uit via de diensten van Google voor Wear OS en de verbinding tussen beide toestellen.",
            "De app helpt je de score bij te houden. De spelers en de scheidsrechter, als die er is, bepalen de echte score.",
          ],
        },
        { name: "KrosKaart", points: ["De app is gratis en toont reclame van Google. Een eenmalige aankoop haalt de reclame weg."] },
        { name: "KrosWoord", points: ["De puzzel van de dag is gratis, met reclame van Google. De eenmalige aankoop KrosWoord Plus geeft toegang tot eerdere dagen en extra puzzels, en haalt de reclame weg."] },
        {
          name: "Theorie Trainer B",
          points: [
            "Een deel van de vragen is gratis. Een eenmalige aankoop geeft toegang tot alle vragen.",
            "De app gaat over het theorie-examen in Vlaanderen. Ze komt niet van de overheid of van een examencentrum. De vragen zijn voor deze app gemaakt op basis van de wegcode; het zijn geen officiële examenvragen. De wegcode gaat altijd voor, en die kan veranderen. Oefenen met de app garandeert niet dat je slaagt.",
          ],
        },
        {
          name: "Te Gjyshi",
          points: [
            "Punten en goud hebben geen waarde in geld. Goud krijg je door te spelen, als cadeau en van het rad, en je betaalt er andere tafels en kaarten mee, die er alleen anders uitzien. Goud kun je niet kopen, verkopen of laten uitbetalen.",
            "Alles in het spel is gratis, behalve één ding: een toestel dat in het midden ligt en alleen de tafel is, terwijl iedereen de eigen kaarten op de eigen telefoon heeft. De eerste avond daarmee is gratis, tot vijf uur ’s ochtends. Daarna geeft een eenmalige aankoop er toegang toe. Bij Pesëqindësh bestaat zo’n tafel niet. Bij de aankoop hoort ook één extra tapijt in het spel. De video’s met reclame blijven.",
            "Stond Te Gjyshi al vóór versie 1.4.0 op een toestel, dan blijft de tafel op dat toestel gratis, zolang het spel en zijn gegevens erop blijven staan.",
            "Spelen via het internet heeft onze servers nodig. Die hebben een daglimiet en kunnen een tijd niet beschikbaar zijn. Vrienden kunnen ook in hun browser meespelen; ook dan gelden deze voorwaarden.",
            "Online speel je met mensen die je niet kent. De computer neemt de lege plaatsen in, ook die van wie weggaat. Elke beurt heeft een tijdslimiet. Is die om, dan past het spel voor jou, speelt het één kaart naar eigen keuze of geeft het er één aan een andere speler, en krijg je twee strafpunten. Elke beurt die je zelf afmaakt, haalt er weer één af. Bij vier strafpunten lig je eruit: na twee keer op rij, of de derde keer als je één beurt op de twee mist. Wie eruit ligt of weggaat voor het einde, heeft de partij verloren en kan er niet naar terug. Valt je verbinding weg, dan kan je nog korte tijd terugkomen. Wie zelf nog geen beurt gespeeld heeft, wint niet. Komt er niemand, dan speel je alleen tegen de computer.",
            "Vanaf versie 2.0.2 win je een onlinepartij meteen als er niemand anders meer in zit. Daarvoor moet je een hele ronde gespeeld hebben met de laatste die wegging of eruit lag, mag je geen strafpunten hebben en mag de server jullie niet voor één huishouden houden door jullie IP-adressen. Is je verbinding net dan weg, dan heb je de tijd van één beurt om terug te komen. In alle andere gevallen gaat de partij verder tegen de computer. De eerste drie zulke overwinningen van een dag leveren elk al het goud van een overwinning op, de volgende alleen het goud voor de rondes. Een ronde waar je halverwege bij komt, levert je geen winst- of verliespunten op, tenzij iemand aan tafel een oudere versie heeft. Je kunt er de partij in geen geval mee winnen. Pesëqindësh heeft vanaf versie 2.0.2 nieuwe regels. Oudere versies kunnen het nog een tijdje online spelen, maar alleen met elkaar, en de rest van deze alinea geldt niet aan hun tafels.",
            "Het rad draait nog een keer als je een video met reclame van Google bekijkt. Dat kies je zelf. Andere reclame is er niet in het spel.",
          ],
        },
      ],
    },
  },
  fr: {
    language: "Français",
    dates: "fr-BE",
    title: "Conditions d’utilisation de nos applications",
    updated: "Dernière mise à jour :",
    privacy: "Politique de confidentialité de chaque application",
    lead: "Ces conditions s’appliquent quand vous utilisez une application de KrosStack. Lisez-les avec la politique de confidentialité de l’application.",
    sections: [
      {
        title: "1. Qui nous sommes",
        paragraphs: [
          `KrosStack est le nom commercial de ${SITE.owner}, entreprise individuelle (eenmanszaak), ${address("Belgique")}. Numéro d’entreprise ${number}, numéro de TVA ${SITE.vat}.`,
          "Questions ou problèmes : {email}.",
        ],
      },
      {
        title: "2. Les applications",
        paragraphs: [
          "Nous créons des applications pour les téléphones et tablettes Android et pour les montres Wear OS. Vous les obtenez sur Google Play, où chaque application est décrite sur sa propre page. Une application en test ou en accès anticipé n’est pas terminée et peut contenir plus d’erreurs.",
          "Nous améliorons les applications au fil du temps ; des fonctions peuvent donc changer. Si un changement touche à quelque chose que vous avez payé, vous gardez les droits que la loi vous donne.",
        ],
      },
      {
        title: "3. Ce que vous pouvez faire avec une application",
        paragraphs: [
          "Vous pouvez utiliser l’application pour vous-même, sur les appareils liés à votre compte Google. Sauf là où la loi le permet, vous ne pouvez pas copier, vendre, louer ou modifier l’application, retirer sa protection contre la copie, ni contourner ses limites gratuites ou ses déverrouillages payants.",
          "L’application, son design et ses textes restent notre propriété, sauf les éléments créés par d’autres, qui gardent leur propre licence. Une application peut vérifier qu’elle est la vraie version de Google Play. Une copie modifiée peut refuser de fonctionner.",
        ],
      },
      {
        title: "4. Utilisation gratuite et achats",
        paragraphs: [
          "L’installation des applications est gratuite. Certaines ont une limite gratuite, affichent de la publicité ou ne donnent accès qu’à une partie du contenu ; un achat unique dans l’application lève cette limite ou supprime la publicité. Google Play affiche le prix avant le paiement. Google Play gère le paiement ; nous ne voyons jamais les données de votre carte.",
          "Un achat unique n’est pas un abonnement : vous payez une seule fois. Il est lié au compte Google avec lequel vous avez payé et fonctionne sur les appareils compatibles associés à ce compte.",
        ],
      },
      {
        title: "5. Droit de rétractation et remboursements",
        paragraphs: [
          "Ce que vous achetez dans une application est un contenu numérique que vous recevez dès que Google Play a confirmé le paiement. Dans l’Espace économique européen et au Royaume-Uni, les conditions de Google Play prévoient que vous l’acceptez au moment de l’achat et renoncez ainsi au droit de rétractation de 14 jours.",
          "La garantie légale de conformité s’applique. Si l’application ou un achat ne fonctionne pas comme décrit ou comme vous pouvez raisonnablement l’attendre, vous pouvez demander une correction et, là où la loi le prévoit, une réduction du prix ou un remboursement.",
          "Vous pouvez demander un remboursement à Google Play selon les règles de Google. En cas de problème avec un achat, vous pouvez aussi nous écrire.",
        ],
      },
      {
        title: "6. Utiliser une application avec attention",
        paragraphs: [
          "Les applications sont faites pour les loisirs et l’entraînement. Restez attentif à ce qui se passe autour de vous, par exemple sur le terrain ou dans la circulation. Ne vous fiez pas à une application là où une erreur pourrait causer un dommage ou une perte.",
        ],
      },
      {
        title: "7. Responsabilité",
        paragraphs: [
          "Nous créons les applications avec soin, mais nous ne pouvons pas promettre qu’elles soient sans erreurs ou toujours disponibles. Dans la mesure permise par la loi, nous ne sommes pas responsables des dommages indirects, comme le temps perdu.",
          "Cela ne limite pas notre responsabilité en cas de faute intentionnelle, de faute lourde, de décès ou de dommage corporel, ni en cas de manquement à nos obligations principales envers vous. Rien dans ces conditions ne retire les droits que le droit de la consommation vous donne.",
        ],
      },
      {
        title: "8. Modification de ces conditions",
        paragraphs: [
          "Nous pouvons adapter ces conditions, par exemple quand une application reçoit de nouvelles fonctions ou quand la loi change. La nouvelle version apparaît alors sur cette page avec une nouvelle date. Si vous ne l’acceptez pas, vous pouvez cesser d’utiliser l’application. Vos droits légaux pour ce que vous avez déjà acheté restent les mêmes.",
        ],
      },
      {
        title: "9. Droit applicable et litiges",
        paragraphs: [
          "Le droit belge s’applique. Si vous êtes consommateur dans un autre pays, vous gardez la protection du droit de ce pays auquel on ne peut pas déroger. Écrivez-nous d’abord en cas de problème. Si nous ne trouvons pas de solution, le tribunal désigné par la loi décide ; comme consommateur, vous pouvez en général vous adresser au tribunal de votre domicile.",
        ],
      },
    ],
    apps: {
      title: "À propos de chaque application",
      lead: "Ces points complètent les conditions ci-dessus.",
      items: [
        {
          name: "KrosCourt",
          points: [
            "Les 5 premiers matchs sur le téléphone et les 5 premiers sur la montre sont gratuits. Ils sont comptés par appareil, pas par compte Google, et le compteur peut passer sur un nouveau téléphone avec votre sauvegarde Android. Un match arrêté avant la fin peut aussi compter. Effacer les données de l’application ou la réinstaller ne donne pas droit à de nouveaux matchs gratuits.",
            "Le téléphone et la montre se déverrouillent séparément, chacun avec son propre achat unique. Celui de la montre s’achète dans l’application sur votre téléphone.",
            "Le téléphone et la montre échangent les données du match par les services de Google pour Wear OS et la connexion entre les deux appareils.",
            "L’application vous aide à compter les points. Les joueurs et l’arbitre, s’il y en a un, décident du score réel.",
          ],
        },
        { name: "KrosKaart", points: ["L’application est gratuite et affiche des publicités de Google. Un achat unique supprime les publicités."] },
        { name: "KrosWoord", points: ["Le jeu de mots du jour est gratuit, avec des publicités de Google. L’achat unique KrosWoord Plus donne accès aux jours précédents et à des jeux supplémentaires, et supprime les publicités."] },
        {
          name: "Theorie Trainer B",
          points: [
            "Une partie des questions est gratuite. Un achat unique donne accès à toutes les questions.",
            "L’application porte sur l’examen théorique en Flandre. Elle ne vient ni des autorités ni d’un centre d’examen. Les questions ont été créées pour cette application à partir du code de la route ; ce ne sont pas des questions d’examen officielles. Le code de la route prévaut toujours, et il peut changer. S’entraîner avec l’application ne garantit pas la réussite de l’examen.",
          ],
        },
        {
          name: "Te Gjyshi",
          points: [
            "Les points et l’or n’ont aucune valeur en argent. On obtient de l’or en jouant, en cadeau et avec la roue, et on l’échange contre d’autres tables et d’autres cartes, qui ne changent que l’apparence. L’or ne peut pas être acheté, vendu ou converti en argent.",
            "Tout est gratuit dans le jeu, sauf une chose : un appareil posé au milieu qui sert uniquement de table, pendant que chacun tient ses cartes sur son propre téléphone. La première soirée est gratuite, jusqu’à cinq heures du matin. Ensuite, un achat unique y donne accès. Pesëqindësh n’a pas cette table. L’achat donne aussi un tapis de plus dans le jeu. Les vidéos avec publicité restent.",
            "Si Te Gjyshi était déjà sur un appareil avant la version 1.4.0, la table reste gratuite sur cet appareil, tant que le jeu et ses données y restent.",
            "Jouer par Internet passe par nos serveurs. Ils ont une limite par jour et peuvent être indisponibles pendant un certain temps. Des amis peuvent aussi jouer dans leur navigateur ; ces conditions s’y appliquent aussi.",
            "En ligne, vous jouez avec des personnes que vous ne connaissez pas. L’ordinateur prend les places libres, y compris celles des joueurs qui partent. Chaque tour a une durée limitée. Quand elle est écoulée, le jeu passe votre tour, joue une carte de son choix ou en donne une à un autre joueur, et vous recevez deux pénalités. Chaque tour que vous terminez vous-même en retire une. À quatre pénalités, vous êtes éliminé : après deux fois de suite, ou à la troisième fois si vous manquez un tour sur deux. Un joueur éliminé, ou qui part avant la fin, a perdu la partie et ne peut pas y revenir. Si votre connexion est coupée, vous pouvez encore revenir pendant un court moment. Un joueur qui n’a joué aucun tour lui-même ne gagne pas. Si personne ne vient, vous jouez uniquement contre l’ordinateur.",
            "À partir de la version 2.0.2, vous gagnez une partie en ligne dès qu’il n’y reste aucune autre personne. Pour cela, vous devez avoir joué une donne entière avec la dernière personne partie ou éliminée et n’avoir aucune pénalité, et le serveur ne doit pas vous prendre pour un même foyer à cause de vos adresses IP. Si votre connexion est coupée à ce moment, vous avez la durée d’un tour pour revenir. Dans tous les autres cas, la partie continue contre l’ordinateur. Les trois premières victoires de ce type d’une journée rapportent chacune tout l’or d’une victoire, les suivantes seulement l’or des donnes. Une donne que vous rejoignez en cours ne vous rapporte et ne vous coûte aucun point, sauf si quelqu’un à la table a une version plus ancienne. En aucun cas elle ne peut vous faire gagner la partie. Pesëqindësh a de nouvelles règles à partir de la version 2.0.2. Pendant un certain temps, les versions plus anciennes peuvent encore y jouer en ligne, mais seulement entre elles, et le reste de ce paragraphe ne s’applique pas à leurs tables.",
            "La roue tourne une fois de plus si vous regardez une vidéo avec une publicité de Google. C’est votre choix. Il n’y a pas d’autre publicité dans le jeu.",
          ],
        },
      ],
    },
  },
  it: {
    language: "Italiano",
    dates: "it-IT",
    title: "Condizioni d’uso delle nostre app",
    updated: "Ultimo aggiornamento:",
    privacy: "Informativa sulla privacy di ogni app",
    lead: "Queste condizioni valgono quando usi un’app di KrosStack. Leggile insieme all’informativa sulla privacy dell’app.",
    sections: [
      {
        title: "1. Chi siamo",
        paragraphs: [
          `KrosStack è il nome commerciale di ${SITE.owner}, impresa individuale (eenmanszaak), ${address("Belgio")}. Numero d’impresa ${number}, partita IVA ${SITE.vat}.`,
          "Domande o problemi: {email}.",
        ],
      },
      {
        title: "2. Le app",
        paragraphs: [
          "Creiamo app per telefoni e tablet Android e per orologi Wear OS. Le trovi su Google Play, dove ogni app è descritta nella propria pagina. Un’app in fase di test o in accesso anticipato non è finita e può avere più errori.",
          "Miglioriamo le app nel tempo, quindi le funzioni possono cambiare. Se una modifica riguarda qualcosa che hai pagato, mantieni i diritti che la legge ti dà.",
        ],
      },
      {
        title: "3. Che cosa puoi fare con un’app",
        paragraphs: [
          "Puoi usare l’app per te, sui dispositivi collegati al tuo account Google. Salvo dove la legge lo permette, non puoi copiare, vendere, noleggiare o modificare l’app, togliere la sua protezione contro la copia, né aggirare i limiti gratuiti o gli sblocchi a pagamento.",
          "L’app, il suo design e i suoi testi restano nostri, tranne le parti create da altri, che mantengono la propria licenza. Un’app può controllare di essere la versione autentica di Google Play. Una copia modificata può non funzionare.",
        ],
      },
      {
        title: "4. Uso gratuito e acquisti",
        paragraphs: [
          "Installare le app è gratis. Alcune hanno un limite gratuito, mostrano pubblicità o danno accesso solo a una parte; un acquisto una tantum nell’app toglie quel limite o la pubblicità. Google Play mostra il prezzo prima del pagamento. Google Play gestisce il pagamento; noi non vediamo mai i dati della tua carta.",
          "Un acquisto una tantum non è un abbonamento: paghi una volta sola. È legato all’account Google con cui hai pagato e funziona sui dispositivi compatibili con quell’account.",
        ],
      },
      {
        title: "5. Diritto di recesso e rimborsi",
        paragraphs: [
          "Quello che acquisti in un’app è un contenuto digitale che ricevi appena Google Play ha confermato il pagamento. Nello Spazio economico europeo e nel Regno Unito, le condizioni di Google Play prevedono che tu lo accetti al momento dell’acquisto e rinunci così al diritto di recesso di 14 giorni.",
          "Si applica la garanzia legale di conformità. Se l’app o un acquisto non funziona come descritto o come puoi ragionevolmente aspettarti, puoi chiedere che venga sistemato e, dove la legge lo prevede, una riduzione del prezzo o il rimborso.",
          "Puoi chiedere un rimborso a Google Play secondo le regole di Google. Se qualcosa è andato storto con un acquisto, puoi anche scrivere a noi.",
        ],
      },
      {
        title: "6. Usare un’app con attenzione",
        paragraphs: [
          "Le app sono fatte per il tempo libero e per esercitarsi. Fai attenzione a quello che succede intorno a te, per esempio in campo o nel traffico. Non affidarti a un’app dove un errore potrebbe causare danni o perdite.",
        ],
      },
      {
        title: "7. Responsabilità",
        paragraphs: [
          "Creiamo le app con cura, ma non possiamo promettere che siano prive di errori o sempre disponibili. Nei limiti permessi dalla legge, non rispondiamo dei danni indiretti, come il tempo perso.",
          "Questo non limita la nostra responsabilità per dolo, colpa grave, morte o danni alla persona, né per il mancato rispetto dei nostri obblighi principali verso di te. Nulla in queste condizioni toglie i diritti che la legge dà ai consumatori.",
        ],
      },
      {
        title: "8. Modifiche a queste condizioni",
        paragraphs: [
          "Possiamo aggiornare queste condizioni, per esempio quando un’app riceve nuove funzioni o quando la legge cambia. La nuova versione appare allora su questa pagina con una nuova data. Se non sei d’accordo, puoi smettere di usare l’app. I tuoi diritti di legge per ciò che hai già acquistato restano gli stessi.",
        ],
      },
      {
        title: "9. Legge applicabile e controversie",
        paragraphs: [
          "Si applica la legge belga. Se sei un consumatore in un altro Paese, mantieni la protezione delle norme di quel Paese a cui non si può derogare. Se c’è un problema, scrivi prima a noi. Se non troviamo una soluzione, decide il tribunale indicato dalla legge; come consumatore di solito puoi rivolgerti al tribunale del luogo in cui vivi.",
        ],
      },
    ],
    apps: {
      title: "Di più su ogni app",
      lead: "Questi punti si aggiungono alle condizioni qui sopra.",
      items: [
        {
          name: "KrosCourt",
          points: [
            "Le prime 5 partite sul telefono e le prime 5 sull’orologio sono gratis. Sono contate per dispositivo, non per account Google, e il conteggio può passare a un nuovo telefono con il tuo backup Android. Anche una partita interrotta prima della fine può contare. Cancellare i dati dell’app o reinstallarla non dà diritto a nuove partite gratuite.",
            "Il telefono e l’orologio si sbloccano separatamente, ciascuno con il proprio acquisto una tantum. Quello per l’orologio si acquista nell’app sul telefono.",
            "Il telefono e l’orologio si scambiano i dati della partita tramite i servizi di Google per Wear OS e la connessione tra i due dispositivi.",
            "L’app ti aiuta a segnare i punti. Il punteggio vero lo decidono i giocatori e l’arbitro, se c’è.",
          ],
        },
        { name: "KrosKaart", points: ["L’app è gratuita e mostra annunci di Google. Un acquisto una tantum toglie gli annunci."] },
        { name: "KrosWoord", points: ["Il puzzle del giorno è gratuito, con annunci di Google. L’acquisto una tantum KrosWoord Plus dà accesso ai giorni precedenti e ad altri puzzle, e toglie gli annunci."] },
        {
          name: "Theorie Trainer B",
          points: [
            "Una parte delle domande è gratuita. Un acquisto una tantum dà accesso a tutte.",
            "L’app riguarda l’esame di teoria nelle Fiandre. Non viene dalle autorità né da un centro d’esame. Le domande sono state create per questa app sulla base del codice della strada; non sono domande d’esame ufficiali. Il codice della strada prevale sempre, e può cambiare. Esercitarsi con l’app non garantisce di superare l’esame.",
          ],
        },
        {
          name: "Te Gjyshi",
          points: [
            "I punti e l’oro non hanno alcun valore in denaro. L’oro si ottiene giocando, in regalo e con la ruota, e si scambia con altri tavoli e altre carte, che cambiano solo l’aspetto. L’oro non si può comprare, vendere o convertire in denaro.",
            "Nel gioco è tutto gratuito tranne una cosa: un dispositivo messo al centro che fa solo da tavolo, mentre ognuno tiene le proprie carte sul proprio telefono. La prima serata è gratuita, fino alle cinque del mattino. Poi serve un acquisto una tantum. Per Pesëqindësh questo tavolo non c’è. L’acquisto dà anche un tappeto in più nel gioco. I video con pubblicità restano.",
            "Se Te Gjyshi era già su un dispositivo prima della versione 1.4.0, su quel dispositivo il tavolo resta gratuito finché il gioco e i suoi dati vi rimangono.",
            "Per giocare via internet servono i nostri server. Hanno un limite giornaliero e possono non essere disponibili per un po’ di tempo. Gli amici possono giocare anche nel browser; queste condizioni valgono anche lì.",
            "Online giochi con persone che non conosci. Il computer occupa i posti liberi, anche quelli di chi se ne va. Ogni turno ha un limite di tempo. Quando scade, il gioco passa al posto tuo, gioca una carta a sua scelta o ne dà una a un altro giocatore, e ricevi due penalità. Ogni turno che finisci da te ne toglie una. Con quattro penalità sei fuori: dopo due volte di seguito, o alla terza se lasci scadere un turno su due. Chi è fuori o se ne va prima della fine ha perso la partita e non può tornarci. Se cade la connessione, puoi ancora tornare per poco tempo. Chi non ha giocato da sé nemmeno un turno non vince. Se non arriva nessuno, giochi solo contro il computer.",
            "Dalla versione 2.0.2 vinci subito una partita online quando non vi resta nessun’altra persona. Per questo devi aver giocato una mano intera con l’ultima persona uscita o rimasta fuori e non avere penalità, e il server non deve prendervi per una sola famiglia a causa dei vostri indirizzi IP. Se proprio allora la tua connessione è caduta, hai il tempo di un turno per tornare. In tutti gli altri casi la partita continua contro il computer. Le prime tre vittorie così di una giornata danno ciascuna tutto l’oro di una vittoria, le altre solo l’oro delle mani. Una mano in cui entri a metà non ti dà e non ti toglie punti, a meno che qualcuno al tavolo non abbia una versione precedente. In nessun caso può farti vincere la partita. Pesëqindësh ha nuove regole dalla versione 2.0.2. Per un certo periodo le versioni precedenti possono ancora giocarci online, ma solo tra loro, e ai loro tavoli il resto di questo paragrafo non vale.",
            "La ruota gira un’altra volta se guardi un video con una pubblicità di Google. È una tua scelta. Nel gioco non c’è altra pubblicità.",
          ],
        },
      ],
    },
  },
  es: {
    language: "Español",
    dates: "es-ES",
    title: "Condiciones de uso de nuestras aplicaciones",
    updated: "Última actualización:",
    privacy: "Política de privacidad de cada aplicación",
    lead: "Estas condiciones se aplican cuando usas una aplicación de KrosStack. Léelas junto con la política de privacidad de la aplicación.",
    sections: [
      {
        title: "1. Quiénes somos",
        paragraphs: [
          `KrosStack es el nombre comercial de ${SITE.owner}, empresa individual (eenmanszaak), ${address("Bélgica")}. Número de empresa ${number}, número de IVA ${SITE.vat}.`,
          "Preguntas o problemas: {email}.",
        ],
      },
      {
        title: "2. Las aplicaciones",
        paragraphs: [
          "Creamos aplicaciones para teléfonos y tabletas Android y para relojes Wear OS. Las consigues en Google Play, donde cada aplicación se describe en su propia página. Una aplicación en prueba o en acceso anticipado no está terminada y puede tener más errores.",
          "Mejoramos las aplicaciones con el tiempo, así que las funciones pueden cambiar. Si un cambio afecta a algo que has pagado, conservas los derechos que te da la ley.",
        ],
      },
      {
        title: "3. Qué puedes hacer con una aplicación",
        paragraphs: [
          "Puedes usar la aplicación para ti, en dispositivos vinculados a tu cuenta de Google. Salvo donde la ley lo permita, no puedes copiar, vender, alquilar ni modificar la aplicación, quitar su protección contra copias, ni eludir los límites gratuitos o los desbloqueos de pago.",
          "La aplicación, su diseño y sus textos siguen siendo nuestros, salvo las partes hechas por otros, que conservan su propia licencia. Una aplicación puede comprobar que es la versión auténtica de Google Play. Una copia modificada puede negarse a funcionar.",
        ],
      },
      {
        title: "4. Uso gratuito y compras",
        paragraphs: [
          "Instalar las aplicaciones es gratis. Algunas tienen un límite gratuito, muestran anuncios o solo dan acceso a una parte; una compra única en la aplicación quita ese límite o los anuncios. Google Play muestra el precio antes de pagar. Google Play gestiona el pago; nosotros nunca vemos los datos de tu tarjeta.",
          "Una compra única no es una suscripción: pagas una sola vez. Pertenece a la cuenta de Google con la que pagaste y funciona en los dispositivos compatibles con esa cuenta.",
        ],
      },
      {
        title: "5. Derecho de desistimiento y reembolsos",
        paragraphs: [
          "Lo que compras en una aplicación es contenido digital que recibes en cuanto Google Play confirma el pago. En el Espacio Económico Europeo y el Reino Unido, las condiciones de Google Play establecen que lo aceptas al comprar y renuncias así al derecho de desistimiento de 14 días.",
          "Se aplica la garantía legal de conformidad. Si la aplicación o una compra no funciona como se describe o como cabe esperar razonablemente, puedes pedir que se corrija y, cuando la ley lo prevea, una rebaja del precio o la devolución del dinero.",
          "Puedes pedir un reembolso a Google Play según las reglas de Google. Si algo salió mal con una compra, también puedes escribirnos.",
        ],
      },
      {
        title: "6. Usar una aplicación con cuidado",
        paragraphs: [
          "Las aplicaciones están hechas para el ocio y la práctica. Presta atención a lo que pasa a tu alrededor, por ejemplo en la pista o en el tráfico. No confíes en una aplicación cuando un error pueda causar daños o pérdidas.",
        ],
      },
      {
        title: "7. Responsabilidad",
        paragraphs: [
          "Hacemos las aplicaciones con cuidado, pero no podemos prometer que no tengan errores o que estén siempre disponibles. En la medida en que la ley lo permita, no respondemos de daños indirectos, como el tiempo perdido.",
          "Esto no limita nuestra responsabilidad por dolo, culpa grave, muerte o daños personales, ni por incumplir nuestras obligaciones principales contigo. Nada en estas condiciones te quita los derechos que te da la ley como consumidor.",
        ],
      },
      {
        title: "8. Cambios en estas condiciones",
        paragraphs: [
          "Podemos actualizar estas condiciones, por ejemplo cuando una aplicación recibe nuevas funciones o cambia la ley. La nueva versión aparece entonces en esta página con una nueva fecha. Si no estás de acuerdo, puedes dejar de usar la aplicación. Tus derechos legales sobre lo que ya compraste siguen siendo los mismos.",
        ],
      },
      {
        title: "9. Ley aplicable y conflictos",
        paragraphs: [
          "Se aplica la ley belga. Si eres consumidor en otro país, conservas la protección de las normas de ese país que no se pueden excluir. Si hay un problema, escríbenos primero. Si no encontramos una solución, decide el tribunal que indique la ley; como consumidor, normalmente puedes acudir al tribunal de donde vives.",
        ],
      },
    ],
    apps: {
      title: "Más sobre cada aplicación",
      lead: "Estos puntos completan las condiciones anteriores.",
      items: [
        {
          name: "KrosCourt",
          points: [
            "Los primeros 5 partidos en el teléfono y los primeros 5 en el reloj son gratis. Se cuentan por dispositivo, no por cuenta de Google, y la cuenta puede pasar a un teléfono nuevo con tu copia de seguridad de Android. Un partido que terminas antes de tiempo también puede contar. Borrar los datos de la aplicación o reinstalarla no da derecho a nuevos partidos gratis.",
            "El teléfono y el reloj se desbloquean por separado, cada uno con su propia compra única. La del reloj se compra en la aplicación de tu teléfono.",
            "El teléfono y el reloj intercambian los datos del partido mediante los servicios de Google para Wear OS y la conexión entre los dos dispositivos.",
            "La aplicación te ayuda a llevar el marcador. Los jugadores y el árbitro, si lo hay, deciden el resultado real.",
          ],
        },
        { name: "KrosKaart", points: ["La aplicación es gratis y muestra anuncios de Google. Una compra única quita los anuncios."] },
        { name: "KrosWoord", points: ["El puzle del día es gratis, con anuncios de Google. La compra única KrosWoord Plus da acceso a los días anteriores y a puzles adicionales, y quita los anuncios."] },
        {
          name: "Theorie Trainer B",
          points: [
            "Una parte de las preguntas es gratis. Una compra única da acceso a todas.",
            "La aplicación trata del examen teórico de Flandes. No pertenece a las autoridades ni a un centro de examen. Las preguntas se han creado para esta aplicación a partir del código de circulación; no son preguntas oficiales de examen. El código de circulación prevalece siempre, y puede cambiar. Practicar con la aplicación no garantiza que apruebes.",
          ],
        },
        {
          name: "Te Gjyshi",
          points: [
            "Los puntos y el oro no tienen valor en dinero. El oro se consigue jugando, como regalo y con la rueda, y se cambia por otras mesas y otras cartas, que solo cambian el aspecto. El oro no se puede comprar, vender ni convertir en dinero.",
            "En el juego todo es gratis salvo una cosa: un dispositivo que está en el centro y es solo la mesa, mientras cada uno tiene sus cartas en su propio teléfono. La primera noche es gratis, hasta las cinco de la mañana. Después hace falta una compra única. Pesëqindësh no tiene esta mesa. La compra da también una alfombra más en el juego. Los vídeos con anuncios se mantienen.",
            "Si Te Gjyshi ya estaba en un dispositivo antes de la versión 1.4.0, la mesa sigue siendo gratis en ese dispositivo mientras el juego y sus datos permanezcan en él.",
            "Para jugar por internet hacen falta nuestros servidores. Tienen un límite diario y pueden no estar disponibles durante un tiempo. Los amigos también pueden jugar en su navegador; estas condiciones se aplican también ahí.",
            "En línea juegas con personas que no conoces. El ordenador ocupa los sitios libres, también los de quien se va. Cada turno tiene un límite de tiempo. Cuando se acaba, el juego pasa en tu lugar, juega una carta a su elección o le da una a otro jugador, y recibes dos penalizaciones. Cada turno que terminas por ti mismo quita una. Con cuatro penalizaciones quedas fuera: tras dos veces seguidas, o a la tercera si se te acaba el tiempo en uno de cada dos turnos. Quien queda fuera o se va antes del final ha perdido la partida y no puede volver a ella. Si se corta tu conexión, aún puedes volver durante poco tiempo. Quien no ha jugado por sí mismo ningún turno no gana. Si no llega nadie, juegas solo contra el ordenador.",
            "Desde la versión 2.0.2 ganas enseguida una partida en línea cuando no queda en ella ninguna otra persona. Para eso debes haber jugado una mano entera con la última persona que se fue o quedó fuera y no tener penalizaciones, y el servidor no debe tomaros por un mismo hogar a causa de vuestras direcciones IP. Si justo entonces tu conexión está cortada, tienes el tiempo de un turno para volver. En todos los demás casos la partida sigue contra el ordenador. Las tres primeras victorias de este tipo en un día dan cada una todo el oro de una victoria, las siguientes solo el oro de las manos. Una mano a la que llegas a la mitad no te da ni te quita puntos, salvo que alguien en la mesa tenga una versión anterior. En ningún caso puede hacerte ganar la partida. Pesëqindësh tiene reglas nuevas desde la versión 2.0.2. Durante un tiempo, las versiones anteriores todavía pueden jugarlo en línea, pero solo entre ellas, y en sus mesas no vale el resto de este párrafo.",
            "La rueda gira una vez más si ves un vídeo con un anuncio de Google. Es decisión tuya. No hay más anuncios en el juego.",
          ],
        },
      ],
    },
  },
};
