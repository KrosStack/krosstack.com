// The business's legal and contact details: the only place they are written down.
export const SITE = {
  name: "KrosStack",
  url: "https://krosstack.com",
  owner: "Xhuliano Tatazi",
  street: "Kardinaal Mercierstraat 12",
  locality: "3290 Diest",
  country: "Belgium",
  email: "xhuliano.tatazi@krosstack.com",
  // Sender address of form e-mails; mail is delivered best when it is on the hosted domain.
  formSender: "website@krosstack.com",
  vat: "BE 1045.749.971",
  headline: "Every layer of your software.",
  // The line under the title, and the page's description for search engines.
  description: "Software development, publishing, hosting and IT consultancy in Diest, Belgium.",
} as const;

// Asks search engines not to list the site. Set to false when it goes online.
export const IS_DRAFT = true;

export const mailHref = `mailto:${SITE.email}`;
