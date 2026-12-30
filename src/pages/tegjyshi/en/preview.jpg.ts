// What a chat shows with the app's own page.
import type { APIRoute } from "astro";
import { homePreview } from "../../../tegjyshi/preview";

export const GET: APIRoute = async () => new Response(new Uint8Array(await homePreview("en")), { headers: { "Content-Type": "image/jpeg" } });
