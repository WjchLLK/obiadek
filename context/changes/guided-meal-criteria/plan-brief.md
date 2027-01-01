# Guided Meal Criteria — Plan Brief

> Full plan: `context/changes/guided-meal-criteria/plan.md`  
> Research: `context/changes/guided-meal-criteria/research.md`

## What & Why

Guide the family through meal criteria step by step while retaining a quick route to proposals. The flow must remain simple on a phone without changing matching rules or downstream features.

## Starting Point

The dashboard has a single native form, with client-side TypeScript submitting `FormData`. Saved criteria support recipe requests and returning to previous proposals. Roadmap prerequisite S-01 is not yet complete.

## Desired End State

People remains visible while users navigate optional, icon-labeled steps, skip or return without losing choices, or submit quickly. Quick submission uses all current selections, including criteria selected earlier. Existing results, recipes, shopping lists and return paths remain available.

## Key Decisions Made

| Decision | Choice | Why | Source |
| --- | --- | --- | --- |
| Implementation | Native Astro + TypeScript | Fits the current form and avoids a new React ownership boundary. | User choice; research |
| Quick submission | Keep all current selections | Avoids silently discarding an earlier preference. | User choice |
| Delivery | One end-to-end phase | Delivers a usable flow with integration verified together. | User choice |
| Ordering | Complete S-01 first | The roadmap lists it as a prerequisite and its UI may change integration points. | Roadmap; research |
| Criteria contract | Preserve existing fields, cardinalities and matching | Guided navigation must not alter meal selection. | Roadmap; research |

## Scope

**In scope:** guided criteria navigation, icons and labels, validation, accessibility, submission and return-flow integration, and focused regression checks.

**Out of scope:** Stepperize or React migration, new criteria, matching changes, account changes, recipe or shopping-list features, and S-03 waiting animations or sound.

## Architecture / Approach

Keep a native form and page-level TypeScript, adapting to S-01's final interface. Retain the successful controls and existing `FormData` request contract across hidden steps. Keep people visible for validation and preserve current selections when skipping or going back.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Guided criteria and existing flow integration | Complete wizard through results and recipe continuity. | Hidden controls or validation could change the submitted criteria. |

**Prerequisites:** Complete S-01; reconcile its resulting interface and contracts with this plan before implementation.  
**Estimated effort:** One implementation phase; duration not estimated.

## Open Risks & Assumptions

- S-01 can change the dashboard's structure or visual system; material contract changes require a plan revision.
- Browser, screen-reader and Android behavior must be checked; existing Node tests do not establish accessibility or rendered wizard behavior.

## Success Criteria (Summary)

- Users navigate and skip optional criteria or submit immediately without losing current selections.
- Invalid people values are rejected accessibly; valid criteria preserve existing proposal and recipe behavior.
- Mobile, keyboard, screen-reader and controlled error/return scenarios are verified.

## References

- `context/changes/guided-meal-criteria/research.md`
- `context/foundation/roadmap.md:76`
- `src/pages/dashboard.astro:355`
