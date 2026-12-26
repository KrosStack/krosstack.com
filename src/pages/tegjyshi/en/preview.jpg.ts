// What a chat shows with the page that opens today's hand.
import type { APIRoute } from "astro";
import { homePreview } from "../../../tegjyshi/preview";

export const GET: APIRoute = async () => new Response(new Uint8Array(await homePreview("en")), { headers: { "Content-Type": "image/jpeg" } });
