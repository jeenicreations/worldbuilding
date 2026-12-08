import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/api-auth";
import {
  buildSessionCookieOptions,
  hashPassword,
  isSecureRequest,
  verifyPassword,
} from "@/lib/auth";
import { mutateVaultDb } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
} from "@/lib/session-token";

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if ("response" in auth) return auth.response;

  const body = (await request.json().catch(() => null)) as {
    currentPassword?: string;
    newUsername?: string;
    newPassword?: string;
  } | null;

  const currentPassword =
    typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newUsername =
    typeof body?.newUsername === "string" ? body.newUsername.trim() : "";
  const newPassword =
    typeof body?.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword) {
    return NextResponse.json(
      { error: "Current password is required to update credentials." },
      { status: 400 }
    );
  }
  if (newUsername && newUsername.length < 4) {
    return NextResponse.json(
      { error: "Username must be at least 4 characters." },
      { status: 400 }
    );
  }
  if (newPassword && newPassword.length < 8) {
    return NextResponse.json(
      { error: "New password must be at least 8 characters." },
      { status: 400 }
    );
  }
  if (!newUsername && !newPassword) {
    return NextResponse.json(
      { error: "Provide a new username or new password." },
      { status: 400 }
    );
  }

  const updateResult = await mutateVaultDb(async (db) => {
    const valid = await verifyPassword(currentPassword, db.user.passwordHash);
    if (!valid) {
      return { ok: false as const };
    }

    if (newUsername) {
      db.user.username = newUsername;
    }
    if (newPassword) {
      db.user.passwordHash = await hashPassword(newPassword);
    }
    db.user.sessionVersion += 1;
    db.user.updatedAt = new Date().toISOString();

    return {
      ok: true as const,
      username: db.user.username,
      sessionVersion: db.user.sessionVersion,
    };
  });

  if (!updateResult.ok) {
    return NextResponse.json(
      { error: "Current password is incorrect." },
      { status: 401 }
    );
  }

  const newToken = await signSessionToken({
    username: updateResult.username,
    sessionVersion: updateResult.sessionVersion,
    jti: crypto.randomUUID(),
  });

  const response = NextResponse.json({
    ok: true,
    username: updateResult.username,
  });
  response.cookies.set(
    SESSION_COOKIE_NAME,
    newToken,
    buildSessionCookieOptions(
      SESSION_TTL_SECONDS,
      isSecureRequest(request.headers, request.url)
    )
  );
  return response;
}
