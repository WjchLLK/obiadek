# External research: consistent meal flow

Research date: 2027-01-01. Sources were found using Exa; Astro integration documentation was also consulted through Context7. This research supports S-01 in `context/foundation/roadmap.md` and the stack in `context/foundation/tech-stack.md`.

## Recommendation

Use the existing Astro and Tailwind setup, shared design tokens, and a small set of reusable UI patterns. Test a restrained pixel-art direction with the family before committing to it: pixel illustrations and borders can provide character while ordinary, readable text carries the recipe and shopping list.

This avoids introducing a component library for a flow that already exists. Guided criteria and generation feedback remain separate roadmap slices S-02 and S-03.

## Implementation options

| Option | Fit | Trade-off |
| --- | --- | --- |
| Existing Tailwind and shared components | Best default. Unify colors, typography, spacing, buttons, forms, and cards across Astro pages and the existing dashboard. | The project owns accessible focus, contrast, and interaction states. [Tailwind theme documentation](https://tailwindcss.com/docs/theme) |
| Selective shadcn/ui components | Useful if later screens need complex controls such as dialogs or menus. Supports [Astro](https://ui.shadcn.com/docs/installation/astro) and [Tailwind v4](https://ui.shadcn.com/docs/tailwind-v4). | Components are copied into the project and must be maintained; interactive React components require hydration. Avoid rewriting the dashboard just to adopt it. |
| daisyUI | Tailwind plugin with ready-made component classes and themes; supports [Astro](https://daisyui.com/docs/install/astro/) and [Tailwind v4](https://daisyui.com/docs/v5/). | Adds a styling dependency and another convention. Interactive behavior and accessibility still need implementation and testing. |
| Full component-library redesign | Technically feasible with Astro and React. | More migration and maintenance than this slice requires; risks changing working behavior without improving the family’s experience. |

The first three options can fit the current frontend stack without changing Supabase or the Cloudflare backend. Astro supports shared CSS in layouts and interactive React islands where needed ([Astro styling](https://docs.astro.build/en/guides/styling/), [Astro islands](https://docs.astro.build/en/concepts/islands/)). Context7 did not establish an exact Astro 7 version match for the documentation it retrieved.

## Visual directions to test

| Direction | Description | Main risk |
| --- | --- | --- |
| Warm and simple | Clear sans-serif type, warm colors, familiar cards, and generous spacing. | May feel too generic for the family’s preferences. |
| Subtle pixel accents | The same readable foundation, with pixel illustrations, icons, or borders. | Decorations can become visual clutter on a small screen. |
| Full pixel aesthetic | Pixel typography and retro styling throughout. | Dense recipe and shopping-list text may be harder to read and requires particularly careful testing. |

Start by comparing the first two, rather than assuming pixel art is the answer. Show the same criteria, recipe, and shopping-list content in each direction and ask the family which is easier and more pleasant to use.

## Existing repository baseline

- `src/layouts/Layout.astro` imports `src/styles/global.css`, which already defines semantic color and radius tokens.
- `src/pages/dashboard.astro` contains the criteria → proposals → recipe → shopping-list flow, including status messages and return actions.
- `src/components/Welcome.astro` uses the starter’s cosmic visual style and English promotional copy, visibly different from the dashboard.
- `src/components/ui/button.tsx` provides a React button pattern, but the dashboard currently uses native HTML buttons. Shared visual rules do not require converting those buttons to React.

## Design guardrails

- Preserve login, all existing criteria and matching behavior, return navigation, ingredient selection, copying, and sharing.
- Aim for 44–48 CSS-pixel touch targets for frequently used controls; WCAG’s minimum criterion is 24 × 24 CSS pixels with exceptions, while Android recommends 48 dp. [WCAG target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) · [Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps)
- Check normal-text contrast against 4.5:1, plus keyboard focus and selected/error states. [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- Check recipes and lists on a narrow phone viewport, with enlarged text and no horizontal scrolling.
- Keep the step-by-step criteria interaction and completion sound in their own roadmap slices; S-01 should retain today’s functionality while making the whole journey visually coherent.
