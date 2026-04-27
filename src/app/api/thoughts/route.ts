import { getUserId } from "@/lib/auth";
import { NextResponse } from "next/server";
import { createThought, getAllThoughts } from "@/lib/db/queries";

export async function GET() {
  const userId = getUserId();
  const thoughts = await getAllThoughts(userId);
  return NextResponse.json({ thoughts });
}

export async function POST(req: Request) {
  const userId = getUserId();
  const body = await req.json();
  const row = await createThought(userId, body);
  return NextResponse.json({ thought: row });
}
