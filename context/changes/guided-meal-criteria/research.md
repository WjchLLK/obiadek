---
date: 2027-01-01T13:19:55+01:00
researcher: OpenAI assistant
git_commit: 78e6deb5e231ab0e71299f3561066eb2a37b8f14
branch: wrarok/m2l4
repository: obiadek
topic: "Compatibility of native Astro and Stepperize with guided meal criteria"
tags: [research, criteria, astro, stepperize]
status: complete
last_updated: 2027-01-01
last_updated_by: OpenAI assistant
---

# Research: Guided meal criteria implementation options

## Research question

Are native Astro + TypeScript and Stepperize compatible with the current codebase and the guided criteria outcome in the roadmap?

## Summary

**Native Astro + TypeScript is compatible with the current implementation and is the recommended starting point.** The current criteria form and its client-side workflow already use Astro markup and TypeScript (`src/pages/dashboard.astro:32`, `src/pages/dashboard.astro:205`). This avoids a new React ownership boundary, but navigation, focus, announcements and accessible controls remain application responsibilities.

**A React Stepperize island is architecturally plausible, but its compatibility is conditional, not verified end to end.** Astro already enables React and an existing sign-in page hydrates a React component (`astro.config.mjs:4`, `astro.config.mjs:12`, `src/pages/auth/signin.astro:14`). Stepperize is not declared or locked in the inspected `package.json` and `package-lock.json`; the selected package version, peer dependencies, hydration and Cloudflare build remain to be verified. Existing documentation explicitly records that its version match was not confirmed (`context/changes/guided-meal-criteria/context7-documentation.md:3`).

The recommendation is based on the current dashboard, not a decision to bypass the roadmap: S-02 depends on S-01, which is marked ready rather than done. Reassess after S-01 changes the interface (`context/foundation/roadmap.md:42`, `context/foundation/roadmap.md:43`).

## Detailed findings

### Existing UI and workflow

The page renders `people`, four single-select categories and two multiple-select categories in a single form. People defaults to 5 and has required bounds 1–20 (`src/pages/dashboard.astro:5`, `src/pages/dashboard.astro:11`, `src/pages/dashboard.astro:37`). The stepper must permit optional choices to be skipped, navigation back and quick proposal submission with icons and labels, without changing matching rules (`context/foundation/roadmap.md:76`).

On submit, the page creates `FormData` before disabling the form controls and sends it to the proposals endpoint. On success it saves that data, hides the form and displays results; recipe generation copies the saved entries (`src/pages/dashboard.astro:285`, `src/pages/dashboard.astro:355`, `src/pages/dashboard.astro:379`, `src/pages/dashboard.astro:409`). Returning to criteria unhides the existing form; the previous-results button is based on an ordered comparison of current and saved `FormData` entries (`src/pages/dashboard.astro:270`, `src/pages/dashboard.astro:526`). Moving controls into a React island therefore needs a clear owner for form state, disabling, submission and return navigation; direct page-script DOM mutations competing with React would be fragile. That is an integration inference, not an observed failure.

Keeping panels mounted and hiding them can preserve their form controls; if controls are unmounted or disabled, their entries will not be available to the existing `new FormData(form)` path without explicit state/serialization. Required people validation must remain reachable on a quick-submit path even when its step is hidden. These are integration risks to verify, not guarantees supplied by either option.

### Server contract and regressions

The parser permits exactly one `people` string in the integer range 1–20; it rejects unknown form keys. Cuisine, meat, carbohydrate and dish type accept at most one value; temperature and preparation accept repeated distinct valid values. Empty or absent single selections become `null`, and absent multiple selections become empty arrays (`src/lib/meal-proposals.ts:11`, `src/lib/meal-proposals.ts:39`). Any new named stepper controls must not accidentally appear as unsupported request keys.

For candidate matching, selected categories are combined with AND; multiple selections within a category are combined with OR (`src/lib/meal-proposals.ts:107`). The request handler checks authentication and origin, parses the form and maps validation and generation failures to responses (`src/lib/meal-proposal-request.ts:4`). An empty provider candidate array returns an empty result, whereas a nonempty array with no matching candidates throws (`src/lib/meal-proposals.ts:124`); preserve the distinction rather than assuming both paths currently show the empty-result message.

Existing Node tests exercise parser examples, matching, selection, and request authentication/origin (`tests/meal-proposals.test.mjs:29`, `tests/meal-proposals.test.mjs:48`, `tests/meal-proposals.test.mjs:90`). They do not establish browser wizard navigation, focus or hydration behavior. No tests or builds were run for this static research.

### Option comparison

- **Native Astro + TypeScript:** fits the existing page script, DOM and `FormData` contract; no new stepper package is needed. Application code must implement and verify step navigation, state retention, accessible focus and announcements, and quick-path validation. Existing Context7 notes describe Astro's client script support (`context/changes/guided-meal-criteria/context7-documentation.md:8`).
- **React Stepperize:** React integration and a `client:load` island already exist, but the criteria form and downstream flow are currently page-script-owned. Stepperize requires a dependency and a defined island-to-flow interface; it does not replace form field state and validation. Its documented linear navigation can restrict jumps, and documented `goTo`/`prev` skip validation; choose and verify the actual policy and validate required fields for quick submission (`context/changes/guided-meal-criteria/context7-documentation.md:36`, `context/changes/guided-meal-criteria/context7-documentation.md:59`, `context/changes/guided-meal-criteria/context7-documentation.md:78`). The notes do not prove the selected version's API, accessible behavior or deployment compatibility.

## Code references

- `src/pages/dashboard.astro:37` — criteria controls.
- `src/pages/dashboard.astro:270` — previous-result comparison.
- `src/pages/dashboard.astro:355` — proposal submission and transitions.
- `src/lib/meal-proposals.ts:39` — parsing and cardinality.
- `src/lib/meal-proposals.ts:107` — matching predicate.
- `astro.config.mjs:12` and `src/pages/auth/signin.astro:14` — existing React integration and island.

## Historical context and related research

The roadmap identifies S-01 as the prerequisite for S-02 and records the visual direction as an open question (`context/foundation/roadmap.md:63`, `context/foundation/roadmap.md:76`, `context/foundation/roadmap.md:110`). The related external comparison recommends native for the existing Astro form and conditional reassessment for a React form; its compatibility assessment explicitly excludes installation and deployment verification (`context/changes/guided-meal-criteria/external-research.md:9`, `context/changes/guided-meal-criteria/external-research.md:13`). Detailed library notes are in `context/changes/guided-meal-criteria/context7-documentation.md`.

## Open questions and verification handoff

- What interface and component ownership will S-01 leave for the criteria screen? Reassess the choice after that prerequisite.
- If choosing Stepperize, pin a version and verify its peer requirements and documented navigation/accessibility APIs, an Astro island hydration prototype and the actual Cloudflare production build.
- For either option, exercise quick submission, people validation, skip/back retention, repeated multi-select serialization, return from results and recipe continuity. Verify mobile layout, keyboard focus, screen-reader announcements and Polish labels. These behaviors are requirements or verification targets, not established by this static review.
