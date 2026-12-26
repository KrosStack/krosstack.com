// Builds /krostheory/voorrang-001/preview.jpg: what a chat shows with the link to that question.
import type { APIRoute, GetStaticPaths } from "astro";
import { preview } from "../../../krostheory/preview";
import { QUESTIONS, type Question } from "../../../krostheory/questions";

export const getStaticPaths = (() => QUESTIONS.map((question) => ({ params: { id: question.id }, props: { question } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ question: Question }> = async ({ props }) => new Response(new Uint8Array(await preview(props.question)), { headers: { "Content-Type": "image/jpeg" } });
