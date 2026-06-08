# Deploying the Calorie Tracker (share it on the web / mobile)

This puts the app online at a public URL that anyone can open in a phone browser.
The app is already mobile-responsive, so no extra mobile work is needed — it just
needs hosting plus a hosted database.

**Stack:** [Vercel](https://vercel.com) for hosting (free), [Turso](https://turso.tech)
for the database (free). Both have no-credit-card free tiers.

> **Why a hosted database?** Vercel runs your code on a temporary filesystem that
> resets between requests, so the local `data/` file can't persist there. Turso is
> a hosted SQLite database the app talks to instead. The code already supports
> this — set two environment variables and it uses Turso automatically.

> **Heads up — one shared log.** There are no accounts, so *everyone who opens the
> link shares the same daily log*. That's expected for now. Tell me if you want
> separate per-person logs later.

---

## Step 1 — Create the Turso database

1. Go to https://turso.tech and sign up (you can sign in with GitHub).
2. Create a new database (any name, e.g. `calorie-tracker`). Pick the region
   closest to you.
3. From the database's page, get two values and copy them somewhere safe:
   - the **Database URL** (looks like `libsql://calorie-tracker-you.turso.io`)
   - a new **auth token** (there's a "Create token" / "Generate token" button)

You don't need to create any tables — the app creates them automatically on first
use.

## Step 2 — Put the project on GitHub

Vercel deploys from a Git repository. In a terminal, inside the project folder:

```bash
git init
git add .
git commit -m "Calorie tracker"
```

Then create an empty repository on https://github.com (no README), and run the
two commands GitHub shows you, which look like:

```bash
git remote add origin https://github.com/<your-username>/calorie-tracker.git
git branch -M main
git push -u origin main
```

Your `.env` (with the Gemini key) and `data/` are gitignored, so secrets and local
data are **not** uploaded — that's intentional.

## Step 3 — Import into Vercel

1. Go to https://vercel.com and sign up (sign in with GitHub).
2. Click **Add New… → Project**, then import the `calorie-tracker` repo.
3. Vercel auto-detects Next.js — leave the build settings as they are.
4. **Before clicking Deploy**, open the **Environment Variables** section and add
   three variables:

   | Name                  | Value                                             |
   | --------------------- | ------------------------------------------------- |
   | `GEMINI_API_KEY`      | your Gemini API key (from your local `.env`)       |
   | `TURSO_DATABASE_URL`  | the `libsql://…` URL from Step 1                   |
   | `TURSO_AUTH_TOKEN`    | the auth token from Step 1                         |

5. Click **Deploy** and wait a minute.

## Step 4 — Open it

Vercel gives you a URL like `https://calorie-tracker-xxxx.vercel.app`. Open it on
your phone, or send the link to anyone — it works in any mobile browser. On a
phone you can also use the browser's **"Add to Home Screen"** to get an app-like
icon.

---

## Updating the app later

Any time you change the code, just:

```bash
git add .
git commit -m "what changed"
git push
```

Vercel automatically rebuilds and redeploys on every push.

## Running locally (unchanged)

Locally you don't need Turso at all. With `TURSO_DATABASE_URL` unset, the app
falls back to a SQLite file at `data/local.db`:

```bash
npm install
npm run dev      # http://localhost:3000
```

To test against your real Turso database locally instead, put the same three
variables in your `.env` file.

## Notes & troubleshooting

- **Keep your tokens secret.** They live only in your local `.env` and in Vercel's
  Environment Variables — never commit them. If a token leaks, rotate it in Turso
  and update Vercel.
- **AI lookups not working in production?** Make sure `GEMINI_API_KEY` is set in
  Vercel (Project → Settings → Environment Variables) and redeploy.
- **Log empty / not saving in production?** Check `TURSO_DATABASE_URL` and
  `TURSO_AUTH_TOKEN` are set correctly in Vercel, then redeploy.
- **Free-tier limits** are generous for personal use; see Turso and Vercel
  dashboards for current usage.
