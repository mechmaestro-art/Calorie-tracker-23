# 2026-06-08 — Gemini nutrition API (backend)

Added AI-powered nutrition lookup to the backend. No frontend changes — these
routes are ready for the UI to call in the next step.

## What was added

- `lib/gemini.ts` — a small Gemini REST client with the nutrition prompt, the
  structured-output schema, response parsing, and server-side total computation.
  Exposes `analyzeText(description)` and `analyzeImage(base64, mimeType)`.
- `app/api/ai/text/route.ts` — `POST /api/ai/text`, JSON body `{ description }`.
- `app/api/ai/image/route.ts` — `POST /api/ai/image`, `multipart/form-data` with
  an `image` file.
- New types in `lib/types.ts`: `AiFoodItem` and `AiNutritionResult`.
- `CLAUDE.md` updated (tech stack, folder tree, API table, next steps).

Both routes return an `AiNutritionResult`: a list of `items` (each with name,
serving size, calories, protein, carbs, fat), a `total` summed server-side, and
an optional `note`. The `items` shape deliberately matches the food-log fields so
the UI can drop them straight into the log later.

## Key technical decisions

### Call Gemini over REST with `fetch`, no SDK
Used the `generateContent` REST endpoint directly instead of adding
`@google/generative-ai`. **Why:** keeps the project dependency-free and
install-light (consistent with the JSON-store decision), and the request we need
is a single POST. Trade-off: we hand-build the request/response shapes instead of
getting typed SDK helpers — acceptable for two endpoints.

### Model fixed to `gemini-2.5-flash-lite`
As specified. It's the cheapest/fastest tier and plenty for short nutrition
estimates. The model name lives in one constant in `lib/gemini.ts`.

### Structured output via `responseSchema`
The request sets `responseMimeType: "application/json"` plus a `responseSchema`,
so Gemini returns JSON in a fixed shape rather than prose we'd have to scrape.
`temperature` is low (0.2) for steadier estimates. We still defensively
`JSON.parse` and normalize every field (coerce non-numbers to 0, round to 1
decimal) in case the model deviates.

### Totals computed server-side, not by the model
The route sums `items` itself rather than trusting a model-provided total. **Why:**
LLMs are unreliable at arithmetic; deriving the total guarantees it matches the
line items the user sees.

### Image handling: multipart upload, base64 inline to Gemini
The image route reads `formData()`, validates the field is an image and ≤ 8 MB,
then base64-encodes the bytes into Gemini's `inlineData` part. **Why multipart
instead of a base64 JSON body:** it's the natural fit for a browser file input,
avoids a ~33% base64 size bloat over the wire from the browser, and lets us
enforce a size cap before doing any work.

### Overridable base URL (`GEMINI_API_BASE`)
`lib/gemini.ts` reads the API base from `GEMINI_API_BASE`, defaulting to Google's
endpoint. **Why:** the dev sandbox blocks outbound internet, so this let the
routes be verified end-to-end against a local mock that returns a Gemini-shaped
response. In normal use the variable is unset and the real endpoint is used.

### Error and validation behavior
Bad input returns `400` (missing/empty `description`, missing/non-image file);
oversized images return `413`; any Gemini/parse failure returns `502` with the
error message. The frontend can surface these directly.

## Verification performed

Ran the dev server against a local mock Gemini server (via `GEMINI_API_BASE`) and
exercised both routes:

- `POST /api/ai/text` with a description → 200 with `items` and a correct
  server-summed `total` (e.g. 248 + 205 + 33 = 486 kcal).
- `POST /api/ai/text` with no description → 400.
- `POST /api/ai/image` with a PNG upload → 200 with the same structured result
  (confirms `formData` parsing and base64 encoding).
- `POST /api/ai/image` with a non-image field → 400.
- Both routes compiled with no errors.

Not verifiable in the sandbox: the actual network call to Google
(`generativelanguage.googleapis.com` is blocked by the sandbox allowlist). That
path runs unchanged on a normal machine; the request construction and response
handling around it are covered by the mock test above.

## Notes / next steps

- Frontend is intentionally untouched. Next step: add a description input and a
  photo upload that call these routes, preview the returned items, and let the
  user add them to the log.
- The key is read from `.env` as `GEMINI_API_KEY`; it is server-side only (no
  `NEXT_PUBLIC_` prefix) so it is never exposed to the browser.
