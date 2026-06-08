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
}: {
  totals: Totals;
  count: number;
}) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white shadow-lg">
      <p className="text-sm font-medium text-emerald-50">Today&apos;s total</p>
      <div className="mt-1 flex items-end gap-2">
        <span className="text-5xl font-bold leading-none">
          {Math.round(totals.calories)}
        </span>
        <span className="pb-1 text-lg text-emerald-50">kcal</span>
      </div>
      <p className="mt-1 text-sm text-emerald-50">
        {count} {count === 1 ? "item" : "items"} logged
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-white/95 p-4 text-slate-900">
        <Macro label="Protein" value={totals.protein} unit="g" />
        <Macro label="Carbs" value={totals.carbs} unit="g" />
        <Macro label="Fat" value={totals.fat} unit="g" />
      </div>
    </div>
  );
}
