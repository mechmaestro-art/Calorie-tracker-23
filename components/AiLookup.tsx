"use client";

import { useRef, useState } from "react";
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
  const fileRef = useRef<HTMLInputElement>(null);

  function switchMode(next: "text" | "image") {
    setMode(next);
    setError(null);
    setResult(null);
  }

  async function estimate() {
    setLoading(true);
    setError(null);
    setResult(null);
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
        setError("Couldn't identify any foods. Try rephrasing or another photo.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error — is the app still running?");
    } finally {
      setLoading(false);
    }
  }

  async function addAll() {
    if (!result) return;
    setAdding(true);
    try {
      await onAddItems(result.items);
      setResult(null);
      setDescription("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      {/* Mode toggle */}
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

      {/* Input */}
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
        {loading ? "Estimating…" : "Estimate nutrition"}
      </button>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Preview */}
      {result && (
        <div className="mt-4 rounded-lg border border-slate-200">
          <ul className="divide-y divide-slate-100">
            {result.items.map((item, i) => (
              <li key={i} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.servingSize} · P{item.protein} C{item.carbs} F{item.fat}
                  </p>
                </div>
                <span className="flex-none text-sm font-semibold text-slate-700">
                  {Math.round(item.calories)} kcal
                </span>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-3 py-2">
            <span className="text-sm font-semibold text-slate-900">
              Total: {Math.round(result.total.calories)} kcal
            </span>
            <span className="text-xs text-slate-500">
              P{result.total.protein} C{result.total.carbs} F{result.total.fat}
            </span>
          </div>

          {result.note && (
            <p className="px-3 py-2 text-xs italic text-slate-500">{result.note}</p>
          )}

          <div className="flex gap-2 p-3">
            <button
              onClick={addAll}
              disabled={adding}
              className="flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
            >
              {adding
                ? "Adding…"
                : `Add ${result.items.length} ${
                    result.items.length === 1 ? "item" : "items"
                  } to log`}
            </button>
            <button
              onClick={() => setResult(null)}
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
