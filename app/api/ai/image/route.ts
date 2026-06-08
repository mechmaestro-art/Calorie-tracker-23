import { NextRequest, NextResponse } from "next/server";
import { analyzeImage } from "@/lib/gemini";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Reject very large uploads before sending to Gemini.
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

// POST /api/ai/image
// Body: multipart/form-data with an `image` file field.
// Returns: AiNutritionResult (items[] + computed total + optional note)
export async function POST(req: NextRequest) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data with an `image` field" },
      { status: 400 }
    );
  }

  const file = form.get("image");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "An `image` file field is required" },
      { status: 400 }
    );
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json(
      { error: "Uploaded file must be an image" },
      { status: 400 }
    );
  }

  const bytes = await file.arrayBuffer();
  if (bytes.byteLength > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image too large (max 8 MB)" },
      { status: 413 }
    );
  }

  const base64 = Buffer.from(bytes).toString("base64");

  try {
    const result = await analyzeImage(base64, file.type);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "AI image lookup failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
