# Consistent Meal Flow — Plan Brief

> Full plan: `context/changes/consistent-meal-flow/plan.md`  
> Research: `context/changes/consistent-meal-flow/research.md`

## What & Why

Unify the family meal-planning journey from landing page to shopping list while keeping existing behavior. The family chooses the visual direction before implementation, rather than assuming pixel art improves usability.

## Starting Point

The working dashboard already implements criteria, proposals, recipes and shopping lists, but the landing and sign-in screens retain a different starter aesthetic. Existing automated tests do not establish mobile rendering or browser interaction behavior.

## Desired End State

The family can move through one coherent Polish interface, select missing ingredients and copy or share a readable list from a phone. Existing navigation, choices, authentication, failure handling and accessibility remain available.

## Key Decisions Made

| Decision | Choice | Why | Source |
| --- | --- | --- | --- |
| Visual direction | Compare warm/simple and subtle pixel accents with identical content; family chooses before implementation. | Visual preference is not yet established. | Research + Plan |
| UI architecture | Existing Astro, React sign-in, Tailwind and shared CSS; no new component library. | Fits the current implementation and avoids unnecessary migration. | Research |
| Scope | Preserve existing behavior; guided criteria and generation feedback are separate. | Keeps S-01 focused and protects established contracts. | Research + Roadmap |
| Device gate | Check real Android 15+ sharing over HTTPS before completion. | Browser simulation cannot establish system-menu behavior. | Plan |

## Scope

**In scope:** Visual comparison; landing, sign-in and dashboard states; accessible mobile controls; browser and real-device verification.

**Out of scope:** Guided criteria, completion sound and animation; new matching rules, account features, recipe functions or list persistence; UI framework migration.

## Architecture / Approach

Build lightweight comparable mockups, record family feedback, then apply the chosen treatment using existing tokens and native controls. Preserve the dashboard's state, DOM hooks, API behavior and dynamically created controls; verify the rendered flow and error paths with controlled responses and on a real phone.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Compare visual directions | Family-approved direction and recorded feedback. | Family review is required before implementation. |
| 2. Unify the working flow | Consistent landing, sign-in and dashboard. | Visual edits can break dynamic controls or accessibility. |
| 3. Verify the complete journey | Browser, family and Android copy/share checks. | Real device, HTTPS and a recipient must be available. |

**Prerequisites:** Local application and test setup; family availability; Android 15+ device and HTTPS environment for the final gate.  
**Estimated effort:** Three phases within the PRD's two-week, five-hours-per-week UI-change budget; a target, not a measured estimate.

## Open Risks & Assumptions

- The family may reject both directions; revise the mockups before Phase 2.
- Real device, family or test-environment access may delay completion; unavailable checks remain pending.
- Provider output, long content and browser permission behavior vary; use controlled error cases as well as a real-device walkthrough.

## Success Criteria (Summary)

- Family approves a coherent, readable phone experience across the full journey.
- Existing meal-flow behavior and error/return paths pass automated and browser checks.
- On Android 15+ over HTTPS, copied text can be pasted and the list can be shared or share cancelled without losing it.

## References

- `context/changes/consistent-meal-flow/external-research.md`
- `context/foundation/roadmap.md`
- `README.md`
