# 2026-06-08 — Hosted persistence (Turso) + Vercel deployment

Prepared the app to be shared publicly (and used on mobile) by replacing the
local file store with a hosted database, and documented the deploy.

## What changed

- `lib/store.ts` — rewritten to use libSQL (`@libsql/client`) instead of a JSON
  file. The three data functions (`getEntries`, `addEntry`, `deleteEntry`) are now
  **async**. Schema is created on demand (`CREATE TABLE IF NOT EXISTS`, cached).
- `app/api/log/route.ts` and `app/api/log/[id]/route.ts` — now `await` the store.
- `package.json` — added `@libsql/client`.
- `DEPLOYMENT.md` — step-by-step: create Turso DB → push to GitHub → import to
  Vercel → set env vars → deploy.
- `CLAUDE.md` — persistence section, env vars, and "how to run" updated.

The frontend, the food catalog, and the AI routes are unchanged.

## Why this was needed

Vercel (the chosen host) runs serverless functions on an ephemeral filesystem:
files written at runtime don't persist and aren't shared between instances. The
previous JSON-file store works locally but would silently lose data in production.
A hosted database is required for a real shared deployment.

## Key technical decisions

### Turso (libSQL) over Postgres options
Picked Turso because it's SQLite-compatible — the same model the project started
with — so the schema and queries carried over almost verbatim. It also installs
from **prebuilt binaries** (verified: no native compile, unlike `better-sqlite3`
earlier), connects to the remote DB over HTTP (serverless-friendly, no connection
pooling headaches), and has a generous free tier. Neon/Supabase (Postgres) would
also work but would mean a SQL dialect change and more moving parts than this
app needs.

### One config, two environments (file fallback)
`store.ts` reads `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN`. If they're unset it
falls back to a local file (`file:./data/local.db`). **Why:** production uses
Turso by setting the env vars; local `npm run dev` keeps working with zero setup.
Same code path both ways, so what we test locally is what runs in prod.

### Async store + `RETURNING *`
Network DB calls are async, so the data functions became promises and the routes
now await them (they were already `async`). `INSERT … RETURNING *` returns the new
row (with its generated `id` and `created_at`) in one round trip instead of a
follow-up `SELECT`.

### Keep `lib/db.ts` shim
`lib/db.ts` still re-exports the store functions, so any older import path keeps
working. No callers depend on it today, but it's harmless and cheap to keep.

### Shared log, by design (for now)
No auth was added: every visitor reads/writes the same `food_log` table. This
matches the user's choice for this step. Per-user separation (a device id or
light auth) is a clean follow-up if needed, isolated to the store and a request
header/cookie.

## Verification performed

Ran the dev server against a **local libSQL file DB** (env vars unset — the exact
fallback path, and the same client/queries Turso uses remotely):

- `GET /api/log` empty → `[]`.
- `POST` two foods → rows returned with generated `id` and `created_at`.
- `GET` → both, newest first.
- `DELETE /api/log/1` → `{ ok: true }`; subsequent `GET` shows the remainder.
- Homepage renders (HTTP 200); `/`, `/api/log`, `/api/log/[id]` all compiled clean.
- `data/local.db` written to disk, confirming persistence.

Also confirmed earlier that `@libsql/client` installs from prebuilt binaries in a
clean environment (no build toolchain needed) and passes a standalone CRUD test.

Not exercised here: the live connection to a hosted Turso instance and the live
Gemini call (sandbox blocks outbound network). Both run unchanged on Vercel /
the user's machine; the database client and queries themselves are covered by the
local libSQL run above.

## Next steps

- Follow `DEPLOYMENT.md` to go live.
- Optional later: per-person logs; a serving-size multiplier; PWA manifest for a
  nicer "Add to Home Screen" experience.
