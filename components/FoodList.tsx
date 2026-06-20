"use client";

import type { Food } from "@/lib/types";

export default function FoodList({
  foods,
  onAdd,
}: {
  foods: Food[];
  onAdd: (food: Food) => void;
}) {
  if (foods.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
        No foods match your search.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {foods.map((food) => (
        <button
          key={food.id}
          onClick={() => onAdd(food)}
          className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:border-emerald-400 hover:shadow"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">{food.name}</p>
            <p className="text-xs text-slate-500">
              {food.servingSize} - {food.calories} kcal - P{food.protein} C{food.carbs} F{food.fat}
            </p>
          </div>
          <span className="ml-3 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-500 group-hover:text-white">
            +
          </span>
        </button>
      ))}
    </div>
  );
}
