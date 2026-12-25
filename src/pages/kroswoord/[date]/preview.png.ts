// Builds /kroswoord/<date>/preview.png: what a chat shows with a shared link.
import type { APIRoute, GetStaticPaths } from "astro";
import { dayPaths, type Day } from "../../../kroswoord/days";
import { preview } from "../../../kroswoord/preview";

export const getStaticPaths = dayPaths satisfies GetStaticPaths;

interface Props {
  [key: string]: unknown;
  day: Day;
  number: number;
}

export const GET: APIRoute<Props> = async ({ props }) =>
  new Response(new Uint8Array(await preview(props.day, props.number)), { headers: { "Content-Type": "image/png" } });
