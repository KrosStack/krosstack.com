// Copies the questions that KrosTheory shares into src/krostheory/. The app's own code writes them, with one picture of
// the situation and one of how it ends, into a folder that this takes: node tools/import-krostheory.mjs <folder>
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const target = fileURLToPath(new URL("../src/krostheory/", import.meta.url));
const pictures = join(target, "pictures");
const [folder] = process.argv.slice(2);
if (!folder) throw new Error("Give the folder with questions.json and the pictures");

const questions = JSON.parse(readFileSync(join(folder, "questions.json"), "utf8")).map(({ id, short, full, answers, right, explanation, source }) => {
  if (!/^[a-z]+-\d{3}$/.test(id) || answers.length !== 3 || !answers[right]) throw new Error(`This question is not whole: ${id}`);
  return { id, short, full, answers, right, explanation, source };
});

// People keep the links to a question, so its page stays.
const gone = JSON.parse(readFileSync(join(target, "questions.json"), "utf8")).filter(({ id }) => !questions.some((question) => question.id === id));
if (gone.length) throw new Error(`These questions have a page and are not in the export: ${gone.map(({ id }) => id).join(", ")}`);

// All of them first, so that an export with a picture missing changes nothing here.
const files = [];
for (const { id } of questions) {
  for (const name of [id, `${id}-answer`]) {
    files.push([`${name}.webp`, await sharp(join(folder, `${name}.png`)).webp({ lossless: true, effort: 6 }).toBuffer()]);
  }
}
rmSync(pictures, { recursive: true, force: true });
mkdirSync(pictures, { recursive: true });
for (const [name, picture] of files) writeFileSync(join(pictures, name), picture);
writeFileSync(join(target, "questions.json"), `${JSON.stringify(questions, null, 2)}\n`);
console.log(`${questions.length} questions`);
