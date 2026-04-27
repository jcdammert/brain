import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { deleteTodo, updateTodo } from "@/lib/db/queries";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string; todoId: string }> }) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const { id, todoId } = await params;
  const patch = await req.json();
  await updateTodo(userId, id, todoId, patch);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string; todoId: string }> }) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const { id, todoId } = await params;
  await deleteTodo(userId, id, todoId);
  return NextResponse.json({ ok: true });
}
