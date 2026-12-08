import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { readVaultDb, mutateVaultDb } from "./db";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "./session-token";
import type { SessionPayload } from "./types";

export function isSecureRequest(headers?: Headers, url?: string): boolean {
  if (headers) {
    const proto = headers.get("x-forwarded-proto");
    if (proto) {
      return proto.split(",")[0].trim().toLowerCase() === "https";
    }
  }
  if (url) {
    return url.startsWith("https://");
  }
  return process.env.NODE_ENV === "production";
}

export function buildSessionCookieOptions(
  maxAge = SESSION_TTL_SECONDS,
  secure = process.env.NODE_ENV === "production"
) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(
  plain: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function authenticateUser(
  username: string,
  password: string
): Promise<{ ok: true; token: string } | { ok: false }> {
  const db = await readVaultDb();
  const expectedUsername = db.user.username;

  // Constant-length safe username comparison + always run bcrypt.compare
  const userBuf = Buffer.from(username.trim());
  const expectedBuf = Buffer.from(expectedUsername);
  const usernameMatches =
    userBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(userBuf, expectedBuf);

  const passwordMatches = await verifyPassword(password, db.user.passwordHash);

  if (!usernameMatches || !passwordMatches) {
    return { ok: false };
  }

  const jti = crypto.randomUUID();
  const token = await signSessionToken({
    username: db.user.username,
    sessionVersion: db.user.sessionVersion,
    jti,
  });

  return { ok: true, token };
}

export async function getValidatedSession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawCookie) return null;

    const payload = await verifySessionToken(rawCookie);
    if (!payload) return null;

    const db = await readVaultDb();
    if (
      payload.sub !== db.user.username ||
      payload.sv !== db.user.sessionVersion
    ) {
      return null;
    }

    const isRevoked = db.revokedTokens.some((t) => t.jti === payload.jti);
    if (isRevoked) return null;

    return payload;
  } catch {
    return null;
  }
}

export async function requirePageAuth(): Promise<SessionPayload> {
  const session = await getValidatedSession();
  if (!session) {
    redirect("/");
  }
  return session;
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawCookie) return;

  const payload = await verifySessionToken(rawCookie);
  if (!payload) return;

  await mutateVaultDb((db) => {
    if (!db.revokedTokens.some((t) => t.jti === payload.jti)) {
      db.revokedTokens.push({ jti: payload.jti, exp: payload.exp });
    }
  });
}
