# External research: clear generation wait

Research date: 2027-01-01. Sources were discovered with Exa Agent and Exa web search; browser audio guidance was cross-checked with Context7's MDN documentation. This is research for planning, not an implementation or proof of browser behavior in this application.

## Decision summary

**Recommendation:** implement the loading presentation in the existing Astro/TypeScript page with Tailwind/CSS, and use the native Web Audio API for a short, non-musical completion signal. Reuse the current text status regions and request lifecycle. No new runtime dependency is needed. A simple food-themed CSS/SVG illustration is possible if it stays readable and restrained; a plain spinner is the lowest-maintenance choice.

Ready-made implementations exist, but none removes the need to integrate the two request lifecycles, handle accessibility, respect the mute setting, or deal with browser audio restrictions. Adopt a library only if an actual animation asset or audio requirement justifies it. This is a recommendation, not a measured bundle-size or performance comparison.

## Product requirements and current integration points

The roadmap's S-03 requires a message **and animation** while proposals and recipes are generated. A completion sound is optional in the sense that playback failure must not block the visible result; its control is enabled by default and can be disabled for the current usage session, with no persistence across reloads required. The result must remain available without sound. Android 15+ and phone readability are product constraints. See `context/foundation/roadmap.md` and `context/foundation/prd.md`.

In `src/pages/dashboard.astro`:

- Proposal generation updates `#message`, an existing polite status region, to “Szukamy propozycji…” and handles success, empty results, validation errors, session expiration and network errors. It disables the criteria controls while waiting and restores them in `finally`.
- Recipe generation updates `#recipe-status`, another polite status region, to “Przygotowujemy przepis…”. It uses an `AbortController` and checks request identity; returning to results can abort the request. There are also retry, error and session-expiration paths.
- A successful proposal response may contain no proposals. Define completion sound behavior for empty results and failures during planning; the product wording does not settle those cases. A cancelled or superseded request should not produce a misleading late sound.
- Existing status text is not an animation. `lucide-react` is installed, but this dashboard uses native Astro markup and TypeScript rather than a React component. Do not assume `@lucide/astro` is already installed; adding it merely for a spinner is not necessary.

## Options: loading animation

| Option | What is ready to reuse | Fit and tradeoffs |
| --- | --- | --- |
| **Native CSS / existing Tailwind utilities** | Tailwind provides `animate-spin` and motion preference variants; a CSS ring or inline SVG can be styled without a new runtime. [Tailwind animation](https://tailwindcss.com/docs/animation), [Chrome spinner guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/spinner). | **Recommended.** Smallest conceptual change to the existing page. We own the appearance, lifecycle, accessible labeling and long-running motion behavior. A spinner communicates waiting, not real percentage or progress. |
| **Lucide loading icon + CSS** | [Lucide](https://lucide.dev/icons/loader-circle) supplies a loader icon; CSS provides the animation. Lucide publishes an [Astro package](https://lucide.dev/guide/astro). | Consistent icon design, but the installed `lucide-react` is not a native Astro component package. Use an appropriately licensed SVG or add the Astro package only if its broader icon benefits justify the dependency. Verify licensing and attribution for the specific asset. |
| **Lottie / lottie-web** | [lottie-web](https://github.com/airbnb/lottie-web) renders JSON animations with SVG, canvas or HTML and offers play/pause controls; its library license is MIT. | Suitable for a distinctive illustration that already exists. Adds a renderer, animation asset and lifecycle integration; the asset has its own license. Reduced-motion behavior and accessibility need application-level design. No measured size comparison was performed. |
| **Third-party spinner component or copyable CSS** | Existing component examples are available, such as [Chrome's spinner pattern](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/spinner). | Can accelerate styling, but verify source/license before copying. A component does not connect itself to request state or guarantee accessible behavior in our page. |

## Options: completion sound

| Option | What is ready to reuse | Fit and tradeoffs |
| --- | --- | --- |
| **Native Web Audio** | Browser API can produce a short non-musical notification signal or play a decoded sound. [MDN best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices). | **Recommended** for a single optional signal: no new audio dependency or third-party asset required. Application owns initialization, enable/disable state, resource cleanup and error handling. |
| **HTML audio element + licensed sound file** | Browser `<audio>` / `HTMLMediaElement.play()` plays a provided file. [MDN autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay). | Straightforward when a specific sound has been chosen. Requires a properly licensed asset, delivery, format compatibility checks and handling a rejected play promise. Browser autoplay restrictions still apply. |
| **Howler.js** | [Howler.js](https://github.com/goldfire/howler.js) provides a common audio API, Web Audio / HTML audio fallback and an automatic unlock attempt; MIT license. | Consider for multiple sound assets, format fallback or demonstrated device-specific needs. Adds a dependency and does not guarantee playback under browser or device policy. An unlock attempt is not a bypass of autoplay restrictions. |
| **Lottie with audio integration** | Lottie's [audio integration notes](https://github.com/airbnb/lottie-web/wiki/Audio) describe delegating audio to another library or audio factory. | Not a reason to adopt Lottie: it introduces both animation and audio concerns for a feature that needs only one optional notification. |

## Browser and accessibility constraints

1. **User activation and best-effort audio.** Browsers may block Web Audio or media started without user activation. MDN advises creating or resuming an `AudioContext` during a user gesture; an asynchronous response arriving later is not itself a fresh gesture. Consider preparing/resuming the audio context from the proposal submit and recipe selection/retry interactions, without waiting for it before issuing requests. Handle unavailable, suspended, rejected or interrupted audio as non-fatal. Actual policy varies by browser, device and state; even a successful unlock is not a playback guarantee. Sources: [MDN autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay), [MDN Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices).
2. **Control and privacy.** Provide a clearly labeled keyboard- and touch-operable sound toggle, default on, held only in page/session state. Consult its *current* value when a request finishes, so muting during a wait takes effect immediately. Refresh resets it unless a later product decision changes this contract. Do not require sound to understand the result.
3. **Status announcements.** Preserve meaningful visible text for both operations, and expose status updates without moving focus unnecessarily; the existing `role="status"` regions are a starting point. Mark decorative animation hidden from assistive technology and avoid duplicate or repeated announcements. Coordinate status messages with the existing result-heading focus changes. See [WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
4. **Motion and duration.** Respect `prefers-reduced-motion`, with a static or suitably reduced-motion alternative that still communicates waiting in text. For automatically moving content lasting more than five seconds alongside other content, WCAG 2.2.2 generally requires a pause, stop or hide mechanism unless the specific essential-activity exception applies; do not assume an inline spinner qualifies for that exception. A reduced-motion setting alone does not provide an in-page control to everyone. Design and verify a stop/hide-motion mechanism that leaves the request and its text status running. Sources: [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), [W3C reduced-motion technique](https://www.w3.org/WAI/WCAG22/Techniques/css/C39), [Chrome motion guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/motion).
5. **No invented progress.** Neither existing endpoint exposes real progress. Use an indeterminate indicator and accurate wording, rather than fabricated percentages or estimated time.

## Planning and verification checklist

- Define a shared presentation contract for proposal and recipe pending states, while preserving their different cancellation, session, retry and focus behavior.
- Decide explicitly whether a completed empty result or an error is accompanied by sound; prevent a sound for aborted, stale or superseded recipe requests. Ensure sound failure never affects rendering or error recovery.
- Use controlled responses for proposal success, empty, 400, 401 and network failure; recipe success, retry, error, 401, abort and late response. Exercise rapid interaction and a toggle changed while each request is pending.
- Verify visual pending state and cleanup in both flows at phone widths, with and without reduced-motion preference, and test the stop/hide-motion control for long waits. Check that the message remains visible when animation is disabled.
- Test keyboard operation, touch targets, focus and screen-reader announcements. Test Android 15+ over HTTPS on a real device with audible playback, muted setting, silent/device-volume conditions and browser-denied or unavailable audio. Automated browser tests alone cannot establish that a real device emitted a sound.
- Measure actual asset and bundle impact only if a library or external illustration is shortlisted; evaluate the chosen animation and any audio asset's separate license before shipping.

## Limitations

No implementation, package installation, production API call, device test, dependency audit or performance benchmark was performed. The roadmap status describes intended scope, not a runtime verification. An existing implementation review also identified a missing controlled end-to-end dashboard integration test for S-02; that separate issue remains outside this research and should not be assumed fixed by the S-03 checklist.
