import { SignJWT, jwtVerify } from "jose";
import type { SessionPayload } from "./types";

export const SESSION_COOKIE_NAME = "vault_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SESSION_SECRET environment variable must be set and at least 32 characters long."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(params: {
  username: string;
  sessionVersion: number;
  jti: string;
}): Promise<string> {
  const secret = getJwtSecret();
  return new SignJWT({
    role: "admin",
    sv: params.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(params.username)
    .setJti(params.jti)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secret);
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const secret = getJwtSecret();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      payload.role !== "admin" ||
      typeof payload.sv !== "number" ||
      typeof payload.jti !== "string" ||
      typeof payload.exp !== "number" ||
      typeof payload.iat !== "number"
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      role: "admin",
      sv: payload.sv,
      jti: payload.jti,
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}
