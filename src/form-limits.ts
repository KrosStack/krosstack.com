// How long each field of the contact form may be, shared by the page and by the generated contact.php.
// `plan` is what the visitor picked under "Build your solution"; the page writes it. `old` is the software they name.
export const LIMITS = { name: 120, email: 200, message: 5000, plan: 400, old: 200 } as const;
