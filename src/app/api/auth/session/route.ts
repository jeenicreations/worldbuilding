import { NextResponse } from "next/server";
import { getValidatedSession } from "@/lib/auth";

export async function GET() {
  const session = await getValidatedSession();
  if (!session) {
    return NextResponse.json(
      { authenticated: false },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
  return NextResponse.json(
    {
      authenticated: true,
      username: session.sub,
      expiresAt: session.exp,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
