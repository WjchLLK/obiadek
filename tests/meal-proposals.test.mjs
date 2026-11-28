import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCriteria, selectProposals, validateCandidates } from "../src/lib/meal-proposals.ts";
import { handleMealProposalRequest } from "../src/lib/meal-proposal-request.ts";

/** @param {[string, string][]} entries */
function criteria(entries = []) {
  const form = new FormData();
  form.append("people", "5");
  for (const [key, value] of entries) form.append(key, value);
  return parseCriteria(form);
}
function candidate(name = "Obiad", costGrosz = 999) {
  return {
    name,
    costGrosz,
    minutes: 30,
    tags: {
      cuisine: ["polish"],
      meat: ["chicken"],
      carbohydrate: ["rice"],
      dishType: ["main"],
      temperature: ["hot"],
      preparation: ["baked"],
    },
  };
}

void test("criteria validate cardinality, values and people", () => {
  assert.throws(() =>
    criteria([
      ["meat", "chicken"],
      ["meat", "none"],
    ]),
  );
  assert.throws(() => criteria([["meat", "invalid"]]));
  assert.throws(() =>
    criteria([
      ["temperature", "hot"],
      ["temperature", "hot"],
    ]),
  );
  const form = new FormData();
  form.append("people", "21");
  assert.throws(() => parseCriteria(form));
});

void test("AND across categories, OR within multi-select, empty and invalid results", () => {
  const input = criteria([
    ["meat", "chicken"],
    ["temperature", "hot"],
    ["temperature", "cold"],
    ["preparation", "baked"],
  ]);
  assert.equal(validateCandidates({ candidates: [candidate()] }, input).length, 1);
  assert.throws(() => validateCandidates({ candidates: [candidate()] }, criteria([["meat", "none"]])));
  assert.deepEqual(validateCandidates({ candidates: [] }, input), []);
  const invalid = candidate();
  invalid.tags.meat = ["unknown"];
  assert.throws(() => validateCandidates({ candidates: [candidate(), invalid] }, input));
});

void test("rejects contradictory absence and ingredient tags", () => {
  for (const category of /** @type {const} */ (["meat", "carbohydrate"])) {
    const item = candidate();
    item.tags[category].push("none");
    assert.throws(() => validateCandidates({ candidates: [item] }, criteria([[category, "none"]])));
  }
});

void test("deduplicates names and rounds costs with a maximum of three", () => {
  const values = [
    candidate("A", 999),
    candidate("a", 1000),
    candidate("B", 1000),
    candidate("C", 1001),
    candidate("D", 1250),
  ];
  const valid = validateCandidates({ candidates: values }, criteria());
  assert.equal(valid.length, 4);
  assert.deepEqual(
    selectProposals(valid, () => 0).map((v) => v.costZl),
    [10, 10, 15],
  );
  assert.equal(selectProposals([candidate("D", 1250)], () => 0)[0].costZl, 15);
  assert.throws(() => validateCandidates({ candidates: Array.from({ length: 11 }, () => candidate()) }, criteria()));
});

void test("request authentication and origin are enforced before generating", async () => {
  let invoked = false;
  const generate = () => {
    invoked = true;
    return Promise.resolve([]);
  };
  const request = () =>
    new Request("https://example.com/api/meal-proposals", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
  assert.equal((await handleMealProposalRequest(request(), false, generate)).status, 401);
  assert.equal((await handleMealProposalRequest(request(), true, generate)).status, 400);
  assert.equal(invoked, false);
});
