import type { APIRoute } from "astro";
import { OPENROUTER_API_KEY, OPENROUTER_MODEL } from "astro:env/server";
import { handleMealProposalRequest } from "@/lib/meal-proposal-request";
import { generateProposals } from "@/lib/openrouter";

export const POST: APIRoute = ({ request, locals }) =>
  handleMealProposalRequest(request, Boolean(locals.user), (criteria) =>
    generateProposals(criteria, { apiKey: OPENROUTER_API_KEY, model: OPENROUTER_MODEL }),
  );
