import type { Totals } from "@/lib/types";

function Macro({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-2xl font-semibold text-slate-900">
        {Math.round(value)}
        <span className="text-sm font-normal text-slate-500">{unit}</span>
      </span>
      <span className="text-xs uppercase tracking-wide text-slate-500">{label}</span>
    </div>
  );
}

export default function CalorieSummary({
  totals,
  count,
  goal,
  onGoalChange,
}: {
  totals: Totals;
  count: number;
  goal: number;
  onGoalChange: (goal: number) => void;
}) {
  const roundedCalories = Math.round(totals.calories);
  const remaining = goal - roundedCalories;
  const progress = Math.min(100, Math.max(0, (roundedCalories / goal) * 100));
  const remainingLabel =
    remaining >= 0 ? `${remaining} kcal left` : `${Math.abs(remaining)} kcal over`;

  return (
    <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white shadow-lg">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-50">Day total</p>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-5xl font-bold leading-none">{roundedCalories}</span>
            <span className="pb-1 text-lg text-emerald-50">kcal</span>
          </div>
          <p className="mt-1 text-sm text-emerald-50">
            {count} {count === 1 ? "item" : "items"} logged
          </p>
        </div>

        <label className="w-full rounded-xl bg-white/15 p-3 text-sm sm:w-40">
          <span className="block text-xs font-semibold uppercase tracking-wide text-emerald-50">
            Daily goal
          </span>
          <input
            type="number"
            min={1}
            max={9999}
            value={goal}
            onChange={(e) => onGoalChange(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-white/30 bg-white/95 px-3 py-2 font-semibold text-slate-900 outline-none transition focus:border-white focus:ring-2 focus:ring-white/40"
            aria-label="Daily calorie goal"
          />
        </label>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-sm font-medium text-emerald-50">
          <span>{remainingLabel}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/25">
          <div
            className="h-full rounded-full bg-white transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-white/95 p-4 text-slate-900">
        <Macro label="Protein" value={totals.protein} unit="g" />
        <Macro label="Carbs" value={totals.carbs} unit="g" />
        <Macro label="Fat" value={totals.fat} unit="g" />
      </div>
    </div>
  );
}
