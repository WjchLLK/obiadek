# Guided Meal Criteria Implementation Plan

## Overview

Replace the single-screen criteria selection with a guided, mobile-friendly flow using native Astro and TypeScript. Preserve the existing proposal, recipe and shopping-list behavior and the server's criteria contract.

## Current State Analysis

The existing dashboard renders the people field and criteria as one form and serializes it with `FormData` (`src/pages/dashboard.astro:37`, `src/pages/dashboard.astro:355`). Successful criteria are saved and reused for recipe generation; returning from results reveals the same form, and previous results are offered only when the ordered form entries match the saved criteria (`src/pages/dashboard.astro:270`, `src/pages/dashboard.astro:285`, `src/pages/dashboard.astro:526`).

`parseCriteria` defines the accepted fields, cardinalities and people range (`src/lib/meal-proposals.ts:39`); matching combines categories with AND and selections inside each multiple-choice category with OR (`src/lib/meal-proposals.ts:107`). The research documents these contracts and risks in `context/changes/guided-meal-criteria/research.md`.

S-01 `consistent-meal-flow` is a roadmap prerequisite and is currently marked ready, not done (`context/foundation/roadmap.md:42`). **Do not begin implementation until S-01 is complete.** Reconcile file paths and integration points with the resulting interface; if its contracts materially differ, revise this plan before implementing rather than overwriting that work.

## Desired End State

On a phone, the user enters the number of people and can move through optional criteria with labeled icons, skip steps, return to earlier choices or submit quickly. Quick submission uses all current selections, including choices made previously. Results, empty and error responses, recipe generation and return navigation retain their existing behavior.

### Key Discoveries:

- Native form state is used both for the proposal request and the comparison with previous results (`src/pages/dashboard.astro:270`, `src/pages/dashboard.astro:355`).
- People must be exactly one integer string from 1 through 20; four categories are single-select and two are multi-select (`src/lib/meal-proposals.ts:11`, `src/lib/meal-proposals.ts:39`).
- An empty candidate array and a nonempty array containing no matches follow different server paths; this change does not alter that distinction (`src/lib/meal-proposals.ts:124`).

## What We're NOT Doing

- Adding Stepperize, migrating the flow to React, or adding new criteria.
- Changing authentication, matching, API response behavior, recipes, shopping lists or persistent storage.
- Implementing the separate generation-wait and sound slice S-03.
- Defining or replacing the visual system that S-01 establishes.

## Implementation Approach

Keep one native form and its existing request boundary. Present optional category controls as sequential steps in the existing order, with accessible labels and icons, previous/next and skip controls, and a quick-submit action. Keep people visible and validatable when submitting from any step. Preserve selected controls and their existing names and values across navigation; skipping a step does not clear an existing choice. Use the S-01 visual system and retain existing session, result and recipe transitions.

## Critical Implementation Details

Construct `FormData` before disabling controls as the existing submission does. Hidden step panels must retain successful form controls so selected values are serialized; step-navigation buttons must not introduce unexpected named fields or submit unintentionally. Validate people on quick submission and direct focus to the visible invalid field; do not rely on browser validation of a hidden required control.

## Phase 1: Guided criteria and existing flow integration

### Overview

Deliver the complete wizard and preserve the existing criteria-to-proposal-to-recipe flow in one verifiable increment, after S-01.

### Changes Required:

#### 1. Dashboard criteria interface and navigation

**File**: `src/pages/dashboard.astro` (or its S-01 successor)

**Intent**: Present people and each optional category as a guided flow with visible step names and icons, using the established post-S-01 styling. Make forward, back, skip and quick-submit actions understandable and operable by touch and keyboard.

**Contract**: Keep `people` visible throughout criteria selection; use the existing category order, labels, field names, options, selection cardinalities and default people value. Only the active optional panel is visible; backward and skip navigation preserve chosen values. Quick submission submits the current choices and does not clear them. Navigation controls do not submit or contribute unexpected form keys. Provide accessible names, a visible indication of the active step, logical focus on step changes and announced validation errors; decorative icons are hidden from assistive technology.

#### 2. Proposal and return-flow integration

**File**: `src/pages/dashboard.astro` (or its S-01 successor)

**Intent**: Connect wizard submission and navigation to the existing proposal, result, recipe and session handling without losing criteria.

**Contract**: Preserve native `FormData` keys, values and repeated multi-select entries; validate people as required in the range 1–20 before submitting from any step. Prevent duplicate requests while pending. Retain the saved criteria for recipes and existing previous-results equality behavior; returning to criteria restores current selections, and returning to previous results is available under the existing equality rule. Preserve existing error, empty result and expired-session paths.

#### 3. Focused regression verification

**Files**: `tests/meal-proposals.test.mjs`, `tests/meal-recipe.test.mjs`, and a focused wizard test file if needed.

**Intent**: Cover the wizard's state and serialization edge cases without replacing existing server-contract tests or depending on live AI responses.

**Contract**: Automated coverage must check back/skip retention, immediate submission with no optional choices, quick submission after existing choices, repeated multi-select values and invalid people values including 0 and 21. Use controlled responses for any browser integration checks; do not assert incidental markup. Keep proposal and recipe contract tests intact.

### Success Criteria:

#### Automated Verification:

- Focused wizard edge-case tests pass, including skip/back retention, both quick-submit cases, multi-select serialization and invalid people values.
- Existing proposal and recipe tests pass: `node --test tests/meal-proposals.test.mjs tests/meal-recipe.test.mjs`.
- Project static checks pass: `npm run lint` and `npx astro check`.

#### Manual Verification:

- On a phone-sized viewport, move forward, skip and go back; chosen single and multiple values remain selected, labels and icons are readable, and no horizontal scrolling is needed.
- Submit immediately with no optional criteria; then select criteria and quick-submit, verifying those choices are sent and results can return to unchanged criteria and previous results.
- With people set to 0 or 21, quick submission shows an accessible error and focuses the visible people field without sending a proposal request.
- Using keyboard and a screen reader, verify step indication, focus, control names and error announcements; verify touch targets on Android 15+ when available.
- With controlled responses, verify empty, error and expired-session paths and select a proposal to confirm the recipe receives the same criteria; return through the existing flow.

**Implementation Note**: After automated verification, pause for human confirmation of the manual checks before marking the phase complete.

## Testing Strategy

### Unit Tests:

Cover navigation and retained values where separated into testable logic, plus existing parser and recipe contracts. Use explicit boundary cases for people and distinct repeated multi-select entries.

### Integration Tests:

Exercise rendered form serialization and downstream request continuity with controlled proposal and recipe responses. Verify unchanged selection enables the prior-results path, while a changed selection does not.

### Manual Testing Steps:

Use the phase's mobile, accessibility, error and end-to-end checks; record device/browser and any unavailable assistive-technology coverage.

## Performance Considerations

The guided flow is local client-side interaction and adds no new network requests. Preserve one proposal request per submission and avoid adding a framework or stepper dependency.

## Migration Notes

No data migration is planned. The change replaces the current criteria presentation after S-01; rollback is a normal application deployment rollback. Existing in-page selections remain transient, as before.

## References

- Research: `context/changes/guided-meal-criteria/research.md`
- Roadmap prerequisite and outcome: `context/foundation/roadmap.md:63`, `context/foundation/roadmap.md:76`
- Form and existing flow: `src/pages/dashboard.astro:37`, `src/pages/dashboard.astro:355`
- Criteria validation and matching: `src/lib/meal-proposals.ts:39`, `src/lib/meal-proposals.ts:107`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: Guided criteria and existing flow integration

#### Automated

- [x] 1.1 Focused wizard edge-case tests pass, including skip/back retention, both quick-submit cases, multi-select serialization and invalid people values. — 4fd1a45
- [x] 1.2 Existing proposal and recipe tests pass: `node --test tests/meal-proposals.test.mjs tests/meal-recipe.test.mjs`. — 4fd1a45
- [x] 1.3 Project static checks pass: `npm run lint` and `npx astro check`. — 4fd1a45

#### Manual

- [x] 1.4 On a phone-sized viewport, move forward, skip and go back; chosen single and multiple values remain selected, labels and icons are readable, and no horizontal scrolling is needed. — 4fd1a45
- [x] 1.5 Submit immediately with no optional criteria; then select criteria and quick-submit, verifying those choices are sent and results can return to unchanged criteria and previous results. — 4fd1a45
- [x] 1.6 With people set to 0 or 21, quick submission shows an accessible error and focuses the visible people field without sending a proposal request. — 4fd1a45
- [x] 1.7 Using keyboard and a screen reader, verify step indication, focus, control names and error announcements; verify touch targets on Android 15+ when available. — 4fd1a45
- [x] 1.8 With controlled responses, verify empty, error and expired-session paths and select a proposal to confirm the recipe receives the same criteria; return through the existing flow. — 4fd1a45
