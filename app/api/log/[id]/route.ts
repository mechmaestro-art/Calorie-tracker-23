import { NextRequest, NextResponse } from "next/server";
import { deleteEntry } from "@/lib/store";

export const dynamic = "force-dynamic";

// DELETE /api/log/:id  -> remove a single entry
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  await deleteEntry(id);
  return NextResponse.json({ ok: true });
}
