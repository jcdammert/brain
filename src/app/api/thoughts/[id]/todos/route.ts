import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { addTodo } from "@/lib/db/queries";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const { text } = await req.json();
  if (!text?.trim()) return new NextResponse("text required", { status: 400 });
  const row = await addTodo(userId, id, text.trim());
  if (!row) return new NextResponse("Not found", { status: 404 });
  return NextResponse.json({ todo: row });
}
