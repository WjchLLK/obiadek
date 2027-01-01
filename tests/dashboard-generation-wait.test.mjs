import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { setTimeout } from "node:timers/promises";
import { Window } from "happy-dom";
import ts from "typescript";
import { initCriteriaWizard } from "../src/lib/criteria-wizard.ts";
import { formatIngredient, formatShoppingList } from "../src/lib/shopping-list.ts";

const source = readFileSync(new URL("../src/pages/dashboard.astro", import.meta.url), "utf8");
const markup = source
  .slice(source.indexOf("<main "), source.indexOf("</main>") + 7)
  .replace(
    /^ {8}\{single\.map[\s\S]*?^ {8}\)\)\}/m,
    '<section data-criteria-step><h2 tabindex="-1">Kuchnia</h2><select name="cuisine"><option value="">Bez preferencji</option></select></section>',
  )
  .replace(/^ {8}\{multiple\.map[\s\S]*?^ {8}\)\)\}/m, "");
const script = source
  .slice(source.indexOf("<script>") + 8, source.indexOf("</script>"))
  .replace(/^\s*import .*;\s*$/gm, "");
const js = ts.transpile(script, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS });

/** @param {"available" | "missing" | "rejected" | "broken"} [audioMode] */
function setup(audioMode = "available") {
  const window = new Window({ url: "http://localhost:4321/dashboard" });
  window.document.body.innerHTML = markup;
  let sounds = 0;
  let closed = 0;
  class FakeAudioContext {
    state = audioMode === "rejected" ? "suspended" : "running";
    currentTime = 0;
    destination = {};
    resume() {
      return Promise.reject(new Error("Audio denied"));
    }
    close() {
      closed++;
      return Promise.resolve();
    }
    createOscillator() {
      if (audioMode === "broken") throw new Error("Audio unavailable");
      return {
        frequency: { value: 0 },
        connect() {
          return this;
        },
        start() {
          sounds++;
        },
        stop() {
          return this;
        },
      };
    }
    createGain() {
      return {
        gain: {
          setValueAtTime() {
            return this;
          },
          exponentialRampToValueAtTime() {
            return this;
          },
        },
        connect() {
          return this;
        },
      };
    }
  }
  Object.defineProperty(window, "AudioContext", { value: audioMode === "missing" ? undefined : FakeAudioContext });
  /** @type {{url: string, options: {signal?: AbortSignal}, resolve: (value: ReturnType<typeof response>) => void, reject: (error: Error) => void}[]} */
  const requests = [];
  /** @param {string} url @param {{signal?: AbortSignal}} options */
  const fetch = (url, options) => new Promise((resolve, reject) => requests.push({ url, options, resolve, reject }));
  runInNewContext(js, {
    document: window.document,
    window,
    navigator: window.navigator,
    fetch,
    FormData: window.FormData,
    AbortController,
    DOMException,
    initCriteriaWizard,
    formatIngredient,
    formatShoppingList,
  });
  /** @param {string} selector */
  const element = (selector) =>
    /** @type {HTMLElement} */ (/** @type {unknown} */ (window.document.querySelector(selector)));
  /** @param {string} selector */
  const click = (selector) => {
    element(selector).click();
  };
  const submit = () => {
    /** @type {HTMLFormElement} */ (element("#criteria-form")).requestSubmit();
  };
  return { window, requests, element, click, submit, soundCount: () => sounds, closeCount: () => closed };
}

/** @param {number} status @param {object} [data] */
const response = (status, data = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(data),
});
const proposals = { proposals: [{ name: "Zupa", costZl: 15, minutes: 20 }] };
const recipe = { recipe: { name: "Zupa", people: 5, ingredients: [], steps: ["Gotuj"] } };
const tick = () => setTimeout(0);

/** @param {ReturnType<typeof setup>} app */
async function openRecipe(app) {
  app.submit();
  app.requests[0].resolve(response(200, proposals));
  await tick();
  assert.equal(app.element("#proposal-wait").hidden, true);
  assert.equal(app.element("#results").hidden, false);
  app.click("#proposal-list button");
}

void test("proposal pending and success preserve the request and status", async () => {
  const app = setup();
  app.submit();
  assert.equal(app.element("#proposal-wait").hidden, false);
  assert.match(app.element("#message").textContent, /Szukamy/);
  assert.equal(app.requests.length, 1);
  app.requests[0].resolve(response(200, proposals));
  await tick();
  assert.equal(app.element("#proposal-wait").hidden, true);
  assert.equal(app.element("#results").hidden, false);
  assert.equal(app.window.document.activeElement.id, "results-heading");
  assert.equal(app.soundCount(), 1);
});

void test("empty results and proposal errors stop waiting without losing messages", async () => {
  for (const kind of ["empty", "400", "401", "network"]) {
    const app = setup();
    app.submit();
    if (kind === "network") app.requests[0].reject(new Error("offline"));
    else app.requests[0].resolve(response(kind === "empty" ? 200 : Number(kind), { proposals: [] }));
    await tick();
    assert.equal(app.element("#proposal-wait").hidden, true, kind);
    if (kind === "401") assert.equal(app.element("#session-expired").hidden, false);
    else {
      const expected = {
        empty: "Nie wygenerowano propozycji dla tych kryteriów. Spróbuj je zmienić.",
        400: "Sprawdź podane kryteria.",
        network: "Usługa jest teraz niedostępna. Spróbuj ponownie.",
      };
      assert.equal(app.element("#message").textContent, expected[kind], kind);
    }
    assert.equal(app.soundCount(), kind === "empty" ? 1 : 0, kind);
  }
});

void test("sound follows the setting at completion during either request", async () => {
  const app = setup();
  assert.equal(app.element("#sound-toggle").getAttribute("aria-pressed"), "true");
  app.submit();
  app.click("#sound-toggle");
  app.requests[0].resolve(response(200, proposals));
  await tick();
  assert.equal(app.soundCount(), 0);
  assert.equal(app.element("#results").hidden, false);
  app.click("#proposal-list button");
  app.click("#sound-toggle");
  app.requests[1].resolve(response(200, recipe));
  await tick();
  assert.equal(app.soundCount(), 1);
  assert.equal(app.element("#recipe-content").hidden, false);
  app.window.dispatchEvent(new app.window.Event("pagehide"));
  assert.equal(app.closeCount(), 1);
});

void test("muting while a recipe is pending suppresses its completion signal", async () => {
  const app = setup();
  await openRecipe(app);
  app.click("#sound-toggle");
  app.requests[1].resolve(response(200, recipe));
  await tick();
  assert.equal(app.soundCount(), 1);
  assert.equal(app.element("#recipe-content").hidden, false);
});

void test("unavailable or rejected audio does not block visible results", async () => {
  for (const mode of ["missing", "rejected", "broken"]) {
    const app = setup(/** @type {"missing" | "rejected" | "broken"} */ (mode));
    await openRecipe(app);
    assert.equal(app.element("#message").textContent, "", mode);
    app.requests[1].resolve(response(200, recipe));
    await tick();
    assert.equal(app.soundCount(), 0, mode);
    assert.equal(app.element("#recipe-content").hidden, false, mode);
    assert.equal(app.element("#recipe-status").textContent, "", mode);
    assert.equal(app.element("#retry-recipe").hidden, true, mode);
  }
});

void test("recipe error and retry show waiting and preserve error until retry", async () => {
  const app = setup();
  await openRecipe(app);
  assert.equal(app.element("#recipe-wait").hidden, false);
  assert.match(app.element("#recipe-status").textContent, /Przygotowujemy/);
  app.requests[1].resolve(response(503));
  await tick();
  assert.equal(app.element("#recipe-wait").hidden, true);
  assert.match(app.element("#recipe-status").textContent, /Nie udało/);
  assert.equal(app.soundCount(), 1);
  app.click("#retry-recipe");
  assert.equal(app.element("#recipe-wait").hidden, false);
  app.requests[2].resolve(response(200, recipe));
  await tick();
  assert.equal(app.element("#recipe-wait").hidden, true);
  assert.equal(app.element("#recipe-content").hidden, false);
  assert.equal(app.soundCount(), 2);
});

void test("recipe session expiration ends waiting and displays the session screen", async () => {
  const app = setup();
  await openRecipe(app);
  app.requests[1].resolve(response(401));
  await tick();
  assert.equal(app.element("#recipe-wait").hidden, true);
  assert.equal(app.element("#session-expired").hidden, false);
  assert.equal(app.window.document.activeElement.id, "session-heading");
  assert.equal(app.soundCount(), 1);
});

void test("cancellation and stale recipe response do not hide a later wait", async () => {
  const app = setup();
  await openRecipe(app);
  app.click("#back-to-results");
  assert.equal(app.requests[1].options.signal?.aborted, true);
  assert.equal(app.element("#recipe-wait").hidden, true);
  app.requests[2].resolve(response(200));
  await tick();
  app.click("#proposal-list button");
  assert.equal(app.element("#recipe-wait").hidden, false);
  app.requests[1].resolve(response(200, recipe));
  await tick();
  assert.equal(app.element("#recipe-wait").hidden, false);
  assert.equal(app.soundCount(), 1);
  app.requests[3].resolve(response(200, recipe));
  await tick();
  assert.equal(app.element("#recipe-wait").hidden, true);
  assert.equal(app.element("#recipe-content").hidden, false);
  assert.equal(app.soundCount(), 2);
});
