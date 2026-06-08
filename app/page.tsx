"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FOODS } from "@/lib/foods";
import type { Food, LogEntry, Totals, AiFoodItem } from "@/lib/types";
import CalorieSummary from "@/components/CalorieSummary";
import FoodSearch from "@/components/FoodSearch";
import FoodList from "@/components/FoodList";
import DailyLog from "@/components/DailyLog";
import AiLookup from "@/components/AiLookup";

export default function Home() {
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLog = useCallback(async () => {
    try {
      const r = await fetch("/api/log");
      const data: LogEntry[] = await r.json();
      setEntries(data);
    } catch {
      /* keep current entries on failure */
    }
  }, []);

  // Load today's log from the database on first render.
  useEffect(() => {
    loadLog().finally(() => setLoading(false));
  }, [loadLog]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FOODS;
    return FOODS.filter((f) => f.name.toLowerCase().includes(q));
  }, [query]);

  const totals = useMemo<Totals>(
    () =>
      entries.reduce<Totals>(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          protein: acc.protein + e.protein,
          carbs: acc.carbs + e.carbs,
          fat: acc.fat + e.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [entries]
  );

  // Shared add: works for catalog foods and AI-estimated items (same fields).
  async function postItem(item: {
    name: string;
    servingSize: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }): Promise<LogEntry | null> {
    const res = await fetch("/api/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    return res.ok ? ((await res.json()) as LogEntry) : null;
  }

  async function addFood(food: Food) {
    const created = await postItem(food);
    if (created) setEntries((prev) => [created, ...prev]);
  }

  // Add a batch of AI-estimated items, then refresh from the server so the
  // log reflects exactly what was persisted.
  async function addAiItems(items: AiFoodItem[]) {
    for (const item of items) {
      await postItem(item);
    }
    await loadLog();
  }

  async function removeFood(id: number) {
    // Optimistic update, rolled back if the request fails.
    const prev = entries;
    setEntries((curr) => curr.filter((e) => e.id !== id));
    const res = await fetch(`/api/log/${id}`, { method: "DELETE" });
    if (!res.ok) setEntries(prev);
  }

  const dateLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Calorie Tracker</h1>
        <p className="text-sm text-slate-500">{dateLabel}</p>
      </header>

      <CalorieSummary totals={totals} count={entries.length} />

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Estimate with AI
        </h2>
        <AiLookup onAddItems={addAiItems} />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Add from catalog
        </h2>
        <FoodSearch query={query} onChange={setQuery} />
        <div className="mt-3">
          <FoodList foods={filtered} onAdd={addFood} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Today&apos;s log
        </h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : (
          <DailyLog entries={entries} onRemove={removeFood} />
        )}
      </section>

      <footer className="mt-12 text-center text-xs text-slate-400">
        Data saved locally · AI estimates via Gemini
      </footer>
    </main>
  );
}
