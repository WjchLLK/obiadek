# obiadek

![](./public/template.png)

A modern, opinionated starter template for building fast, accessible web applications.

## Tech Stack

- [Astro](https://astro.build/) v7 - Modern web framework with server-first rendering
- [React](https://react.dev/) v19 - UI library for interactive components
- [TypeScript](https://www.typescriptlang.org/) v6 - Type-safe JavaScript
- [Tailwind CSS](https://tailwindcss.com/) v4 - Utility-first CSS framework
- [Supabase](https://supabase.com/) - Authentication and backend-as-a-service
- [Cloudflare Workers](https://workers.cloudflare.com/) - Edge deployment runtime

## Prerequisites

- Node.js v26.13.0 (as specified in `.nvmrc`)
- npm (comes with Node.js)

## Getting Started

1. Clone the repository:

```bash
git clone https://github.com/przeprogramowani/10x-astro-starter.git
cd 10x-astro-starter
```

2. Install dependencies:

```bash
npm install
```

3. Set up Supabase and configure environment variables — see [Supabase Configuration](#supabase-configuration) below.

4. Create a `.dev.vars` file for local Cloudflare dev secrets:

```bash
cp .env.example .dev.vars
```

5. Run the development server:

```bash
npm run dev
```

## Available Scripts

- `npm run dev` - Start development server (Cloudflare workerd runtime)
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint with type-checked rules
- `npm run lint:fix` - Auto-fix ESLint issues
- `npm run format` - Run Prettier
- `npm run smoke` - Smoke test the auth flow against a running server (`BASE_URL`, defaults to `http://localhost:4321`)

## Project Structure

```md
.
├── src/
│ ├── layouts/ # Astro layouts
│ ├── pages/ # Astro pages
│ │ └── api/ # API endpoints
│ ├── components/ # UI components (Astro & React)
│ └── assets/ # Static assets
├── public/ # Public assets
├── wrangler.jsonc # Cloudflare Workers config
```

## Supabase Configuration

This project uses [Supabase](https://supabase.com/) for authentication. Environment variables are declared via Astro's `astro:env` schema and are treated as **server-only secrets** — they are never exposed to the client.

### First-time setup (local, no cloud project needed)

Requires [Docker](https://www.docker.com/) and ~7 GB RAM.

1. Create your `.env` file:

```bash
cp .env.example .env
```

2. Start the existing local Supabase project (downloads Docker images on first run):

```bash
npx supabase start
```

3. Copy the credentials printed by the CLI into your `.env` and `.dev.vars`:

```
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_KEY=<anon key from CLI output>
```

4. To stop the stack when done:

```bash
npx supabase stop
```

The local Studio UI is available at `http://localhost:54323`.

No database tables or migrations are required — this project uses Supabase Auth's built-in `auth.users` table only.

### Shared family account

The application has no public registration or password-reset flow. In Supabase Authentication → Users, an administrator
creates or confirms the family's shared email/password account. Confirm that the account works before disabling signup or
deploying. Disabling signup does not remove or disable existing accounts: review those separately without deleting any
account automatically.

For local Supabase, `auth.enable_signup = false` blocks signup. Keep `auth.email.enable_signup = true`: in the current
local stack, disabling it also disables email sign-in. Restart the local stack after changing its configuration. In the
hosted project's Authentication settings, separately disable public signups and confirm the setting; the local
`config.toml` does not change the hosted project.

To recover access, an administrator uses Supabase Authentication → Users to update the shared account's password or
initiate the provider's password recovery procedure. Handle credentials privately; never add them to the repository or
logs. Future application tables require their own access policies; protecting the dashboard alone does not protect data.

### Using a cloud Supabase project instead

If you prefer to use a hosted Supabase project, add these variables to your `.env` and `.dev.vars` files:

| Variable       | Description                                                |
| -------------- | ---------------------------------------------------------- |
| `SUPABASE_URL` | Project URL from Supabase dashboard → Settings → API       |
| `SUPABASE_KEY` | `anon` public key from Supabase dashboard → Settings → API |

```
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_KEY=<anon-key>
```

### Auth routes

| Route                 | Description                                                             |
| --------------------- | ----------------------------------------------------------------------- |
| `/auth/signin`        | Email/password sign-in form                                             |
| `/dashboard`          | Example protected page (redirects to `/auth/signin` if unauthenticated) |

Route protection is handled in `src/middleware.ts`. Add paths to the `PROTECTED_ROUTES` array there to require authentication.

## Meal proposal and recipe provider

Meal proposal generation requires an OpenRouter API key and a model that supports strict structured outputs.
Set `OPENROUTER_API_KEY` and optionally `OPENROUTER_MODEL` in both `.env` and `.dev.vars` locally.
`OPENROUTER_API_KEY` must be configured as a Cloudflare Workers secret. `wrangler.jsonc` sets the deployed
`OPENROUTER_MODEL` to `openai/gpt-4o-mini`; change it there to use another model. Astro falls back to
`openai/gpt-4o` when no model is configured.
The provider estimates total cost and preparation time; neither is guaranteed to be accurate. Select a proposal to
generate a recipe for the requested number of people. AI-generated recipes are not independently verified; check their
content before use. Returning to proposals or criteria preserves the current selections until the page is refreshed.

While proposals or a recipe are generated, a pot illustration and a status message indicate that the app is working.
When a proposal search starts, the page scrolls the status and illustration into view. The animation stops automatically
after a few seconds and is disabled by the device's reduced-motion setting; there is no separate animation control.
The dashboard's sound control is on by default and can be changed while waiting; its setting resets on refresh.
A short signal may play when generation succeeds, including an empty proposal list. Sound depends on the browser,
device, volume and silent-mode settings; results remain visible if playback is unavailable.

Select missing ingredients in the recipe and create a shopping list. Copy the full text or, where supported, use the
device's share menu. The list is not saved: returning to proposals, starting a new search, or refreshing clears it.
Clipboard and system sharing require HTTPS (or localhost) and browser support; if clipboard access is denied, select
and copy the displayed text manually. Sharing transfers text to the system menu, not a guarantee of delivery.

Run the deterministic tests with `node --test tests/shopping-list.test.mjs tests/meal-recipe.test.mjs tests/openrouter.test.mjs tests/meal-proposals.test.mjs`.
For the criteria wizard and generation feedback, run
`node --test tests/dashboard-generation-wait.test.mjs tests/criteria-wizard.test.mjs`.
For a manual smoke test, sign in on a local instance configured with a real OpenRouter key, submit criteria on
`/dashboard`, select a proposal and check the recipe, shopping list and return flow. Test empty and error responses and
device API success, denial and cancellation with controlled responses; never use production secrets in CI. Controlled
tests do not prove that the system menu works: also test on Android 15+ over HTTPS, paste the copied list into another
app and share it with a real recipient, then cancel the share menu and verify that the list remains available.

## Deployment

This project deploys to [Cloudflare Workers](https://workers.cloudflare.com/).

1. Build the project:

```bash
npm run build
```

2. Deploy with Wrangler:

```bash
npx wrangler deploy
```

Set `SUPABASE_URL` and `SUPABASE_KEY` as secrets in your Cloudflare dashboard or via `npx wrangler secret put`.

## Smoke test

`scripts/smoke.mjs` creates and removes a synthetic user through the local Supabase admin API. It refuses non-local application and Supabase URLs. Run it only against an isolated local stack; start the application with `.env` and `.dev.vars` pointing to that same stack:

```bash
npx supabase start
# Copy API_URL and ANON_KEY from `npx supabase status` into .env and .dev.vars.
# Do not copy the admin key into application configuration.
# Start the application using those settings in another terminal.
npm run dev
```

In a separate Bash shell:

```bash
eval "$(npx supabase status -o env | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=')"
BASE_URL=http://localhost:4321 SUPABASE_URL="$API_URL" ANON_KEY="$ANON_KEY" SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" npm run smoke
unset API_URL ANON_KEY SERVICE_ROLE_KEY
```

> **Note:** this script exists primarily to guard the development of the starter itself — it is a fast sanity check that dependency upgrades did not break the build, the Cloudflare adapter or the Supabase auth flow. It is **not** a substitute for a real test suite. Once you build your own product on top of this starter, add proper tests (unit, integration, end-to-end) suited to your application.

## CI

GitHub Actions runs two jobs on every push and PR to `master`:

- **ci** — lint, `astro check` and build. Configure `SUPABASE_URL` and `SUPABASE_KEY` as repository secrets for the build step.
- **smoke** — starts a local Supabase via the Supabase CLI, builds, serves the production preview on the Cloudflare runtime and runs `npm run smoke` against it. No secrets required.

## License

MIT
