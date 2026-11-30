import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRecipeRequest, recipeSchema, validateRecipeContent } from "../src/lib/meal-recipe.ts";
import { handleMealRecipeRequest } from "../src/lib/meal-recipe-request.ts";
import { GET as sessionStatus } from "../src/pages/api/auth/session.ts";

const ingredient = () => ({ name: "Ryż", quantity: "2", unit: "szklanki" });
const content = () => ({ ingredients: [ingredient()], steps: ["Ugotuj"] });
const form = () => {
  const f = new FormData();
  f.append("name", " Obiad ");
  f.append("people", "5");
  return f;
};
/** @param {FormData} f */
const request = (f, origin = "https://example.test") =>
  new Request("https://example.test/api/meal-recipe", { method: "POST", headers: { origin }, body: f });

void test("name and criteria validate cardinality and boundaries", () => {
  for (const n of ["x", "x".repeat(120)]) {
    const f = form();
    f.set("name", n);
    assert.equal(parseRecipeRequest(f).name, n);
  }
  for (const n of ["", "   ", "x".repeat(121)]) {
    const f = form();
    f.set("name", n);
    assert.throws(() => parseRecipeRequest(f));
  }
  const duplicate = form();
  duplicate.append("name", "x");
  assert.throws(() => parseRecipeRequest(duplicate));
  for (const people of ["1", "20"]) {
    const f = form();
    f.set("people", people);
    assert.equal(parseRecipeRequest(f).criteria.people, Number(people));
  }
  for (const people of ["0", "21"]) {
    const f = form();
    f.set("people", people);
    assert.throws(() => parseRecipeRequest(f));
  }
});

void test("recipe validates every text and list boundary and rejects extra fields", () => {
  for (const [field, max] of /** @type {Array<["name" | "quantity" | "unit", number]>} */ ([
    ["name", 120],
    ["quantity", 40],
    ["unit", 40],
  ])) {
    assert.equal(recipeSchema.properties.ingredients.items.properties[field].maxLength, max);
    for (const length of [1, max]) {
      const c = content();
      c.ingredients[0][field] = ` ${"x".repeat(length)} `;
      assert.equal(validateRecipeContent(c).ingredients[0][field].length, length);
    }
    for (const value of ["", "   ", "x".repeat(max + 1)]) {
      const c = content();
      c.ingredients[0][field] = value;
      assert.throws(() => validateRecipeContent(c));
    }
  }
  assert.equal(recipeSchema.properties.steps.items.maxLength, 1000);
  for (const length of [1, 1000]) {
    const c = content();
    c.steps = ["x".repeat(length)];
    assert.equal(validateRecipeContent(c).steps[0].length, length);
  }
  for (const s of ["", " ", "x".repeat(1001)]) {
    const c = content();
    c.steps = [s];
    assert.throws(() => validateRecipeContent(c));
  }
  for (const [
    field,
    max,
    value,
  ] of /** @type {Array<["ingredients" | "steps", number, ReturnType<typeof ingredient> | string]>} */ ([
    ["ingredients", 40, ingredient()],
    ["steps", 30, "step"],
  ])) {
    assert.equal(recipeSchema.properties[field].minItems, 1);
    assert.equal(recipeSchema.properties[field].maxItems, max);
    for (const length of [1, max]) {
      const c = { ...content(), [field]: Array.from({ length }, () => value) };
      assert.equal(validateRecipeContent(c)[field].length, length);
    }
    for (const length of [0, max + 1]) {
      const c = { ...content(), [field]: Array.from({ length }, () => value) };
      assert.throws(() => validateRecipeContent(c));
    }
  }
  assert.throws(() => validateRecipeContent({ ...content(), extra: true }));
  assert.throws(() => validateRecipeContent({ ...content(), ingredients: [{ ...ingredient(), extra: true }] }));
  assert.throws(() => validateRecipeContent({ ingredients: [ingredient()] }));
});

void test("request enforces authorization, origin, validation and binds identity to request", async () => {
  let calls = 0;
  /** @type {Parameters<typeof handleMealRecipeRequest>[2]} */
  const generate = (name, criteria) => {
    calls++;
    assert.equal(name, "Obiad");
    assert.equal(criteria.people, 5);
    assert.equal(criteria.meat, "chicken");
    return Promise.resolve({ ...content(), name: "forged", people: 99 });
  };
  assert.equal((await handleMealRecipeRequest(request(form()), false, generate)).status, 401);
  assert.equal((await handleMealRecipeRequest(request(form(), "https://evil.test"), true, generate)).status, 400);
  const bad = form();
  bad.append("other", "x");
  assert.equal((await handleMealRecipeRequest(request(bad), true, generate)).status, 400);
  assert.equal(calls, 0);
  const good = form();
  good.append("meat", "chicken");
  const response = await handleMealRecipeRequest(request(good), true, generate);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { recipe: { ...content(), name: "Obiad", people: 5 } });
  const failure = await handleMealRecipeRequest(request(form()), true, () => Promise.reject(new Error("secret")));
  assert.equal(failure.status, 503);
  assert.deepEqual(await failure.json(), { error: "service_unavailable" });
});

void test("session status distinguishes an authenticated user without caching", async () => {
  for (const [user, status] of [
    [null, 401],
    [{ id: "user" }, 204],
  ]) {
    const response = await sessionStatus({ locals: { user } });
    assert.equal(response.status, status);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(await response.text(), "");
  }
});
