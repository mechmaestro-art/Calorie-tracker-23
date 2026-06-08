# 2026-06-08 — Initial build

First build of the calorie tracker, from an empty folder to a working app.

## What was built

A single-page Next.js app that lets you search a catalog of common foods, add
them to a daily log with one click, and track running calorie and macro totals.
The log persists across refreshes via a server-side file store.

Delivered:

- Next.js 14 (App Router) + TypeScript + Tailwind CSS project scaffold.
- Static food catalog of 26 common foods (`lib/foods.ts`), each with calories,
  protein, carbs, fat, and a serving size.
- Persistence layer (`lib/store.ts`) backed by `data/food-log.json`.
- API routes: `GET`/`POST /api/log` and `DELETE /api/log/:id`.
- UI: calorie/macro summary, food search, catalog grid, and daily log, composed
  in `app/page.tsx`.
- Documentation: `CLAUDE.md` and this decision log.

## Architecture

```
Browser (app/page.tsx, client component)
   │  fetch()
   ▼
API routes (app/api/log/*)  ──►  lib/store.ts  ──►  data/food-log.json
```

- The page is a client component holding the day's entries in React state.
  Totals are derived with `useMemo`; the food catalog is filtered client-side.
- Adds/deletes call the API, which reads/writes the JSON file. Deletes are
  optimistic in the UI and roll back on failure.
- The catalog is static TS, not stored in the DB. Logged entries snapshot the
  food's nutrition so later catalog edits don't rewrite history.

## Key technical decisions

### Next.js App Router with co-located API routes
One project serves both the UI and the persistence API. Route handlers run
server-side, keeping file I/O off the client. **Why:** the brief asked for
Next.js + TS + Tailwind and server-side persistence; the App Router is the
current default and keeps everything in one place.

### Persistence: file-backed JSON store, not SQLite
Originally planned with `better-sqlite3` to give a "real" local database. During
verification, `better-sqlite3` failed to install in the build/verification
environment: it has no usable prebuilt binary for this Node/OS combo and the
sandbox proxy blocks node-gyp from downloading Node headers (403 on
`nodejs.org/.../headers.tar.gz`), so the native compile fails. That's also a
portability risk on any machine lacking a build toolchain.

**Decision:** switch to a zero-dependency, server-side JSON file store
(`lib/store.ts` → `data/food-log.json`). It still satisfies the requirement —
persistence across refreshes via a local file written by the server — installs
instantly, needs no native build, and runs identically on every OS. All database
access is funneled through three functions (`getEntries`, `addEntry`,
`deleteEntry`), so moving to SQLite/Postgres later is a localized change. A
compatibility shim at `lib/db.ts` re-exports the store.

**Trade-off:** a JSON file has no concurrent-write safety or query engine. For a
single-user, single-page app that's irrelevant; if history grows large or
multi-device sync is needed, revisit SQLite.

### Nutrition snapshot on log
Log entries copy the food's nutrition values at insert time rather than
referencing a catalog ID. **Why:** keeps historical totals stable if the catalog
is ever edited, and lets future custom/one-off foods coexist without a catalog
entry.

### Static catalog in TypeScript
The 26 foods live in a typed array, not the database. **Why:** it's reference
data that ships with the app and never changes at runtime; keeping it in code is
simpler and type-safe, and avoids seeding a database on first run.

### Next.js pinned to a patched 14.2.x
Started on `next@14.2.5`, which npm flagged for a security advisory. Bumped to
`next@14.2.35` (latest patched 14.2.x) to stay on the App Router major while
clearing the warning.

### Date-keyed storage from day one
Entries store a `log_date` and the API accepts a `?date=` parameter, even though
the UI only shows "today" right now. **Why:** it makes adding a date picker /
history view later a UI-only change, no data migration.

## Verification performed

- `npm install` completes cleanly with no native build step (~11s).
- Dev server boots and compiles without errors (`✓ Ready`, `✓ Compiled /`).
- Homepage returns HTTP 200, server-renders the title and food catalog.
- API round-trip exercised end to end: GET empty → POST two foods → GET both
  (newest first) → DELETE one → GET remainder, with `data/food-log.json`
  reflecting each change.

## Known limitations / next steps

- Quantity is fixed at one serving per add (no multiplier yet).
- Only today is viewable in the UI (store/API already support other dates).
- No custom-food entry form yet.
- The `GEMINI_API_KEY` in `.env` is reserved but unused — earmarked for a future
  natural-language food-entry feature.
