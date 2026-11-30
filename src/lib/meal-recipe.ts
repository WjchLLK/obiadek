import { parseCriteria } from "./meal-proposals.ts";
import type { Criteria } from "./meal-proposals.ts";

export interface RecipeContent {
  ingredients: { name: string; quantity: string; unit: string }[];
  steps: string[];
}
export interface Recipe extends RecipeContent {
  name: string;
  people: number;
}

export function parseRecipeRequest(form: FormData): { name: string; criteria: Criteria } {
  const names = form.getAll("name");
  if (names.length !== 1 || typeof names[0] !== "string") throw new Error("Invalid request");
  const name = names[0].trim();
  if (!name || name.length > 120) throw new Error("Invalid request");
  form.delete("name");
  return { name, criteria: parseCriteria(form) };
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text(value: unknown, max: number): string {
  if (typeof value !== "string") throw new Error("Invalid response");
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) throw new Error("Invalid response");
  return trimmed;
}
export function validateRecipeContent(value: unknown): RecipeContent {
  if (
    !object(value) ||
    Object.keys(value).length !== 2 ||
    !Array.isArray(value.ingredients) ||
    value.ingredients.length < 1 ||
    value.ingredients.length > 40 ||
    !Array.isArray(value.steps) ||
    value.steps.length < 1 ||
    value.steps.length > 30
  )
    throw new Error("Invalid response");
  return {
    ingredients: (value.ingredients as unknown[]).map((ingredient) => {
      if (!object(ingredient) || Object.keys(ingredient).length !== 3) throw new Error("Invalid response");
      return {
        name: text(ingredient.name, 120),
        quantity: text(ingredient.quantity, 40),
        unit: text(ingredient.unit, 40),
      };
    }),
    steps: (value.steps as unknown[]).map((step) => text(step, 1000)),
  };
}

export const recipeSchema = {
  type: "object",
  additionalProperties: false,
  required: ["ingredients", "steps"],
  properties: {
    ingredients: {
      type: "array",
      minItems: 1,
      maxItems: 40,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "quantity", "unit"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 120 },
          quantity: { type: "string", minLength: 1, maxLength: 40 },
          unit: { type: "string", minLength: 1, maxLength: 40 },
        },
      },
    },
    steps: { type: "array", minItems: 1, maxItems: 30, items: { type: "string", minLength: 1, maxLength: 1000 } },
  },
};
