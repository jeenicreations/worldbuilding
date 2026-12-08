import { NextRequest, NextResponse } from "next/server";
import {
  buildSessionCookieOptions,
  isSecureRequest,
  revokeCurrentSession,
} from "@/lib/auth";
import { SESSION_COOKIE_NAME } from "@/lib/session-token";

export async function POST(request: NextRequest) {
  try {
    await revokeCurrentSession();
  } catch {
    // Still clear cookie even if revocation store fails
  }

  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
  response.cookies.set(
    SESSION_COOKIE_NAME,
    "",
    buildSessionCookieOptions(0, isSecureRequest(request.headers, request.url))
  );
  return response;
}
