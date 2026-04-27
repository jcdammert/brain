import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { deleteThought, updateThought } from "@/lib/db/queries";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const patch = await req.json();
  await updateThought(userId, id, patch);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  await deleteThought(userId, id);
  return NextResponse.json({ ok: true });
}
