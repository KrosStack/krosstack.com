// The business's legal and contact details: the only place they are written down. What the page says in words is
// in src/texts, once per language.
export const SITE = {
  name: "KrosStack",
  url: "https://krosstack.com",
  owner: "Xhuliano Tatazi",
  street: "Kardinaal Mercierstraat 12",
  postalCode: "3290",
  city: "Diest",
  countryCode: "BE",
  email: "xhuliano.tatazi@krosstack.com",
  // Sender address of form e-mails; mail is delivered best when it is on the hosted domain.
  formSender: "website@krosstack.com",
  // Names the DNS record that holds the public key of the form's signature: <this>._domainkey.krosstack.com.
  formSignature: "website",
  // The business's own accounts, then the owner's.
  instagram: "https://www.instagram.com/krosstack/",
  github: "https://github.com/KrosStack",
  ownerLinkedin: "https://www.linkedin.com/in/xtatazi/",
  ownerGithub: "https://github.com/xhuliano98",
  vat: "BE 1045.749.971",
} as const;

// While true, the page asks search engines not to list the site.
export const IS_DRAFT = false;

export const mailHref = `mailto:${SITE.email}`;
