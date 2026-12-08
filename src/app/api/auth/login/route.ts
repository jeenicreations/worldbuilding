import { NextRequest, NextResponse } from "next/server";
import {
  authenticateUser,
  buildSessionCookieOptions,
  isSecureRequest,
} from "@/lib/auth";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
} from "@/lib/session-token";
import {
  checkLoginRateLimit,
  getClientIp,
  recordLoginFailure,
  resetLoginRateLimit,
} from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      username?: unknown;
      password?: unknown;
    } | null;

    const username =
      typeof body?.username === "string" ? body.username.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Access Denied. Username and password are required." },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }

    const ip = getClientIp(request.headers);
    const rate = checkLoginRateLimit(ip, username);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Access Denied. Too many failed attempts. Try again in ${Math.ceil(
            rate.retryAfterSeconds / 60
          )} minute(s).`,
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSeconds),
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const result = await authenticateUser(username, password);
    if (!result.ok) {
      const failure = recordLoginFailure(ip, username);
      const lockedMsg = failure.lockedUntil
        ? "Access Denied. Too many failed attempts. Vault temporarily locked."
        : `Access Denied. Invalid credentials.${
            failure.remainingAttempts <= 2
              ? ` (${failure.remainingAttempts} attempt(s) remaining)`
              : ""
          }`;
      return NextResponse.json(
        {
          error: lockedMsg,
          remainingAttempts: failure.remainingAttempts,
        },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    resetLoginRateLimit(ip, username);

    const response = NextResponse.json(
      { ok: true, redirectTo: "/vault" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
    response.cookies.set(
      SESSION_COOKIE_NAME,
      result.token,
      buildSessionCookieOptions(
        SESSION_TTL_SECONDS,
        isSecureRequest(request.headers, request.url)
      )
    );
    return response;
  } catch (err) {
    console.error("Login route error:", err);
    const msg = err instanceof Error ? err.message : "";
    const missingEnv =
      msg.includes("VAULT_ADMIN_USERNAME") ||
      msg.includes("VAULT_ADMIN_PASSWORD") ||
      msg.includes("AUTH_SESSION_SECRET");
    return NextResponse.json(
      {
        error: missingEnv
          ? "Server auth environment variables are not configured yet (set VAULT_ADMIN_USERNAME, VAULT_ADMIN_PASSWORD, and AUTH_SESSION_SECRET)."
          : "Authentication service error.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
