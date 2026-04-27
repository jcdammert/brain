import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { createThought, getAllThoughts } from "@/lib/db/queries";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const thoughts = await getAllThoughts(userId);
  return NextResponse.json({ thoughts });
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return new NextResponse("Unauthorized", { status: 401 });
  const body = await req.json();
  const row = await createThought(userId, body);
  return NextResponse.json({ thought: row });
}
