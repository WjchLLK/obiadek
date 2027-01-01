# Consistent Meal Flow Implementation Plan

## Overview

Unify the existing journey from landing page to shopping list without changing its capabilities. Compare two visual directions with the family before applying one, then verify the actual mobile journey and its failure states.

## Current State Analysis

The landing and sign-in screens retain a cosmic starter design and English copy; the dashboard already provides the Polish criteria-to-shopping-list flow. Its static markup and script-created controls both carry presentation classes, and its behavior depends on element IDs, hidden sections, focus targets and live regions (`research.md`, `src/components/Welcome.astro:5`, `src/pages/dashboard.astro:20`, `src/pages/dashboard.astro:198`). Global tokens are available in `src/styles/global.css:6`; tokens alone do not replace explicit dashboard colors. The existing Node tests cover backend and formatting behavior, not end-to-end mobile rendering.

## Desired End State

A family member can sign in, request proposals, choose a recipe, select ingredients and copy or share a readable list using one coherent Polish interface. The family has chosen the visual treatment after comparing the same content; the functional and accessibility contracts below remain intact and are checked in a browser and on Android.

### Key Discoveries

- Criteria consist of four optional single-choice and two multi-choice groups, with 1–20 people and a default of five (`src/pages/dashboard.astro:4`, `src/lib/meal-proposals.ts:31`).
- Return navigation, saved results, request cancellation, session expiry, focus and live status are existing contracts (`src/pages/dashboard.astro:239`, `src/pages/dashboard.astro:263`).
- Sharing and copying include unavailable, pending, failure and cancellation states; ingredient selection survives return from the shopping list (`src/pages/dashboard.astro:313`, `src/pages/dashboard.astro:448`).
- External research recommends existing Tailwind tokens and small shared patterns over a new component library; pixel treatment requires family validation (`external-research.md`).

## What We're NOT Doing

- Step-by-step criteria selection, generation animations or completion sound: S-02 and S-03 are separate slices.
- New criteria, matching rules, account model, recipe features, list persistence, API contracts or provider changes.
- Full pixel typography, a dashboard rewrite into React, or a new component library solely for this redesign.

## Implementation Approach

Compare lightweight, non-production mockups with identical Polish criteria, recipe and shopping-list content at phone width. Record the family's preferred direction and any readability adjustments before visual implementation; if neither works, revise and compare again. Use existing Astro markup, React sign-in island, Tailwind and shared CSS tokens to apply the chosen direction. Preserve behavior and use native controls and semantic HTML; style dynamic content as well as static pages. Manual family acceptance and real-device sharing are explicit gates, not inferred from automated tests.

## Phase 1: Compare visual directions

### Overview

Make the visual decision with the family before implementation.

### Changes Required:

#### 1. Comparison and decision record

**File**: `context/changes/consistent-meal-flow/visual-decision.md`

**Intent**: Present a warm/simple version and a version with restrained pixel accents; use the same realistic criteria, recipe and shopping-list content, scale and viewport in both. Record the chosen direction and specific readability feedback, retaining or linking the comparison artifacts so the implementer can apply the decision.

**Contract**: The family reviews both on a phone-sized display; ordinary readable text is used for dense content. Revise if neither is acceptable. No production interaction or matching behavior changes in this phase.

### Success Criteria:

#### Manual Verification:

- Family compares both directions on the same criteria, recipe and shopping-list content and the recorded decision identifies the preferred direction and adjustments.

**Implementation Note**: Pause for family confirmation before Phase 2; do not infer a preference from the research.

## Phase 2: Unify the working flow

### Overview

Apply the chosen visual direction across the existing journey without changing its state or service contracts.

### Changes Required:

#### 1. Shared visual foundation and entry pages

**Files**: `src/styles/global.css`, `src/layouts/Layout.astro`, `src/components/Welcome.astro`, `src/components/Topbar.astro`, `src/pages/index.astro`

**Intent**: Establish consistent color, typography, spacing, focus and surface patterns; replace starter promotional content with concise Polish meal-planning copy and coherent entry actions.

**Contract**: Preserve configuration warnings, Polish document language, viewport and authenticated versus unauthenticated navigation, including sign-out; use existing semantic tokens where appropriate.

#### 2. Sign-in surface

**Files**: `src/pages/auth/signin.astro`, `src/components/auth/SignInForm.tsx`, `src/components/auth/FormField.tsx`, `src/components/auth/PasswordToggle.tsx`, `src/components/auth/SubmitButton.tsx`, `src/components/auth/ServerError.tsx`

**Intent**: Match the chosen direction and make form labels, validation and status understandable in Polish.

**Contract**: Preserve the POST action, credential validation, server-error handling, password visibility, accessible labels and pending behavior; do not expose secrets.

#### 3. Dashboard and generated controls

**File**: `src/pages/dashboard.astro`

**Intent**: Apply the same design to criteria, proposals, recipe, ingredient selection, shopping list and all loading, empty, error and expired-session states, including script-generated cards and controls.

**Contract**: Preserve form names/values, all selection rules, 1–20 people, serialized saved-criteria comparison, API payloads, response rendering via safe text, return navigation, selection persistence, abort/session handling, focus targets, live regions, and clipboard/share fallback and pending guards. Preserve IDs and hidden-state hooks unless every dependent script reference is migrated together.

### Success Criteria:

#### Automated Verification:

- Existing meal and shopping behavior tests pass: `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`.
- Project static checks pass: `npm run lint` and `npx astro check`.

#### Manual Verification:

- At phone width, landing, sign-in and every dashboard state visually follow the chosen family-approved treatment; normal text has at least 4.5:1 contrast, keyboard focus is visible and frequent touch targets aim for 44–48 CSS pixels.
- Browser walkthrough confirms navigation, login validation, criteria, proposals, recipe, selected ingredients and return paths still work without horizontal scrolling at narrow width and enlarged text.

**Implementation Note**: Verify the changed surface in a browser; pause for manual confirmation before Phase 3.

## Phase 3: Verify the complete journey

### Overview

Exercise the integrated flow and its failure paths, including real Android system sharing.

### Changes Required:

#### 1. Browser and device verification

**Files**: `src/pages/dashboard.astro`, affected visual files from Phase 2, and existing relevant tests if an actual regression requires a fix.

**Intent**: Verify behavior through the rendered application, repair any regressions at their source, and rerun checks after the final fix. Use controlled responses for unusual provider and device API states without production secrets.

**Contract**: Retain the selected visual direction and existing functional contracts; no temporary verification scaffolding remains in production. Android acceptance requires HTTPS, Android 15+ and a real recipient; an unavailable device is a pending manual gate, not a pass.

### Success Criteria:

#### Automated Verification:

- Existing meal and shopping behavior tests pass after the last fix: `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`.
- Project static checks pass after the last fix: `npm run lint` and `npx astro check`.

#### Manual Verification:

- Browser checks cover loading, empty and failed proposals, recipe failure and retry, expired session, in-flight return/abort, saved-result visibility after criteria changes, and keyboard focus and status announcements.
- Browser checks cover no selected ingredients, selection and return preservation, copy success and denial/manual selection, share unavailable, success, failure and cancellation, and pending-action guards.
- On Android 15+ over HTTPS, complete the flow, paste copied text into another app, share to a real recipient, and cancel a subsequent share without losing the list; recipe and list remain readable without horizontal scrolling.
- Family confirms the final journey is coherent and usable on a phone; record findings and resolve regressions before completion.

**Implementation Note**: Record actual browser/device conditions and outcomes; do not mark a device or family gate complete without human confirmation.

## Testing Strategy

### Unit Tests

Run the existing deterministic tests listed above; add targeted tests only for newly introduced edge cases or a demonstrated consumer-visible regression.

### Integration Tests

Use the rendered application with controlled provider and clipboard/share responses for the states listed in Phase 3; verify authentication and session handling as well as navigation. Existing smoke tests cover auth rather than the meal journey.

### Manual Testing Steps

1. Compare both mockups with the family at phone width and record the choice.
2. Traverse the full browser flow, including keyboard, enlarged text, errors and return paths.
3. Repeat copy, share and cancellation on a real Android 15+ device over HTTPS and obtain family feedback.

## Performance Considerations

Avoid adding a UI framework, extra hydration or heavy decorative assets; preserve responsive interaction and existing request behavior. Check perceived usability during the phone walkthrough; no measured baseline is available.

## Migration Notes

No data, schema, API or access migration is planned. Replace obsolete starter styling only where no remaining surface uses it; preserve unrelated user changes.

## References

- `context/changes/consistent-meal-flow/research.md`
- `context/changes/consistent-meal-flow/external-research.md`
- `context/foundation/roadmap.md` — S-01, S-02 and S-03
- `README.md` — local setup, deterministic tests and real-device sharing prerequisites

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Compare visual directions

#### Manual

- [x] 1.1 Family compares both directions on the same criteria, recipe and shopping-list content and the recorded decision identifies the preferred direction and adjustments.

### Phase 2: Unify the working flow

#### Automated

- [x] 2.1 Existing meal and shopping behavior tests pass: `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`. — 32f673f
- [x] 2.2 Project static checks pass: `npm run lint` and `npx astro check`. — 32f673f

#### Manual

- [x] 2.3 At phone width, landing, sign-in and every dashboard state visually follow the chosen family-approved treatment; normal text has at least 4.5:1 contrast, keyboard focus is visible and frequent touch targets aim for 44–48 CSS pixels. — 32f673f
- [x] 2.4 Browser walkthrough confirms navigation, login validation, criteria, proposals, recipe, selected ingredients and return paths still work without horizontal scrolling at narrow width and enlarged text. — 32f673f

### Phase 3: Verify the complete journey

#### Automated

- [x] 3.1 Existing meal and shopping behavior tests pass after the last fix: `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`.
- [x] 3.2 Project static checks pass after the last fix: `npm run lint` and `npx astro check`.

#### Manual

- [x] 3.3 Browser checks cover loading, empty and failed proposals, recipe failure and retry, expired session, in-flight return/abort, saved-result visibility after criteria changes, and keyboard focus and status announcements.
- [x] 3.4 Browser checks cover no selected ingredients, selection and return preservation, copy success and denial/manual selection, share unavailable, success, failure and cancellation, and pending-action guards.
- [x] 3.5 On Android 15+ over HTTPS, complete the flow, paste copied text into another app, share to a real recipient, and cancel a subsequent share without losing the list; recipe and list remain readable without horizontal scrolling.
- [x] 3.6 Family confirms the final journey is coherent and usable on a phone; record findings and resolve regressions before completion.
