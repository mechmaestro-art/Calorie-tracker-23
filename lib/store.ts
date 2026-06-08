import { createClient, type Client } from "@libsql/client";
import fs from "fs";
import path from "path";
import type { LogEntry } from "./types";

// Persistence via libSQL (Turso). This is the only database touchpoint in the app.
//
// - In production (Vercel) set TURSO_DATABASE_URL (libsql://...) and
//   TURSO_AUTH_TOKEN. Data lives in your hosted Turso database and persists.
// - Locally, with neither env var set, it falls back to a SQLite file at
//   ./data/local.db so `npm run dev` works with no external setup.
//
// Why Turso/libSQL: Vercel's serverless filesystem is ephemeral, so the old
// JSON-file store wouldn't persist there. libSQL is SQLite-compatible (same
// shape as the original design), installs from prebuilt binaries (no native
// compile), and has a generous free tier.

const g = globalThis as unknown as { _libsql?: Client; _libsqlInit?: Promise<void> };

function getClient(): Client {
  if (!g._libsql) {
    const url = process.env.TURSO_DATABASE_URL ?? "file:./data/local.db";
    const authToken = process.env.TURSO_AUTH_TOKEN;

    // Ensure the directory exists for the local file fallback.
    if (url.startsWith("file:")) {
      const dir = path.dirname(url.slice("file:".length));
      if (dir && dir !== "." && !fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }

    g._libsql = createClient(authToken ? { url, authToken } : { url });
  }
  return g._libsql;
}

// Create the table once per process (cached promise).
function ensureSchema(): Promise<void> {
  if (!g._libsqlInit) {
    g._libsqlInit = getClient()
      .execute(
        `CREATE TABLE IF NOT EXISTS food_log (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          serving_size TEXT NOT NULL DEFAULT '',
          calories REAL NOT NULL,
          protein REAL NOT NULL DEFAULT 0,
          carbs REAL NOT NULL DEFAULT 0,
          fat REAL NOT NULL DEFAULT 0,
          log_date TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )`
      )
      .then(() => undefined);
  }
  return g._libsqlInit;
}

function toEntry(row: Record<string, unknown>): LogEntry {
  return {
    id: Number(row.id),
    name: String(row.name),
    serving_size: String(row.serving_size ?? ""),
    calories: Number(row.calories),
    protein: Number(row.protein),
    carbs: Number(row.carbs),
    fat: Number(row.fat),
    log_date: String(row.log_date),
    created_at: String(row.created_at),
  };
}

export async function getEntries(date: string): Promise<LogEntry[]> {
  await ensureSchema();
  const res = await getClient().execute({
    sql: "SELECT * FROM food_log WHERE log_date = ? ORDER BY id DESC",
    args: [date],
  });
  return res.rows.map((r) => toEntry(r as unknown as Record<string, unknown>));
}

export async function addEntry(
  input: Omit<LogEntry, "id" | "created_at">
): Promise<LogEntry> {
  await ensureSchema();
  const res = await getClient().execute({
    sql: `INSERT INTO food_log (name, serving_size, calories, protein, carbs, fat, log_date)
          VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`,
    args: [
      input.name,
      input.serving_size,
      input.calories,
      input.protein,
      input.carbs,
      input.fat,
      input.log_date,
    ],
  });
  return toEntry(res.rows[0] as unknown as Record<string, unknown>);
}

export async function deleteEntry(id: number): Promise<void> {
  await ensureSchema();
  await getClient().execute({
    sql: "DELETE FROM food_log WHERE id = ?",
    args: [id],
  });
}
