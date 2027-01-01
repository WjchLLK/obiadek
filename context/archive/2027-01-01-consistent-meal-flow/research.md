---
date: 2027-01-01T13:49:04+01:00
researcher: OpenAI assistant
git_commit: 78e6deb5e231ab0e71299f3561066eb2a37b8f14
branch: wrarok/m2l4
repository: obiadek
topic: "Consistent meal flow: current UI, behavior, and preservation constraints"
tags: [research, codebase, meal-flow, accessibility]
status: complete
last_updated: 2027-01-01
last_updated_by: OpenAI assistant
---

# Research: consistent meal flow

## Research question

What does the current codebase provide for the S-01 consistent flow from landing page to shopping list, which existing behavior must be retained, and how does the external UI research fit the implementation?

## Summary

- The landing page and sign-in use a cosmic starter aesthetic and English copy, while the dashboard uses a light, Polish meal-planning UI (`src/pages/index.astro:1`, `src/components/Welcome.astro:5`, `src/pages/auth/signin.astro:8`, `src/pages/dashboard.astro:20`).
- The inspected dashboard already implements criteria, proposals, recipe, and shopping-list views, including error handling, focus movement, and return navigation. Styling changes must account for its direct DOM queries and dynamically created elements (`src/pages/dashboard.astro:38`, `src/pages/dashboard.astro:198`, `src/pages/dashboard.astro:387`).
- The existing shared stylesheet and Astro layout support the external research's low-dependency option; adopting a library or choosing a visual direction remains a decision, not an established requirement (`src/styles/global.css:1`, `src/layouts/Layout.astro:2`, `context/changes/consistent-meal-flow/external-research.md:5`).
- In the inspected tests and smoke script, request and formatting behavior are covered, but dashboard browser interaction and mobile rendering are not exercised (`tests/meal-proposals.test.mjs:1`, `tests/meal-recipe.test.mjs:1`, `tests/shopping-list.test.mjs:1`, `scripts/smoke.mjs:137`). No runtime or visual testing was performed for this research.

## Detailed findings

### Shared surface and visual conventions

- The root route renders `Welcome` inside `Layout` (`src/pages/index.astro:1`). `Welcome` contains a cosmic background, English starter copy and a sign-in link (`src/components/Welcome.astro:5`, `src/components/Welcome.astro:25`). Its top bar switches links according to `Astro.locals.user` and provides sign-out for a signed-in user (`src/components/Topbar.astro:2`).
- The sign-in route uses the same cosmic background and hydrates `SignInForm` with `client:load` (`src/pages/auth/signin.astro:8`). The form has email/password validation, password visibility control, server errors and a POST action (`src/components/auth/SignInForm.tsx:12`, `src/components/auth/SignInForm.tsx:36`).
- `Layout` imports global styles, sets the Polish document language and viewport, and renders configuration warning banners (`src/layouts/Layout.astro:2`, `src/layouts/Layout.astro:13`, `src/layouts/Layout.astro:22`). The stylesheet exposes semantic CSS color and radius variables (`src/styles/global.css:6`). Dashboard classes also contain explicit slate and emerald colors (`src/pages/dashboard.astro:20`). Changing tokens alone therefore would not unify those explicit styles; this is an inference from the inspected classes.
- A React button with variants exists (`src/components/ui/button.tsx:7`); the inspected dashboard uses native buttons (`src/pages/dashboard.astro:75`). In its declared variants the React button uses `h-8`, `h-9`, and `h-10`, so touch-target suitability should be assessed rather than assumed if reused (`src/components/ui/button.tsx:21`).

### Flow and state contracts

- Criteria fields use shared option values: four optional single-choice groups and two multi-choice groups; the people input is required and defaults to 5, with a displayed range of 1–20 (`src/pages/dashboard.astro:4`, `src/pages/dashboard.astro:38`, `src/lib/meal-proposals.ts:31`). The server validates choices and applies matching and cost rounding (`src/lib/meal-proposals.ts:31`, `src/lib/meal-proposals.ts:58`).
- The submit path posts `FormData`, exposes a loading message, renders proposal names, estimated costs and times, and handles empty results and failures (`src/pages/dashboard.astro:355`, `src/pages/dashboard.astro:387`). A saved result is available through the previous-results control when serialized current form entries equal the saved criteria; changing them hides that control (`src/pages/dashboard.astro:249`).
- Selecting a proposal requests a recipe; recipe content includes ingredients and ordered steps. The UI displays an AI-content warning and provides retry on failure (`src/pages/dashboard.astro:110`, `src/pages/dashboard.astro:274`, `src/pages/dashboard.astro:301`). Ingredient selections determine the shopping-list text; returning from the list to the recipe preserves those selections (`src/pages/dashboard.astro:313`, `src/pages/dashboard.astro:448`, `src/lib/shopping-list.ts:5`).
- In the inspected shopping view, sharing is hidden when `navigator.share` is unavailable; copy failure selects the text for manual copying, and share cancellation has its own status. Pending operations are guarded and both actions are disabled while one is in progress (`src/pages/dashboard.astro:239`, `src/pages/dashboard.astro:463`).
- The script relies on element IDs, `hidden` sections, focusable headings and polite live regions; generated proposal content uses DOM creation and `textContent` (`src/pages/dashboard.astro:90`, `src/pages/dashboard.astro:198`, `src/pages/dashboard.astro:387`). Returning from recipe aborts an active request and checks the session before returning to proposals; session expiry reveals a dedicated notice and hides the meal flow (`src/pages/dashboard.astro:263`, `src/pages/dashboard.astro:499`). Preserve these behaviors if markup or state ownership changes.

### Access and verification

- Middleware redirects unauthenticated requests under the dashboard prefix to sign-in (`src/middleware.ts:4`). Meal proposal and recipe handlers independently check authentication and origin before generation (`src/lib/meal-proposal-request.ts:4`, `src/lib/meal-recipe-request.ts:5`). A visual redesign need not change those contracts.
- The inspected Node tests cover criteria, request handling, recipe validation, and shopping-list formatting (`tests/meal-proposals.test.mjs:1`, `tests/meal-recipe.test.mjs:1`, `tests/shopping-list.test.mjs:1`). The local smoke script exercises authentication and dashboard access, not meal-flow browser interaction (`scripts/smoke.mjs:137`). The inspected `package.json` declares lint, build and smoke scripts but no test script (`package.json:5`).
- Planning should include actual mobile browser checks for layout, long content, keyboard focus, status and error paths, and clipboard/share behavior; the inspected test files and smoke script do not establish those properties. Android system sharing additionally needs a real-device check as described in `README.md`.

## Architecture insights

- Shared CSS and native Astro markup can support visual consistency without migrating the dashboard to React. React is already used for the sign-in form; this is a design option inferred from the current structure, not an implementation decision (`src/layouts/Layout.astro:2`, `src/pages/dashboard.astro:20`, `src/pages/auth/signin.astro:14`).
- Dynamic elements carry their own classes in the dashboard script, so a visual audit must include both static markup and generated proposal/ingredient controls (`src/pages/dashboard.astro:301`, `src/pages/dashboard.astro:387`).
- External research recommends existing Tailwind tokens and small shared components, with restrained pixel accents tested against a simpler alternative. This is a recommendation, not a family-approved style (`context/changes/consistent-meal-flow/external-research.md:5`).

## Historical context

Not separately investigated: this research relies on the current code and the active roadmap, not historical implementation claims. The working tree includes user changes; references describe inspected working-tree content, not necessarily the recorded commit.

## Related research

- `context/changes/consistent-meal-flow/external-research.md` — Exa-based comparison of Tailwind, shadcn/ui, daisyUI and visual directions, including accessibility references.
- `context/foundation/lessons.md` was not present when checked.

## Open questions and limits

- The family has not selected a visual direction; compare warm/simple and restrained pixel treatments on the same real flow (`context/foundation/roadmap.md`).
- Exact contrast, touch-target dimensions, mobile reflow and user acceptance were not measured. The external document's accessibility guidance should be checked against the implemented design.
- S-02 guided criteria and S-03 generation animation/sound remain separate roadmap slices; S-01 retains existing functionality without assuming those later interactions (`context/foundation/roadmap.md`).
