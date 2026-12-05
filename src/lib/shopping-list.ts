import type { Recipe } from "./meal-recipe.ts";

const normalize = (text: string) => text.trim().replace(/\s+/gu, " ");

export function formatIngredient(ingredient: Recipe["ingredients"][number]): string {
  return `${normalize(ingredient.name)} — ${normalize(ingredient.quantity)} ${normalize(ingredient.unit)}`;
}

export function formatShoppingList(recipe: Recipe, selectedIndices: ReadonlySet<number>): string {
  const lines = recipe.ingredients.flatMap((ingredient, index) =>
    selectedIndices.has(index) ? [`- ${formatIngredient(ingredient)}`] : [],
  );
  return lines.length
    ? [`Lista zakupów: ${normalize(recipe.name)}`, `Liczba osób: ${recipe.people}`, "", ...lines].join("\n")
    : "";
}
