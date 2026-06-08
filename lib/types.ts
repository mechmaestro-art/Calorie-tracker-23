// Shared types for the calorie tracker.

// A food item from the static catalog (per single serving).
export interface Food {
  id: string;
  name: string;
  servingSize: string;
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
}

// A row stored in the SQLite food_log table.
// Snapshot of the food's nutrition at the time it was logged, so edits to
// the catalog never retroactively change historical entries.
export interface LogEntry {
  id: number;
  name: string;
  serving_size: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  log_date: string; // YYYY-MM-DD
  created_at: string;
}

export interface Totals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

// A single food item estimated by the AI nutrition lookup (text or image).
export interface AiFoodItem {
  name: string;
  servingSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

// The structured result returned by the /api/ai/* routes.
export interface AiNutritionResult {
  items: AiFoodItem[];
  total: Totals;
  note?: string; // optional caveats from the model (e.g. portion assumptions)
}
