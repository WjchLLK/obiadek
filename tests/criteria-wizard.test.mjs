import { test } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { initCriteriaWizard } from "../src/lib/criteria-wizard.ts";

function setup() {
  const window = new Window();
  const document = /** @type {Document} */ (/** @type {unknown} */ (window.document));
  document.body.innerHTML = `<form novalidate>
    <input id="people" name="people" type="number" value="5"><p id="people-error" role="alert"></p>
    <p id="criteria-progress"></p>
    <section data-criteria-step><h2 tabindex="-1">Kuchnia</h2><select name="cuisine"><option value="">Bez preferencji</option><option value="polish">Polska</option></select></section>
    <section data-criteria-step hidden><h2 tabindex="-1">Mięso</h2><select name="meat"><option value="">Bez preferencji</option><option value="chicken">Kurczak</option></select></section>
    <section data-criteria-step hidden><h2 tabindex="-1">Temperatura</h2><input type="checkbox" name="temperature" value="hot"><input type="checkbox" name="temperature" value="cold"></section>
    <button id="criteria-back" type="button">Wstecz</button><button id="criteria-skip" type="button">Pomiń</button><button id="criteria-next" type="button">Dalej</button><button id="criteria-reset" type="button">Zacznij od nowa</button><button type="submit">Szukaj</button>
  </form>`;
  const form = /** @type {HTMLFormElement} */ (/** @type {unknown} */ (document.querySelector("form")));
  let changes = 0;
  const wizard = initCriteriaWizard(form, () => {
    changes++;
  });
  /** @type {Array<Array<[string, FormDataEntryValue]>>} */
  const requests = [];
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    requests.push(Array.from(new window.FormData(/** @type {never} */ (form)).entries()));
  });
  /** @param {string} selector */
  const click = (selector) => {
    /** @type {HTMLButtonElement} */ (document.querySelector(selector)).click();
  };
  return { document, form, wizard, requests, click, changeCount: () => changes };
}

void test("quick submission sends only current successful controls", () => {
  const { form, requests } = setup();
  form.requestSubmit();
  assert.deepEqual(requests[0], [
    ["people", "5"],
    ["cuisine", ""],
    ["meat", ""],
  ]);
});

void test("back and next retain choices and quick submit serializes repeated values", () => {
  const { document, form, requests, click } = setup();
  /** @type {HTMLSelectElement} */ (/** @type {unknown} */ (document.querySelector('[name="cuisine"]'))).value =
    "polish";
  click("#criteria-next");
  /** @type {HTMLSelectElement} */ (/** @type {unknown} */ (document.querySelector('[name="meat"]'))).value = "chicken";
  click("#criteria-next");
  for (const checkbox of document.querySelectorAll('[name="temperature"]')) {
    /** @type {HTMLInputElement} */ (/** @type {unknown} */ (checkbox)).checked = true;
  }
  click("#criteria-back");
  click("#criteria-back");
  assert.equal(document.activeElement?.textContent, "Kuchnia");
  assert.equal(document.querySelectorAll("[data-criteria-step]:not([hidden])").length, 1);
  assert.equal(document.querySelector("[data-criteria-step]:not([hidden]) h2")?.textContent, "Kuchnia");
  form.requestSubmit();
  assert.deepEqual(requests[0], [
    ["people", "5"],
    ["cuisine", "polish"],
    ["meat", "chicken"],
    ["temperature", "hot"],
    ["temperature", "cold"],
  ]);
  assert.equal(document.activeElement?.textContent, "Kuchnia");
});

void test("skip clears only the current selection, including multiple selections on the final step", () => {
  const { document, form, requests, click, changeCount } = setup();
  const cuisine = /** @type {HTMLSelectElement} */ (document.querySelector('[name="cuisine"]'));
  const meat = /** @type {HTMLSelectElement} */ (document.querySelector('[name="meat"]'));
  cuisine.value = "polish";
  click("#criteria-next");
  meat.value = "chicken";
  click("#criteria-skip");
  for (const checkbox of document.querySelectorAll('[name="temperature"]')) {
    /** @type {HTMLInputElement} */ (checkbox).checked = true;
  }
  assert.equal(/** @type {HTMLButtonElement} */ (document.querySelector("#criteria-next")).hidden, true);
  assert.equal(document.querySelector("#criteria-skip")?.textContent, "Wyczyść wybór");
  click("#criteria-skip");
  form.requestSubmit();
  assert.deepEqual(requests[0], [
    ["people", "5"],
    ["cuisine", "polish"],
    ["meat", ""],
  ]);
  assert.equal(changeCount(), 2);
});

void test("reset restores defaults, clears errors and returns to the first step", () => {
  const { document, form, requests, click, changeCount } = setup();
  const people = /** @type {HTMLInputElement} */ (document.querySelector("#people"));
  /** @type {HTMLSelectElement} */ (document.querySelector('[name="cuisine"]')).value = "polish";
  click("#criteria-next");
  /** @type {HTMLSelectElement} */ (document.querySelector('[name="meat"]')).value = "chicken";
  people.value = "21";
  form.requestSubmit();
  click("#criteria-reset");
  assert.equal(people.value, "5");
  assert.equal(people.hasAttribute("aria-invalid"), false);
  assert.equal(document.querySelector("#people-error")?.textContent, "");
  assert.match(document.querySelector("#criteria-progress")?.textContent ?? "", /Krok 1/);
  assert.equal(document.activeElement?.textContent, "Kuchnia");
  assert.equal(changeCount(), 1);
  form.requestSubmit();
  assert.deepEqual(requests[0], [
    ["people", "5"],
    ["cuisine", ""],
    ["meat", ""],
  ]);
});

void test("invalid people prevent requests and focus the visible field", () => {
  const { document, form, requests } = setup();
  const people = /** @type {HTMLInputElement} */ (/** @type {unknown} */ (document.querySelector("#people")));
  for (const value of ["0", "21", "", "1.5"]) {
    people.value = value;
    form.requestSubmit();
    assert.equal(requests.length, 0);
    assert.equal(document.activeElement, people);
    assert.equal(people.getAttribute("aria-invalid"), "true");
    assert.match(document.querySelector("#people-error")?.textContent ?? "", /1 do 20/);
  }
});

void test("pending request blocks repeat submission and navigation", () => {
  const { document, form, wizard, requests, click } = setup();
  wizard.setPending(true);
  click("#criteria-next");
  click("#criteria-reset");
  click("#criteria-skip");
  form.requestSubmit();
  assert.equal(requests.length, 0);
  assert.match(document.querySelector("#criteria-progress")?.textContent ?? "", /Krok 1/);
  wizard.setPending(false);
  form.requestSubmit();
  assert.equal(requests.length, 1);
});
