interface AttemptRecord {
  failures: number;
  windowStart: number;
  lockedUntil: number;
}

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

const globalForRateLimit = globalThis as unknown as {
  __vaultRateLimit?: Map<string, AttemptRecord>;
};

const store =
  globalForRateLimit.__vaultRateLimit ?? new Map<string, AttemptRecord>();
if (!globalForRateLimit.__vaultRateLimit) {
  globalForRateLimit.__vaultRateLimit = store;
}

export function getClientIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    return xff.split(",")[0].trim();
  }
  return headers.get("x-real-ip")?.trim() || "local";
}

function getKey(ip: string, username: string): string {
  return `${ip}::${username.trim().toLowerCase()}`;
}

export function checkLoginRateLimit(
  ip: string,
  username: string
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const key = getKey(ip, username);
  const now = Date.now();
  const rec = store.get(key);
  if (!rec) return { allowed: true };

  if (rec.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000)),
    };
  }

  if (now - rec.windowStart > WINDOW_MS) {
    store.delete(key);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordLoginFailure(ip: string, username: string): {
  remainingAttempts: number;
  lockedUntil: number | null;
} {
  const key = getKey(ip, username);
  const now = Date.now();
  let rec = store.get(key);

  if (!rec || now - rec.windowStart > WINDOW_MS) {
    rec = { failures: 0, windowStart: now, lockedUntil: 0 };
  }

  rec.failures += 1;
  if (rec.failures >= MAX_FAILURES) {
    rec.lockedUntil = now + LOCKOUT_MS;
  }
  store.set(key, rec);

  return {
    remainingAttempts: Math.max(0, MAX_FAILURES - rec.failures),
    lockedUntil: rec.lockedUntil > now ? rec.lockedUntil : null,
  };
}

export function resetLoginRateLimit(ip: string, username: string): void {
  store.delete(getKey(ip, username));
}
