# External research: guided meal criteria

## Scope and stack

The roadmap calls for step-by-step criteria selection with icons and labels, optional steps, back navigation and a quick path to proposals. It must preserve existing selection and matching rules. `consistent-meal-flow` (S-01) is a prerequisite; its visual direction remains undecided.

The project uses Astro 7, React 19, TypeScript 6 and Tailwind CSS, deployed on Cloudflare Workers. The current criteria form is Astro markup with native inputs and client-side TypeScript in `src/pages/dashboard.astro`; the surrounding flow uses `FormData`. Lucide React is already a dependency.

Research used Exa web search and Context7. Compatibility below is based on documentation and package metadata, not on installation, an Astro hydration test or a Cloudflare production build.

## Recommendation

For the current implementation, first consider native Astro markup and TypeScript: add step navigation around the existing form and retain the current submission contract. This avoids migrating the surrounding meal flow to React, but makes the project responsible for focus, announcements and keyboard behavior.

If S-01 moves the criteria UI into React, Stepperize is the most focused dedicated stepper candidate. React Aria Wizard is a strong alternative if a broader accessible component library is desirable. Reassess after the S-01 design and integration decisions.

## Candidates

### Native Astro + TypeScript

- **Pros:** Fits the existing form and script; no new dependency; retains native form semantics and existing `FormData`; full control over skipping and submission.
- **Cons:** Custom navigation, focus handling, announcements and keyboard behavior require implementation and testing. Hidden fields and validation of required fields must work correctly on the quick path.
- **Compatibility:** Already used in the project.

### Stepperize

- **Pros:** A dedicated typed stepper with navigation, step data and unstyled primitives. Its accessibility documentation describes keyboard navigation, focus and announcements. It supports React 18/19 and TypeScript 5+, matching the project's stated versions.
- **Cons:** Requires React integration and coordination with the existing form and meal-flow script. It is not a complete form library. Linear navigation can reject jumps to unreached steps; accessibility status messages need Polish translations.
- **Compatibility:** Documented React and TypeScript requirements match; Astro and Cloudflare integration remain untested.
- **Sources:** [React overview](https://www.stepperize.com/docs/v9/react), [installation and requirements](https://www.stepperize.com/docs/v9/react/installation), [accessibility](https://www.stepperize.com/docs/v9/react/guides/accessibility).

### React Aria Wizard

- **Pros:** Dedicated wizard with controlled navigation and support for selecting incomplete steps. Unstyled components can be tailored with Tailwind. React Aria Components lists React 19 support.
- **Cons:** Adds a React component dependency and requires integration with the existing flow. Wizard was introduced in React Aria Components 1.23.0, so it has a shorter history than the rest of the library. Field state, validation and quick submission remain application responsibilities. Panels unmount by default, so values must be preserved deliberately.
- **Compatibility:** React peer range matches; Astro hydration and the production build remain untested.
- **Sources:** [Wizard documentation](https://react-aria.adobe.com/Wizard), [React Aria Components package](https://www.npmjs.com/package/react-aria-components), [1.23.0 release notes](https://react-aria.adobe.com/releases/v1-23-0).

### Ark UI Steps

- **Pros:** Headless steps with controlled navigation, previous/next controls, validation hooks and skippable-step configuration. Unstyled and adaptable to the S-01 visual design. The React package lists React 18+ as a peer dependency.
- **Cons:** Adds a broad UI library and another component convention. React integration and form state remain application work. `isStepSkippable` bypasses steps during next/previous navigation and is not automatically equivalent to a user-facing action that skips an optional choice.
- **Compatibility:** React peer range covers the project's version; Astro and Cloudflare integration remain untested.
- **Sources:** [Steps documentation](https://ark-ui.com/docs/components/steps), [React package](https://www.npmjs.com/package/@ark-ui/react).

### React Hook Form

- **Pros:** Typed React form state and validation. Values of unmounted fields are retained by default, helping preserve selections when moving between steps. React 19 is listed in its peer dependencies.
- **Cons:** Not a stepper: navigation and UI must be provided separately. Adds state management to a form currently using native `FormData`. Built-in validation does not validate unmounted fields by default, so final validation and quick submission require care.
- **Compatibility:** Suitable if the form becomes React-based; not needed solely for navigation.
- **Sources:** [Multi-step forms](https://react-hook-form.com/advanced-usage/multi-step-forms), [useForm](https://react-hook-form.com/docs/useform), [package metadata](https://registry.npmjs.org/react-hook-form/7.93.0).

### XState

- **Pros:** Explicit state machines can model complex branching, navigation and retries. Supports TypeScript, React integration and use independently of React.
- **Cons:** Does not provide a wizard UI or form controls. Adds modeling and maintenance overhead for the currently described flow. Its React integration requires both `xstate` and `@xstate/react`; form integration remains application work.
- **Compatibility:** Architecturally suitable for TypeScript and React; verify exact peer dependencies before adoption. The stable React integration is documented for XState v5.
- **Source:** [XState v5 React integration](https://stately.ai/docs/xstate/v5/xstate-react).

### Lucide React

- **Pros:** Already a project dependency; supplies icons for step names and choices.
- **Cons:** Icons only; does not provide navigation, form state or accessibility behavior. Its React package is most natural inside React components.
- **Compatibility:** Already available; complements rather than replaces a navigation solution.
- **Source:** [Lucide React](https://lucide.dev/guide/packages/lucide-react).

## Decision and verification considerations

| S-01 outcome | Preferred starting point |
| --- | --- |
| Criteria remain an Astro form | Native Astro + TypeScript |
| Criteria become a React island and need a focused stepper | Stepperize |
| A broader accessible React component foundation is also desired | React Aria Wizard or Ark UI Steps |

Before adopting a React option, prototype and test the full path: choose values, move back, skip optional steps, submit immediately and return from results. Verify the submitted request retains the existing single-select and multi-select values and matching behavior. Check required people-count validation, mobile touch targets, keyboard navigation, focus and announcements. Run the actual Astro/Cloudflare build and check hydration and dependency compatibility for the selected version.
