import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { deleteFile } from "@/lib/db/queries";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; fileId: string }> }) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const { id, fileId } = await params;
  await deleteFile(userId, id, fileId);
  return NextResponse.json({ ok: true });
}
