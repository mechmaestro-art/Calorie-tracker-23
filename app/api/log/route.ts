import { NextRequest, NextResponse } from "next/server";
import { getEntries, addEntry } from "@/lib/store";

// Never cache: the log changes on every add/remove.
export const dynamic = "force-dynamic";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// GET /api/log?date=YYYY-MM-DD  -> entries for that day (defaults to today)
export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") ?? today();
  return NextResponse.json(await getEntries(date));
}

// POST /api/log  -> add an entry, returns the created row
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, servingSize, calories, protein, carbs, fat } = body;

  if (typeof name !== "string" || typeof calories !== "number") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const entry = await addEntry({
    name,
    serving_size: typeof servingSize === "string" ? servingSize : "",
    calories,
    protein: protein ?? 0,
    carbs: carbs ?? 0,
    fat: fat ?? 0,
    log_date: typeof body.date === "string" ? body.date : today(),
  });

  return NextResponse.json(entry, { status: 201 });
}
