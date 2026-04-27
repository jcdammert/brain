import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { addFile } from "@/lib/db/queries";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const { name, url } = await req.json();
  if (!url) return new NextResponse("url required", { status: 400 });
  const row = await addFile(userId, id, name?.trim() || url, url);
  if (!row) return new NextResponse("Not found", { status: 404 });
  return NextResponse.json({ file: row });
}
