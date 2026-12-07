# MealMate — Prototype 3

A mobile-first web app that helps budget-conscious college students find
meals they can cook with what they already have, manage a pantry, and
build a shopping list. Prototype 3 adds user accounts, a DoorDash-style
layout (persistent top header + bottom nav), saved recipes, pantry
deduction on "Mark as Cooked," and deployment to AWS.

## Live URL

**Frontend (AWS Amplify):** _<deployed Amplify URL goes here>_
e.g. `https://main.xxxx.amplifyapp.com`

**API (AWS Lambda via Serverless Framework):**
_<deployed HTTP API base URL goes here>_
e.g. `https://xxxx.execute-api.us-east-1.amazonaws.com`

## Demo credentials

Seeded accounts (from `db/02_seed.sql`):

| Username | Email                     | Password      |
|----------|---------------------------|---------------|
| `alex`   | alex@student.csuchico.edu | `password123` |
| `jordan` | jordan@student.csuchico.edu | `wildcat2026` |
| `sam`    | sam@student.csuchico.edu  | `student1`    |

You can also create a new account on the login screen.

## Functionality

- **Login / Create Account** — real bcrypt-hashed auth against the
  `user_account` table; session persists via sessionStorage.
- **Find Meals (home)** — global search bar with quick-tap ingredient
  chips and autocomplete; recipe results show photos, portion-accurate
  cost, cook time, match %, and missing items, sorted closest-first.
- **Recipe Details** — photo, ingredients with pantry/missing/staple
  tags, instructions, nutrition macros, save-to-favorites heart, and
  **Mark as Cooked**, which deducts used ingredients from the pantry
  (all-red confirmation modal when quantities are unspecified).
- **Filters** — budget, cook time, dietary/allergy, equipment, plus an
  **Exclude Ingredients** list and Back button; dietary + equipment
  choices persist on the account.
- **Manage Food** — add ingredients (free-text quantity + food category),
  alphabetical inventory with category filter, red-confirmation
  Clear All, duplicate-merge by name.
- **Shopping** — checklist with deal prices; "Done Shopping" moves
  checked items into the pantry (deferred checkout).
- **Saved Recipes** — bottom-nav tab listing bookmarked recipes.
- **Profile** (top-right) — view/edit username, email, password, phone;
  dietary preferences incl. custom tags; equipment checkboxes; log out.
- **Help** (top-right) — in-app guide.

## Tech stack

- **Client:** vanilla JS + Vite (`client/`), served on Amplify
- **API:** Node/Express (`api/`), deployable to Lambda via Serverless
  Framework (`serverless-http`)
- **DB:** Supabase (Postgres); migrations in `db/`

## Setup (local)

### 0. Database

In a Supabase project SQL editor, run in order:

```
db/01_schema.sql   →  db/02_seed.sql   →  db/03_policies.sql (optional)
```

### 1. API

```bash
cd api
npm install
```

Create `api/.env`:

```
SUPABASE_SECRET_KEY=<service role key>
SUPABASE_URL=<https://xyz.supabase.co>   # or rely on root VITE_SUPABASE_URL
```

```bash
npm run dev     # http://localhost:3001 (node --watch)
```

### 2. Client

```bash
cd client
npm install
npm run dev     # http://localhost:3000, proxies /api → :3001
```

Root `.env` (used for the API fallback and — in production — the API URL):

```
VITE_SUPABASE_URL=https://xyz.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<anon key>
VITE_API_URL=          # leave empty locally; set to the Lambda URL in prod
```

## Deployment

### Frontend → AWS Amplify

1. Push this repo to GitHub and connect it in the Amplify console.
2. Amplify picks up `amplify.yml` automatically (app root `client/`).
3. In **Environment variables**, set `VITE_API_URL` to the deployed API
   URL (below), then redeploy.

### API → AWS Lambda (Serverless Framework)

```bash
cd api
export SUPABASE_URL=https://xyz.supabase.co
export SUPABASE_SECRET_KEY=<service role key>
npx serverless deploy
```

The printed endpoint is your API base URL — all routes live under
`/api/*` (e.g. `https://xxxx.execute-api.us-east-1.amazonaws.com/api/recipes`).

## Testing

```bat
set BASE_URL=http://localhost:3001
tests\smoke.bat
```

Exercises auth (login → user_id), 5 GETs, pantry write + saved-recipe
write, and cleanup; exits non-zero on failure. API contract is in
`api/openapi.yaml` (OpenAPI 3.0).

## Project structure

```
├── amplify.yml          # Amplify build spec (client app root)
├── client/              # Vite + vanilla JS frontend
│   ├── public/images/   # local SVG recipe photos
│   └── src/
│       ├── views/       # auth, find-meals, recipe-details, filters,
│       │                # manage-food, shopping, saved-recipes, profile
│       ├── services/api.js
│       └── state.js     # session + shared state + red-modal helper
├── api/
│   ├── routes/          # auth, account, recipes, saved-recipes,
│   │                    # pantry, grocery-list, deals, ingredients
│   ├── services/matching.js
│   ├── handler.js       # Lambda entry (serverless-http)
│   ├── serverless.yml
│   └── openapi.yaml
├── db/                  # 01_schema, 02_seed, 03_policies
├── tests/smoke.bat
└── docs/
```

## Known issues / limitations

- **Demo-grade auth:** login returns the account row and the client
  stores it in sessionStorage — there is no signed session token or
  server-side session. A determined user could call data routes with
  another `user_id`. Acceptable for a class prototype; would need real
  sessions/JWT (or Supabase Auth) for production.
- **No RLS on the API path:** the API uses the service-role key and
  enforces ownership only by `user_id` parameters.
- Recipe photos are local SVG placeholders (`image_url` in the DB points
  at `client/public/images/`); swap in real photos later.
- Ingredient quantities are free-text status, not numbers, so
  deduction-on-cook removes whole rows rather than decrementing amounts.

## Documentation

- [Product Requirements Document](docs/PRD.md)
- [Development Task List](docs/TASKS.md)
- [Workspace Rules](docs/WORKSPACE_RULES.md)
- [API contract](api/openapi.yaml)
