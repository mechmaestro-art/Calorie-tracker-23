"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FOODS } from "@/lib/foods";
import type { Food, LogEntry, Totals, AiFoodItem } from "@/lib/types";
import CalorieSummary from "@/components/CalorieSummary";
import FoodSearch from "@/components/FoodSearch";
import FoodList from "@/components/FoodList";
import DailyLog from "@/components/DailyLog";
import AiLookup from "@/components/AiLookup";

const DEFAULT_CALORIE_GOAL = 2000;
const GOAL_STORAGE_KEY = "calorie-tracker.daily-goal";

function toDateInputValue(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(() => toDateInputValue(new Date()));
  const [dailyGoal, setDailyGoal] = useState(DEFAULT_CALORIE_GOAL);

  const loadLog = useCallback(async (date: string) => {
    const r = await fetch(`/api/log?date=${encodeURIComponent(date)}`, {
      cache: "no-store",
    });
    if (!r.ok) throw new Error("Failed to load log");
    return (await r.json()) as LogEntry[];
  }, []);

  // Load the selected day's log from the database.
  useEffect(() => {
    let active = true;
    setLoading(true);

    loadLog(selectedDate)
      .then((data) => {
        if (active) setEntries(data);
      })
      .catch(() => {
        /* keep current entries on failure */
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadLog, selectedDate]);

  useEffect(() => {
    const savedGoal = window.localStorage.getItem(GOAL_STORAGE_KEY);
    const parsedGoal = savedGoal ? Number(savedGoal) : NaN;
    if (Number.isFinite(parsedGoal) && parsedGoal > 0) {
      setDailyGoal(Math.round(parsedGoal));
    }
  }, []);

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

  function updateDailyGoal(goal: number) {
    const nextGoal = Math.max(1, Math.min(9999, Math.round(goal || DEFAULT_CALORIE_GOAL)));
    setDailyGoal(nextGoal);
    window.localStorage.setItem(GOAL_STORAGE_KEY, String(nextGoal));
  }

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
      body: JSON.stringify({ ...item, date: selectedDate }),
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
    setEntries(await loadLog(selectedDate));
  }

  async function removeFood(id: number) {
    // Optimistic update, rolled back if the request fails.
    const prev = entries;
    setEntries((curr) => curr.filter((e) => e.id !== id));
    const res = await fetch(`/api/log/${id}`, { method: "DELETE" });
    if (!res.ok) setEntries(prev);
  }

  const dateLabel = new Date(`${selectedDate}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const today = toDateInputValue(new Date());
  const isToday = selectedDate === today;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Calorie Tracker</h1>
          <p className="text-sm text-slate-500">
            {dateLabel}
            {!isToday ? " (selected day)" : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || today)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            aria-label="Choose log date"
          />
          {!isToday && (
            <button
              onClick={() => setSelectedDate(today)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
            >
              Today
            </button>
          )}
        </div>
      </header>

      <CalorieSummary
        totals={totals}
        count={entries.length}
        goal={dailyGoal}
        onGoalChange={updateDailyGoal}
      />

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
          Day log
        </h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading...</p>
        ) : (
          <DailyLog entries={entries} onRemove={removeFood} />
        )}
      </section>

      <footer className="mt-12 text-center text-xs text-slate-400">
        Data saved locally - AI estimates via Gemini
      </footer>
    </main>
  );
}
