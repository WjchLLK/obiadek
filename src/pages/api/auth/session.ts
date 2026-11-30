import type { APIRoute } from "astro";

export const GET: APIRoute = ({ locals }) =>
  new Response(null, {
    status: locals.user ? 204 : 401,
    headers: { "Cache-Control": "no-store" },
  });
