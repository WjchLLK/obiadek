import { test } from "node:test";
import assert from "node:assert/strict";
import { formatIngredient, formatShoppingList } from "../src/lib/shopping-list.ts";

void test("formats selected ingredients in recipe order without mutation", () => {
  const recipe = {
    name: "Ryż z warzywami",
    people: 5,
    ingredients: [
      { name: "Ryż", quantity: "2", unit: "szklanki" },
      { name: "Ryż", quantity: "½", unit: "kg" },
      { name: "Marchew", quantity: "1,5", unit: "szt." },
    ],
    steps: ["Gotuj"],
  };
  const original = structuredClone(recipe);
  assert.equal(formatShoppingList(recipe, new Set()), "");
  assert.equal(
    formatShoppingList(recipe, new Set([0])),
    "Lista zakupów: Ryż z warzywami\nLiczba osób: 5\n\n- Ryż — 2 szklanki",
  );
  assert.equal(
    formatShoppingList(recipe, new Set([1])),
    "Lista zakupów: Ryż z warzywami\nLiczba osób: 5\n\n- Ryż — ½ kg",
  );
  const selected = new Set([2, 1, 0]);
  assert.equal(
    formatShoppingList(recipe, selected),
    "Lista zakupów: Ryż z warzywami\nLiczba osób: 5\n\n- Ryż — 2 szklanki\n- Ryż — ½ kg\n- Marchew — 1,5 szt.",
  );
  assert.deepEqual(recipe, original);
  assert.deepEqual([...selected], [2, 1, 0]);
  assert.equal(formatIngredient(recipe.ingredients[0]), "Ryż — 2 szklanki");
});

void test("formats forty long ingredients and normalizes whitespace for one and twenty people", () => {
  const ingredient = { name: `${"ż".repeat(118)}\ną`, quantity: `${"1".repeat(38)}\t½`, unit: `${"s".repeat(38)}\nz` };
  const label = `${"ż".repeat(118)} ą — ${"1".repeat(38)} ½ ${"s".repeat(38)} z`;
  const recipe = {
    name: "  Danie\n\t z żółcią  ",
    people: 1,
    ingredients: Array.from({ length: 40 }, () => ({ ...ingredient })),
    steps: ["Gotuj"],
  };
  const indices = new Set(Array.from({ length: 40 }, (_, i) => 39 - i));
  assert.equal(formatIngredient(ingredient), label);
  assert.equal(
    formatShoppingList(recipe, indices),
    `Lista zakupów: Danie z żółcią\nLiczba osób: 1\n\n${Array(40).fill(`- ${label}`).join("\n")}`,
  );
  recipe.people = 20;
  assert.equal(
    formatShoppingList(recipe, new Set([39])),
    `Lista zakupów: Danie z żółcią\nLiczba osób: 20\n\n- ${label}`,
  );
});
