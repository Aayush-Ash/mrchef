# LeanMenu

Healthier recipes, checked against your allergies, with nutrition worked out from real ingredient weights.

One Next.js 16 + TypeScript app: the pages and the API live together (a modular monolith).
The rule that runs through it: **the AI writes the recipe, the backend checks it, the database keeps it.**

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local     # then fill in the keys (see below)
npm run dev                    # http://localhost:3000
```

Without any AI key, set `AI_PROVIDER=mock` to click through the app with a fixed demo recipe.

Other scripts:

| Command | What it does |
| --- | --- |
| `npm test` | Unit and route tests (Vitest): allergen rules, units, nutrition, the recipe pipeline, ownership and rate limits |
| `npm run typecheck` | Generates Next's route types, then runs `tsc` |
| `npm run lint` | ESLint |
| `npm run build && npm start` | Production build and server |

### Environment

Everything is server-side. No key is ever sent to the browser.

| Variable | Needed | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes, for real recipes | Primary provider |
| `AI_PROVIDER` | | `gemini` (default), `nemotron` or `mock` |
| `AI_FALLBACK_PROVIDER` | | e.g. `nemotron`. Used only when the primary provider errors or times out, never to get around a failed check |
| `NVIDIA_API_KEY`, `NEMOTRON_MODEL` | for the fallback | Check model ids with `GET https://integrate.api.nvidia.com/v1/models` |
| `GEMINI_MODELS` | | Comma list, tried in order on 404/429/5xx |
| `SESSION_SECRET` | yes in production | 32+ random characters; signs the guest cookie. In development a random one is written to `.data/.session-secret` |
| `RECIPE_MAX_ATTEMPTS` | | Regeneration bound, default 2, max 3 |
| `DATA_STORE` | | `json` (default, a file in `.data/`) or `supabase` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` | for Supabase | Run `supabase/migrations/0001_init.sql` first |
| `USDA_API_KEY` | optional | FoodData Central lookups for foods missing from the built-in table |
| `IMAGE_GENERATION` | optional | `gemini` to generate dish photos (needs a paid tier); otherwise a name card is shown |

## How a recipe is made

`POST /api/recipes/generate` runs `RecipeOrchestrator` (`src/modules/ai/orchestrator.ts`):

1. Authenticate (Supabase token, or the signed guest cookie), check the origin, rate-limit.
2. Validate the request with zod.
3. Load the saved profile and merge it in. **Profile allergies always apply**; a request can add more but never remove them.
4. Work out health targets from the goals (e.g. "Low calorie" means at most 450 kcal a serving).
5. Ask the provider for JSON that matches a schema (Gemini structured output; Nemotron JSON mode).
6. Validate the reply against the schema. A bad reply is retried with the problems listed.
7. Normalise every ingredient: parse amounts and units, convert to grams, match to the food table (about 200 foods, Indian names included).
8. Check allergens and diet **with rules, not the model**. Hidden names (ghee, paneer, maida, hing...), false friends (coconut milk, peanut-free), label checks for packaged items, and anything unknown is "unverified", never "safe". A cross-contact warning is always shown.
9. Calculate nutrition from grams. The result is marked `calculated`, `estimated` (some weight unmatched) or `unavailable`. The model's own numbers are kept only for reference.
10. If an allergen or diet rule is broken, regenerate with the conflicts as feedback, up to `RECIPE_MAX_ATTEMPTS`. If it still fails, return 422 with the reasons. A recipe that breaks a rule is never returned.
11. Drop substitutions that contain the user's allergens.
12. Save the recipe and its ingredient rows, record telemetry (`generation_usage`: provider, model, latency, outcome; no prompts or keys), and return it.

Swaps (`POST /api/recipes/:id/swap`) and meal scans (`POST /api/scan`) go through the same normaliser, allergen check and calculator.

## Code map

```
src/
  app/                      pages (App Router) and api/ route handlers
    (shell)/                pages with the sidebar; create/ is the full-screen wizard
    api/recipes/...         generate, validate, list, get/patch/delete, swap, image
    api/scan, api/nutrition/chat, api/nutrition/logs, api/profile,
    api/saved, api/meal-plans, api/shopping-list, api/health, api/dev/benchmark
  modules/
    ai/                     providers (gemini, nemotron, mock), router + fallback, prompts, orchestrator, usage
    ingredients/            food table, unit parsing, gram conversion, normaliser
    allergies/              allergen and diet rules, safety report
    nutrition/              calculator, health targets, scan, chat
    recipes/                schemas, verification, repository, service (servings, swaps)
    users/                  profile (hard constraints), saved, meal plans, shopping list, nutrition log
  lib/                      env, auth (guest sessions), http wrapper, rate limits, storage (JSON or Supabase)
  views/, components/       the UI
tests/                      Vitest
supabase/migrations/        tables and row-level security
```

API responses are `{ success: true, data }` or `{ success: false, error, details? }`.

### Ownership and limits

- Every row has a `user_id`. Every read and write filters by it, so another user's recipe id returns 404.
- Supabase users hit the database with their own token, so row-level security applies too.
- Writes from another site are blocked (Origin check). The session cookie is httpOnly, SameSite=Lax, and Secure in production.
- Rate limits per user and per IP: generate 8/20 a minute, scan 10/25, chat 20/40, writes 60/120, reads 240/480. They are in memory, so they apply per server process.

### Comparing providers

In development, `POST /api/dev/benchmark` runs the same dishes through each provider and reports latency, schema pass rate, allergen conflicts, nutrition coverage and the gap between the model's calories and the calculated ones.

## Not tested yet

- The Supabase store and its RLS policies (the JSON store is what the tests and local runs use).
- USDA lookups and Gemini image generation (both off by default).
- Rate limits live in memory; use a shared store (e.g. Redis) before running more than one server.
- Most UI files are still `.jsx` from the earlier React app (type-checked loosely via `allowJs`); the new API, modules and new pages are TypeScript.
