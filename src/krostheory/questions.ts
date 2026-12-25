// The questions that KrosTheory shares. tools/import-krostheory.mjs writes questions.json and the pictures from what the
// app exports. The page of a question says nothing about the answer: that stands on a page for each letter.
import type { ImageMetadata } from "astro";
import questions from "./questions.json";

export interface Question {
  /** Never changes and is never used for another question, because it stands in links that people keep. */
  id: string;
  /** The question as it stands under the picture. */
  short: string;
  /** The question for who does not see the picture. */
  full: string;
  answers: string[];
  /** Which of the answers is right. */
  right: number;
  explanation: string;
  /** The article of the highway code. */
  source: string;
}

export const LETTERS = ["a", "b", "c"] as const;

export const QUESTIONS: readonly Question[] = questions;

/** Has no factor in common with the number of questions, so that "one more" passes all of them and changes subject. */
const STRIDE = 17;

export function after(question: Question): Question {
  return QUESTIONS[(QUESTIONS.indexOf(question) + STRIDE) % QUESTIONS.length];
}

/** What a chat shows under the question: the three answers, and never which one is right, also not on their own pages. They
 *  have no letters, because the picture that comes with the link may have them in another order. */
export const descriptionOf = ({ answers }: Question) => answers.join(" · ");

export const pathOfQuestion = ({ id }: Question) => `/krostheory/${id}/`;

const pictures = import.meta.glob<ImageMetadata>("./pictures/*.webp", { eager: true, import: "default" });

function picture(name: string): ImageMetadata {
  const found = pictures[`./pictures/${name}.webp`];
  if (!found) throw new Error(`There is no picture ${name}`);
  return found;
}

export const situation = ({ id }: Question) => picture(id);
export const outcome = ({ id }: Question) => picture(`${id}-answer`);

/** The answers as a number and its unit when all of them are one, as the app shows them; or else null. */
export function numbersIn(answers: readonly string[]): { number: string; unit: string }[] | null {
  const parts = answers.map((answer) => /^(\d[\d.,]*) (\p{L}[\p{L} ]{1,11})$/u.exec(answer));
  if (!parts.every((part) => part !== null) || new Set(parts.map((part) => part[2])).size > 1) return null;
  return parts.map(([, number, unit]) => ({ number, unit }));
}
