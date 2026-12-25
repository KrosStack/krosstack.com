// What a chat shows with a shared hand.
import type { APIRoute, GetStaticPaths } from "astro";
import { handPaths, type Hand } from "../../../../tegjyshi/hands";
import { preview } from "../../../../tegjyshi/preview";

export const getStaticPaths = handPaths satisfies GetStaticPaths;

interface Props {
  [key: string]: unknown;
  hand: Hand;
}

export const GET: APIRoute<Props> = async ({ props }) => new Response(new Uint8Array(await preview(props.hand, "en")), { headers: { "Content-Type": "image/jpeg" } });
