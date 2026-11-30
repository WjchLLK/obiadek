import type { APIRoute } from "astro";
import { OPENROUTER_API_KEY, OPENROUTER_MODEL } from "astro:env/server";
import { handleMealRecipeRequest } from "@/lib/meal-recipe-request";
import { generateRecipe } from "@/lib/openrouter";

export const POST: APIRoute = ({ request, locals }) =>
  handleMealRecipeRequest(request, Boolean(locals.user), (name, criteria) =>
    generateRecipe(name, criteria, { apiKey: OPENROUTER_API_KEY, model: OPENROUTER_MODEL }),
  );
