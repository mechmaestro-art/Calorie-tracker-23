# 2026-06-08 — Wire AI lookup into the UI

Connected the previously backend-only Gemini routes to the frontend. Users can
now estimate nutrition by description or photo and add the results to the log.

## What was added

- `components/AiLookup.tsx` — a self-contained panel with a Describe / Photo
  toggle. "Describe" posts a text description to `/api/ai/text`; "Photo" posts a
  file to `/api/ai/image`. It previews the returned items (with a server-summed
  total and any model note), then offers "Add … items to log" or "Discard".
- `app/page.tsx` — renders `<AiLookup>` in a new "Estimate with AI" section above
  the catalog, and gained an `addAiItems` handler that persists each estimated
  item and refreshes the log. The catalog/search/log flow is unchanged.
- `CLAUDE.md` updated (feature description, component tree, next steps).

## Key technical decisions

### Reuse the existing log endpoint, no new API
AI-estimated items are added by POSTing each one to the existing `POST /api/log`.
**Why:** an `AiFoodItem` has the same fields as a catalog `Food` (name, serving
size, calories, macros), so no new route or data path was needed — the AI panel
feeds the same persistence layer as the catalog buttons. This was a deliberate
design choice back when the AI response shape was defined.

### Shared `postItem`, then refresh for batches
`page.tsx` has one `postItem` helper. Single catalog adds prepend the created row
optimistically; AI adds (a batch) POST each item and then re-fetch the log.
**Why refresh for batches:** it's simpler and guarantees the displayed list and
totals match exactly what was persisted, which matters more when adding several
items at once. The slight extra GET is negligible for a local app.

### Preview before commit
The AI result is shown for review and only written to the log when the user
clicks "Add". **Why:** AI estimates are approximate, so the user should confirm
(and can discard a bad estimate) rather than have items silently appended.

### Keep the panel presentational; page owns persistence
`AiLookup` calls the AI routes and manages its own input/preview/loading/error
state, but delegates the actual log-write to an `onAddItems` callback from the
page. **Why:** keeps all database/state mutation in one place (`page.tsx`) and
makes the component easy to reason about and reuse.

### Client-side guards mirror the server
The panel blocks empty descriptions / missing files and surfaces the route's
error JSON. **Why:** faster feedback, and it complements (doesn't replace) the
server-side validation already in the routes.

## Verification performed

Ran the dev server against the local mock Gemini server and confirmed:

- Homepage returns HTTP 200 and server-renders the new AI panel (Describe / Photo
  toggle, "Estimate nutrition" button) alongside the unchanged catalog and log.
- No build/compile errors; `/`, `/api/ai/text`, and `/api/log` all compiled.
- Full path end to end: `POST /api/ai/text` returned 3 items; emulating the
  panel's "Add" by POSTing each item to `/api/log` resulted in 3 persisted log
  entries.

Not exercised here: real browser clicks and the live Google call (sandbox blocks
outbound network). The button handlers are thin wrappers over the routes and
state already verified.

## Notes / next steps

- The AI key remains server-side only; the browser only ever talks to our own
  `/api/ai/*` routes.
- Natural follow-ups: a per-item review (edit/deselect) in the preview, and a
  serving-size multiplier applied before adding.
