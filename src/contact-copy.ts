// The form's texts, shared by the page and by the generated contact.php.
export const FORM = {
  name: "Name",
  email: "E-mail",
  message: "Message",
  send: "Send message",
  sending: "Sending",
  sent: "Your message is sent.",
  invalid: "Fill in your name, e-mail and message.",
  unverified: "The message was not sent. Send it by e-mail instead:",
  failed: "The message was not sent. Send it by e-mail instead:",
  back: "Back to the website",
} as const;

export const LIMITS = { name: 120, email: 200, message: 5000 } as const;
