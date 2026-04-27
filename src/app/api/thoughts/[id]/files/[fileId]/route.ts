import { getUserId } from "@/lib/auth";
import { NextResponse } from "next/server";
import { deleteFile } from "@/lib/db/queries";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; fileId: string }> }) {
  const userId = getUserId();
  const { id, fileId } = await params;
  await deleteFile(userId, id, fileId);
  return NextResponse.json({ ok: true });
}
