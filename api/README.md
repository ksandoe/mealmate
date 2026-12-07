# MealMate API

Express API for MealMate Prototype 3. This server is the **only**
component that talks to Supabase — it uses the service role key, while
the client app calls this API over HTTP and never touches the database.
It runs locally on port 3001 and deploys to AWS Lambda via
`serverless.yml` + `handler.js` (serverless-http).

## Environment variables

Create `api/.env` (already covered by `.gitignore`):

| Variable | Required | Purpose |
|---|---|---|
| `SUPABASE_SECRET_KEY` | yes | Supabase **service role** key (bypasses RLS — keep server-side only) |
| `SUPABASE_URL` | yes* | Your project URL, e.g. `https://xyz.supabase.co` |
| `PORT` | no | API port (default `3001`) |

\* If `SUPABASE_URL` is absent, the server falls back to
`VITE_SUPABASE_URL` from the repo-root `.env`.

> Never put the secret key in the client bundle or a `VITE_`-prefixed
> variable — anything prefixed `VITE_` ships to the browser.

## Run locally

```bash
cd api
npm install
npm run dev     # node --watch, restarts on changes
# or
npm start
```

The API listens on `http://localhost:3001`. The Vite dev server proxies
`/api/*` to it, so the client can be started separately with
`cd client && npm run dev`.

## Database

Schema and seed data live in `db/`:

```text
db/01_schema.sql   # tables, PKs/FKs, constraints
db/02_seed.sql     # realistic seed data
db/03_policies.sql # optional RLS (default deny for anon key)
```

Run them in order in the Supabase SQL editor on a clean project.

## Endpoint map

See `openapi.yaml` for the full contract (params, bodies, schemas,
examples). Summary:

- `GET  /api/health` — liveness
- `POST /api/auth/register`, `POST /api/auth/login` — bcrypt auth
- `GET  /api/account/:id`, `PUT /api/account/:id` — credentials + prefs
- `GET  /api/recipes`, `GET /api/recipes/:id` — list/detail
- `GET  /api/recipes/search` — ingredient matching (staple bypass,
  filters, `exclude=` support)
- `POST /api/recipes/:id/cook` — "Mark as Cooked" pantry deduction
- `GET|POST /api/saved-recipes`, `DELETE /api/saved-recipes/:recipeId`
- `GET|POST|DELETE /api/pantry`, `DELETE /api/pantry/:id` — inventory
  (POST merges duplicate names; `food_category` supported)
- `GET|POST /api/grocery-list`, `PATCH|DELETE /api/grocery-list/:id`,
  `POST /api/grocery-list/checkout` — checklist + "Done Shopping"
- `GET  /api/deals` — mock store deals
- `GET  /api/ingredients/suggestions` — autocomplete vocabulary

## Smoke test

From the repo root (Windows):

```bat
set BASE_URL=http://localhost:3001
tests\smoke.bat
```

Exercises auth + 5 reads + 2 writes and exits non-zero on failure.
Override the seeded demo user via `SMOKE_IDENTIFIER` / `SMOKE_PASSWORD`.

## Deploy to AWS Lambda

The app is exported from `index.js` (no `app.listen` under Lambda) and
wrapped by `handler.js` (serverless-http). From `api/`:

```bash
export SUPABASE_URL=https://xyz.supabase.co
export SUPABASE_SECRET_KEY=<service role key>
npx serverless deploy
```

`serverless.yml` creates an HTTP API (`/api/{proxy+}`) with permissive
CORS for the Amplify-hosted client. Point the client at the printed
endpoint via `VITE_API_URL` and rebuild/redeploy the frontend.

> **Env var caveat:** `serverless.yml` declares `SUPABASE_URL` /
> `SUPABASE_SECRET_KEY` with empty defaults. If you prefer setting them
> in the AWS console (Lambda → Configuration → Environment variables),
> note that **every `serverless deploy` overwrites them** — either
> export them locally before deploying, or re-set them in the console
> afterwards (or via `aws lambda update-function-configuration`).
