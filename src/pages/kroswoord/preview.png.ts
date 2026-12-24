// Builds /kroswoord/preview.png: what a chat shows with krosstack.com/kroswoord/.
import type { APIRoute } from "astro";
import { signPreview } from "../../kroswoord/preview";

export const GET: APIRoute = async () => new Response(new Uint8Array(await signPreview()), { headers: { "Content-Type": "image/png" } });
