# Calorie Tracker

A simple, single-page calorie and macro tracker. Search a catalog of common
foods, add them to today's log with one click, and see your running calorie and
macro totals. No login, no accounts — just open it and start logging.

## What it does

- **Food search** — filter a built-in catalog of 26 common foods by name.
- **One-click add** — each food shows calories, protein, carbs, fat, and serving
  size; click to add it to today's log.
- **Daily log** — see everything eaten today with a calorie total and macro
  breakdown pinned at the top; remove any item.
- **Persistence** — the log is stored in a libSQL database (Turso in production,
  a local SQLite file in development), so it survives refreshes and is sharable
  when hosted.
- **AI nutrition lookup** — describe a meal or upload a photo and Gemini estimates
  the foods, calories, and macros. Preview the result, then add the items to the
  log with one click.

## How to run

```bash
npm install     # first time only
npm run dev     # starts the dev server
```

Then open http://localhost:3000. No database setup is needed locally — with the
`TURSO_*` env vars unset, the app uses a SQLite file at `data/local.db`.

Other scripts: `npm run build` (production build), `npm start` (serve the
production build), `npm run lint`.

To deploy and share it (e.g. on mobile), see `DEPLOYMENT.md` — host on Vercel
with a free Turso database.

## Tech stack

- **Next.js 14** (App Router) — UI + API routes in one project.
- **TypeScript** — typed throughout.
- **Tailwind CSS** — styling.
- **libSQL / Turso** (`@libsql/client`) — SQLite-compatible persistence. Uses a
  hosted Turso DB in production and a local `data/local.db` file in development.
  All DB access is isolated in `lib/store.ts`.
- **Gemini API** (`gemini-2.5-flash-lite`) — AI nutrition estimation, called over
  plain REST with `fetch` (no SDK). Key read from `.env` as `GEMINI_API_KEY`.

## Folder structure

```
.
├── app/
│   ├── api/
│   │   ├── log/
│   │   │   ├── route.ts        # GET (list today) + POST (add) handlers
│   │   │   └── [id]/route.ts   # DELETE handler
│   │   └── ai/
│   │       ├── text/route.ts   # POST description -> Gemini nutrition estimate
│   │       └── image/route.ts  # POST image upload -> Gemini nutrition estimate
│   ├── globals.css             # Tailwind entry + base styles
│   ├── layout.tsx              # Root layout
│   └── page.tsx                # The single page (client component)
├── components/
│   ├── CalorieSummary.tsx      # Calorie total + macro cards
│   ├── FoodSearch.tsx          # Search input
│   ├── FoodList.tsx            # Catalog grid with add buttons
│   ├── AiLookup.tsx            # AI panel: describe/photo -> preview -> add to log
│   └── DailyLog.tsx            # Logged items with remove buttons
├── lib/
│   ├── foods.ts                # Static catalog of 26 foods
│   ├── store.ts                # libSQL/Turso persistence (the data layer)
│   ├── db.ts                   # Thin re-export of store.ts (compat shim)
│   ├── gemini.ts               # Gemini REST client + nutrition prompt/schema
│   └── types.ts                # Shared Food / LogEntry / Totals / AI types
├── data/                       # Created at runtime; holds local.db in dev (gitignored)
├── AGENTS.md
├── DEPLOYMENT.md               # How to host on Vercel + Turso
├── docs/                       # Decision log
└── (next/tailwind/ts config files)
```

## Data model

The food catalog (`lib/foods.ts`) is static reference data. When a food is
logged, its nutrition is **snapshotted** into the log entry, so editing the
catalog later never changes past entries.

A `LogEntry` has: `id`, `name`, `serving_size`, `calories`, `protein`, `carbs`,
`fat`, `log_date` (YYYY-MM-DD), `created_at`.

## API

| Method | Route            | Purpose                                        |
| ------ | ---------------- | ---------------------------------------------- |
| GET    | `/api/log`       | List entries for today (or `?date=`)           |
| POST   | `/api/log`       | Add an entry                                   |
| DELETE | `/api/log/:id`   | Remove an entry                                |
| POST   | `/api/ai/text`   | Estimate nutrition from a text description     |
| POST   | `/api/ai/image`  | Estimate nutrition from an uploaded meal photo |

### AI routes

Both AI routes return the same shape — an `AiNutritionResult`:

```jsonc
{
  "items": [
    { "name": "Grilled Chicken", "servingSize": "150 g",
      "calories": 248, "protein": 46.5, "carbs": 0, "fat": 5.4 }
  ],
  "total": { "calories": 248, "protein": 46.5, "carbs": 0, "fat": 5.4 },
  "note": "optional caveats from the model"
}
```

- `POST /api/ai/text` — JSON body `{ "description": "..." }`.
- `POST /api/ai/image` — `multipart/form-data` with an `image` file (max 8 MB).

The `total` is computed server-side from `items` (the model isn't trusted to sum).
The `items` shape matches the food log fields, so entries can be added to the log
directly once the UI is wired up.

## What's coming next

- Adjustable serving quantity / multiplier when adding a food (including before
  adding AI-estimated items).
- Per-item review in the AI preview (edit or deselect an item before adding).
- A date picker to view and edit past days (the store and API already key on date).
- A custom-food form so users can add foods not in the catalog.
- A daily calorie goal with a progress indicator.
- Per-user logs (the deployment currently shares one log across all visitors).

## Environment variables

Read from `.env` locally and from the host's settings in production:

- `GEMINI_API_KEY` — required for the `/api/ai/*` routes.
- `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` — the hosted database in production;
  if unset, the app uses a local `data/local.db` file.
- `GEMINI_API_BASE` — optional override of the Gemini endpoint (defaults to
  Google's); exists so the AI routes can be tested against a local mock. Leave
  unset normally.

## Notes

- `data/`, `.env`, and `node_modules/` are gitignored, so secrets and local data
  are never committed.
- The deployment uses one shared log (no accounts) — every visitor sees the same
  entries.
