import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCriteria } from "../src/lib/meal-proposals.ts";
import { generateProposals } from "../src/lib/openrouter.ts";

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
