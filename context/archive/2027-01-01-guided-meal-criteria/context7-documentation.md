# Context7 documentation: Astro + TypeScript and Stepperize

Retrieved through Context7 for the guided meal criteria change. Context7 returned the current documentation for both libraries but **could not confirm** that it exactly matches the requested Astro 7 or Stepperize 9 versions. Verify the selected package version and its APIs before implementation.

## Native Astro + TypeScript

**Context7 library:** `/withastro/docs`  
**Requested version:** Astro 7  
**Source:** [Client-side scripts](https://github.com/withastro/docs/blob/main/src/content/docs/en/guides/client-side-scripts.mdx)

### Client-side scripts

A plain `<script>` in an Astro component can access the DOM and register browser event handlers. Astro processes script tags with no attributes other than `src`:

- TypeScript is supported by default.
- Local and npm imports are bundled.
- Processed scripts become JavaScript modules.
- A script in a component used multiple times is included once per page; attach listeners to all relevant elements where necessary.
- Small bundles may be inlined automatically.

```astro
<button type="button" data-next-step>Next</button>

<script>
  const buttons = document.querySelectorAll<HTMLButtonElement>("[data-next-step]");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      // Update the visible step.
    });
  });
</script>
```

This mechanism matches the existing `src/pages/dashboard.astro` pattern. The documentation does not itself implement wizard state, form submission, focus management or accessible announcements; those must be designed and tested for this change.

### React islands when using Stepperize

**Sources:** [Framework components](https://github.com/withastro/docs/blob/main/src/content/docs/en/guides/framework-components.mdx), [Astro islands](https://github.com/withastro/docs/blob/main/src/content/docs/en/concepts/islands.mdx), [Client directives reference](https://github.com/withastro/docs/blob/main/src/content/docs/en/reference/directives-reference.mdx)

A framework component becomes interactive through a `client:*` directive. `client:load` loads and hydrates it immediately. With client directives other than `client:only`, Astro first renders the component on the server and then hydrates it in the browser. `client:only` skips server rendering.

```astro
---
import CriteriaWizard from "../components/CriteriaWizard.tsx";
---
<CriteriaWizard client:load />
```

The project must determine how a React island shares criteria and submission behavior with the existing Astro meal flow; adding a directive alone does not establish that contract.

## Stepperize for React

**Context7 library:** `/damianricobelli/stepperize`  
**Requested version:** 9  
**Sources:** [React v9 overview](https://www.stepperize.com/docs/v9/react), [installation](https://www.stepperize.com/docs/v9/react/installation), [navigation](https://github.com/damianricobelli/stepperize/blob/main/apps/docs/content/shared/concepts/moves.mdx)

### Definition and navigation

The retrieved documentation defines a stepper with `defineStepper` and exposes a React hook for the current step. `prev()` returns to the step the user came from, or the preceding listed step when there is no path. `goTo(id)` moves to a named step, skips validation and runs its guard; it can be refused by the navigation policy when a linear flow has not reached that step.

```tsx
import { defineStepper } from "@stepperize/react";

const criteria = defineStepper([{ id: "people" }, { id: "cuisine" }, { id: "review" }]);

function CriteriaWizard() {
  const stepper = criteria.useStepper();
  return <h2>{stepper.current.id}</h2>;
}
```

**Source:** [React checklist](https://github.com/damianricobelli/stepperize/blob/main/apps/docs/content/docs/docs/v9/react/checklist.mdx). Its `"use client"` instruction addresses React Server Components, specifically Next.js; it should not be assumed to replace Astro's client hydration directive.

### Skipping and validation

The retrieved v9 patterns document a `next` map for conditional branches. Back navigation follows the path taken and skipped steps remain pending. A branch is not automatically equivalent to an explicit user-facing skip control or to immediately submitting all criteria; those behaviors need to be designed against the selected version.

**Source:** [Form patterns](https://github.com/damianricobelli/stepperize/blob/main/apps/docs/content/docs/docs/v9/react/forms/patterns.mdx).

The retrieved primitives documentation says `Stepper.Next` invokes `next()` with the current stored step data; `Stepper.Prev` invokes `prev()`. The default Next action can be overridden to pass current form values. `prev()` and `goTo()` skip validation, so validate the required people count explicitly on the quick-submit path.

**Source:** [React primitives](https://github.com/damianricobelli/stepperize/blob/main/apps/docs/content/docs/docs/v9/react/api/primitives.mdx).

### Accessibility and field state

Stepperize offers unstyled primitives; consult its [accessibility guide](https://www.stepperize.com/docs/v9/react/guides/accessibility) for the behaviors provided by the selected version and for application-provided labels and translated status messages. Stepperize manages flow rather than replacing all field-state and form-validation logic; selections must remain available when navigating backward and when returning from results.

## Project-specific checks

- Preserve the existing request contract and single-select versus multi-select semantics.
- Keep optional criteria skippable and allow quick submission after validating the required people count.
- Test navigation back to prior choices, return from results, keyboard and screen-reader behavior, Polish labels and mobile touch targets.
- If adopting Stepperize, verify its exact package version, peer dependencies, hydration behavior and Cloudflare production build rather than assuming compatibility from documentation alone.
