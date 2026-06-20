"use client";

import type { LogEntry } from "@/lib/types";

export default function DailyLog({
  entries,
  onRemove,
}: {
  entries: LogEntry[];
  onRemove: (id: number) => void;
}) {
  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
        <p className="text-sm text-slate-500">
          Nothing logged yet. Add a food to get started.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-center justify-between gap-3 p-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">{entry.name}</p>
            <p className="text-xs text-slate-500">
              {entry.serving_size} - P{entry.protein} C{entry.carbs} F{entry.fat}
            </p>
          </div>
          <div className="flex flex-none items-center gap-3">
            <span className="text-sm font-semibold text-slate-700">
              {Math.round(entry.calories)} kcal
            </span>
            <button
              onClick={() => onRemove(entry.id)}
              aria-label={`Remove ${entry.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-50 hover:text-red-500"
            >
              x
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
