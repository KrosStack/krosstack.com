// Everything that the page says about a hand in one language.
import { answersIn } from "./answer.ts";
import { namesIn } from "./names.ts";
import { situationIn } from "./situation.ts";
import type { Language } from "./texts.ts";

export function wordsIn(language: Language) {
  const names = namesIn(language);
  return { ...names, ...situationIn(names), ...answersIn(names) };
}
