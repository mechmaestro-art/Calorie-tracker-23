import { NextRequest, NextResponse } from "next/server";
import { analyzeText } from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// POST /api/ai/text
// Body: { "description": "grilled chicken with rice and salad" }
// Returns: AiNutritionResult (items[] + computed total + optional note)
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON body" }, { status: 400 });
  }

  const description = (body as { description?: unknown })?.description;
  if (typeof description !== "string" || !description.trim()) {
    return NextResponse.json(
      { error: "`description` is required and must be a non-empty string" },
      { status: 400 }
    );
  }

  try {
    const result = await analyzeText(description.trim());
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI lookup failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
