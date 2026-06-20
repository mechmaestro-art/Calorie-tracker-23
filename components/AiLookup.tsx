"use client";

import { useMemo, useRef, useState } from "react";
import type { AiFoodItem, AiNutritionResult } from "@/lib/types";

export default function AiLookup({
  onAddItems,
}: {
  onAddItems: (items: AiFoodItem[]) => Promise<void>;
}) {
  const [mode, setMode] = useState<"text" | "image">("text");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiNutritionResult | null>(null);
  const [selectedIndexes, setSelectedIndexes] = useState<Set<number>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);

  const selectedItems = useMemo(() => {
    if (!result) return [];
    return result.items.filter((_, index) => selectedIndexes.has(index));
  }, [result, selectedIndexes]);
  const selectedTotal = useMemo(
    () =>
      selectedItems.reduce(
        (total, item) => ({
          calories: total.calories + item.calories,
          protein: total.protein + item.protein,
          carbs: total.carbs + item.carbs,
          fat: total.fat + item.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [selectedItems]
  );

  function switchMode(next: "text" | "image") {
    setMode(next);
    setError(null);
    setResult(null);
    setSelectedIndexes(new Set());
  }

  function setLookupResult(data: AiNutritionResult) {
    setResult(data);
    setSelectedIndexes(new Set(data.items.map((_, index) => index)));
  }

  function toggleItem(index: number) {
    setSelectedIndexes((current) => {
      const next = new Set(current);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  async function estimate() {
    setLoading(true);
    setError(null);
    setResult(null);
    setSelectedIndexes(new Set());
    try {
      let res: Response;
      if (mode === "text") {
        if (!description.trim()) {
          setError("Describe what you ate first.");
          return;
        }
        res = await fetch("/api/ai/text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description: description.trim() }),
        });
      } else {
        if (!file) {
          setError("Choose a photo first.");
          return;
        }
        const fd = new FormData();
        fd.append("image", file);
        res = await fetch("/api/ai/image", { method: "POST", body: fd });
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Lookup failed. Please try again.");
        return;
      }
      if (!data.items || data.items.length === 0) {
        setError("Could not identify any foods. Try rephrasing or another photo.");
        return;
      }
      setLookupResult(data);
    } catch {
      setError("Network error - is the app still running?");
    } finally {
      setLoading(false);
    }
  }

  async function addSelected() {
    if (selectedItems.length === 0) return;
    setAdding(true);
    try {
      await onAddItems(selectedItems);
      setResult(null);
      setSelectedIndexes(new Set());
      setDescription("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 inline-flex rounded-lg bg-slate-100 p-0.5 text-sm">
        <button
          onClick={() => switchMode("text")}
          className={`rounded-md px-3 py-1.5 font-medium transition ${
            mode === "text"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Describe
        </button>
        <button
          onClick={() => switchMode("image")}
          className={`rounded-md px-3 py-1.5 font-medium transition ${
            mode === "image"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Photo
        </button>
      </div>

      {mode === "text" ? (
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="e.g. grilled chicken with rice and a side salad"
          className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
        />
      ) : (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-emerald-700 hover:file:bg-emerald-100"
        />
      )}

      <button
        onClick={estimate}
        disabled={loading}
        className="mt-3 w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Estimating..." : "Estimate nutrition"}
      </button>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 rounded-lg border border-slate-200">
          <ul className="divide-y divide-slate-100">
            {result.items.map((item, index) => {
              const selected = selectedIndexes.has(index);
              return (
                <li key={`${item.name}-${index}`} className="flex items-center gap-3 p-3">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleItem(index)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    aria-label={`Include ${item.name}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.servingSize} - P{item.protein} C{item.carbs} F{item.fat}
                    </p>
                  </div>
                  <span className="flex-none text-sm font-semibold text-slate-700">
                    {Math.round(item.calories)} kcal
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-3 py-2">
            <span className="text-sm font-semibold text-slate-900">
              Selected: {Math.round(selectedTotal.calories)} kcal
            </span>
            <span className="text-xs text-slate-500">
              P{Math.round(selectedTotal.protein)} C{Math.round(selectedTotal.carbs)} F
              {Math.round(selectedTotal.fat)}
            </span>
          </div>

          {result.note && (
            <p className="px-3 py-2 text-xs italic text-slate-500">{result.note}</p>
          )}

          <div className="flex gap-2 p-3">
            <button
              onClick={addSelected}
              disabled={adding || selectedItems.length === 0}
              className="flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {adding
                ? "Adding..."
                : `Add ${selectedItems.length} ${
                    selectedItems.length === 1 ? "item" : "items"
                  } to log`}
            </button>
            <button
              onClick={() => {
                setResult(null);
                setSelectedIndexes(new Set());
              }}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Discard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
