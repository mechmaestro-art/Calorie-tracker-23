import type { AiFoodItem, AiNutritionResult, Totals } from "./types";

// Thin wrapper around the Gemini REST API. Uses plain fetch (no SDK) to keep the
// project dependency-free, matching the rest of the app.
//
// Model is fixed to gemini-2.5-flash-lite. The base URL is overridable via
// GEMINI_API_BASE so the routes can be tested against a local mock without
// hitting the real API; in normal use it defaults to Google's endpoint.

const MODEL = "gemini-2.5-flash-lite";
const BASE =
  process.env.GEMINI_API_BASE ?? "https://generativelanguage.googleapis.com";

const SYSTEM_PROMPT =
  "You are a nutrition estimation assistant. Given a text description or a photo " +
  "of a meal, identify each distinct food item and estimate its nutrition. Always " +
  "respond with JSON matching the provided schema. Estimate a realistic serving " +
  "size for each item and give calories (kcal) and protein, carbs, and fat in " +
  "grams as numbers. If unsure, give your best reasonable estimate rather than " +
  'refusing. Use the "note" field for important caveats such as portion assumptions.';

// OpenAPI-subset schema Gemini uses to force structured JSON output.
const responseSchema = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          servingSize: { type: "string" },
          calories: { type: "number" },
          protein: { type: "number" },
          carbs: { type: "number" },
          fat: { type: "number" },
        },
        required: ["name", "servingSize", "calories", "protein", "carbs", "fat"],
      },
    },
    note: { type: "string" },
  },
  required: ["items"],
};

interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

function round1(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.round(v * 10) / 10 : 0;
}

function normalizeItem(raw: Partial<AiFoodItem>): AiFoodItem {
  return {
    name: String(raw?.name ?? "Unknown"),
    servingSize: String(raw?.servingSize ?? ""),
    calories: round1(raw?.calories),
    protein: round1(raw?.protein),
    carbs: round1(raw?.carbs),
    fat: round1(raw?.fat),
  };
}

function sumTotals(items: AiFoodItem[]): Totals {
  // Compute the total ourselves rather than trusting the model to add correctly.
  const t = items.reduce(
    (acc, i) => ({
      calories: acc.calories + i.calories,
      protein: acc.protein + i.protein,
      carbs: acc.carbs + i.carbs,
      fat: acc.fat + i.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
  return {
    calories: round1(t.calories),
    protein: round1(t.protein),
    carbs: round1(t.carbs),
    fat: round1(t.fat),
  };
}

async function callGemini(parts: GeminiPart[]): Promise<AiNutritionResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set in the environment");

  const url = `${BASE}/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(
    key
  )}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.2,
      },
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gemini API error ${res.status}: ${detail.slice(0, 500)}`);
  }

  const data = await res.json();
  const parts_ = data?.candidates?.[0]?.content?.parts;
  const text: string | undefined = Array.isArray(parts_)
    ? parts_.find((p: GeminiPart) => typeof p.text === "string")?.text
    : undefined;

  if (!text) throw new Error("Gemini returned no text content");

  let parsed: { items?: Partial<AiFoodItem>[]; note?: string };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Could not parse Gemini JSON output");
  }

  const items = Array.isArray(parsed.items) ? parsed.items.map(normalizeItem) : [];
  return { items, total: sumTotals(items), note: parsed.note };
}

// Estimate nutrition from a free-text meal description.
export function analyzeText(description: string): Promise<AiNutritionResult> {
  return callGemini([
    { text: `Identify and estimate nutrition for this meal: ${description}` },
  ]);
}

// Estimate nutrition from a meal photo (base64-encoded image bytes).
export function analyzeImage(
  base64: string,
  mimeType: string
): Promise<AiNutritionResult> {
  return callGemini([
    {
      text: "Identify the foods in this meal photo and estimate the nutrition for each item.",
    },
    { inlineData: { mimeType, data: base64 } },
  ]);
}
