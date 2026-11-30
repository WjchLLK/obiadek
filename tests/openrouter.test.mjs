import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCriteria } from "../src/lib/meal-proposals.ts";
import { generateProposals, generateRecipe } from "../src/lib/openrouter.ts";

const form = new FormData();
form.append("people", "5");
const criteria = parseCriteria(form);
const config = { apiKey: "test-key", model: "test-model" };
/** @param {string} content */
const reply = (content, finish_reason = "stop") =>
  new Response(JSON.stringify({ choices: [{ finish_reason, message: { content } }] }), { status: 200 });

void test("sends structured request and returns controlled response", async () => {
  /** @type {typeof globalThis.fetch} */
  const fetch = (url, init) => {
    assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
    if (typeof init?.body !== "string") throw new Error("Expected a JSON request");
    assert.match(init.body, /"require_parameters":true/);
    assert.match(init.body, /"strict":true/);
    if (init.body.includes('"uniqueItems"')) {
      return Promise.resolve(new Response("Unsupported schema keyword", { status: 400 }));
    }
    return Promise.resolve(
      reply(
        JSON.stringify({
          candidates: [
            {
              name: "Obiad",
              costGrosz: 1001,
              minutes: 30,
              tags: {
                cuisine: ["polish"],
                meat: ["none"],
                carbohydrate: ["rice"],
                dishType: ["main"],
                temperature: ["hot"],
                preparation: ["cooked"],
              },
            },
          ],
        }),
      ),
    );
  };
  assert.deepEqual(await generateProposals(criteria, { ...config, fetch }), [
    { name: "Obiad", costZl: 15, minutes: 30 },
  ]);
});

void test("empty response is distinct from provider and response errors", async () => {
  assert.deepEqual(
    await generateProposals(criteria, { ...config, fetch: () => Promise.resolve(reply('{"candidates":[]}')) }),
    [],
  );
  for (const fetch of [
    () => Promise.resolve(new Response("error", { status: 500 })),
    () => Promise.resolve(reply("not json")),
    () => Promise.resolve(reply('{"candidates":[]}', "length")),
    () => Promise.reject(new Error("network")),
  ]) {
    await assert.rejects(generateProposals(criteria, { ...config, fetch }), { message: "Service unavailable" });
  }
  await assert.rejects(generateProposals(criteria, { ...config, apiKey: "" }));
});

void test("timeout aborts the provider request", async () => {
  /** @type {typeof globalThis.fetch} */
  const fetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => {
        reject(new Error("aborted"));
      });
    });
  await assert.rejects(generateProposals(criteria, { ...config, fetch, timeoutMs: 5 }), {
    message: "Service unavailable",
  });
});

void test("recipe provider sends strict schema and validates response and errors", async () => {
  const recipe = { ingredients: [{ name: " Ryż ", quantity: "2", unit: "szklanki" }], steps: [" Ugotuj "] };
  /** @type {typeof globalThis.fetch} */
  const fetch = (_url, init) => {
    if (typeof init?.body !== "string") throw new Error("Expected a JSON request");
    /** @type {unknown} */
    const parsed = JSON.parse(init.body);
    const body =
      /** @type {{ response_format: { json_schema: { strict: boolean, schema: { properties: { ingredients: { maxItems: number } } } } }, messages: { content: string }[] }} */ (
        parsed
      );
    assert.equal(body.response_format.json_schema.strict, true);
    assert.equal(body.response_format.json_schema.schema.properties.ingredients.maxItems, 40);
    assert.deepEqual(JSON.parse(body.messages[1].content), { name: "Obiad", criteria });
    return Promise.resolve(reply(JSON.stringify(recipe)));
  };
  assert.deepEqual(await generateRecipe("Obiad", criteria, { ...config, fetch }), {
    ingredients: [{ name: "Ryż", quantity: "2", unit: "szklanki" }],
    steps: ["Ugotuj"],
  });
  for (const fetch of [
    () => Promise.resolve(new Response("secret", { status: 500 })),
    () => Promise.resolve(reply("not json")),
    () => Promise.resolve(reply(JSON.stringify(recipe), "length")),
    () => Promise.resolve(reply('{"ingredients":[],"steps":[]}')),
    () =>
      Promise.resolve(
        new Response(
          JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: "{}", refusal: "no" } }] }),
        ),
      ),
    () => Promise.reject(new Error("network")),
  ])
    await assert.rejects(generateRecipe("Obiad", criteria, { ...config, fetch }), { message: "Service unavailable" });
  await assert.rejects(generateRecipe("Obiad", criteria, { ...config, apiKey: "" }), {
    message: "Service unavailable",
  });
  await assert.rejects(
    generateRecipe("Obiad", criteria, {
      ...config,
      timeoutMs: 5,
      fetch: (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new Error("timeout"));
          });
        }),
    }),
    { message: "Service unavailable" },
  );
});
