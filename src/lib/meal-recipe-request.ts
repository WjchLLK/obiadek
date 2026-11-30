import { parseRecipeRequest } from "./meal-recipe.ts";
import type { RecipeContent } from "./meal-recipe.ts";
import type { Criteria } from "./meal-proposals.ts";

export async function handleMealRecipeRequest(
  request: Request,
  authenticated: boolean,
  generate: (name: string, criteria: Criteria) => Promise<RecipeContent>,
): Promise<Response> {
  if (!authenticated) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "validation_error" }, { status: 400 });
  let input: { name: string; criteria: Criteria };
  try {
    input = parseRecipeRequest(await request.formData());
  } catch {
    return Response.json({ error: "validation_error" }, { status: 400 });
  }
  try {
    const content = await generate(input.name, input.criteria);
    return Response.json({ recipe: { ...content, name: input.name, people: input.criteria.people } });
  } catch {
    return Response.json({ error: "service_unavailable" }, { status: 503 });
  }
}
