import "server-only";
import { randomBytes, scryptSync, timingSafeEqual, createHmac } from "crypto";

function getSecret(): Buffer {
  const fromEnv = process.env.AUTH_SECRET;
  if (fromEnv && fromEnv.length >= 16) return Buffer.from(fromEnv);
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET must be set (16+ chars) in production. Generate one with `openssl rand -base64 32`."
    );
  }
  // Dev-only fallback: stable for the life of the process so sessions
  // survive hot reloads, but never persisted or reused across restarts.
  const g = globalThis as unknown as { __devAuthSecret?: Buffer };
  if (!g.__devAuthSecret) {
    console.warn(
      "[auth] AUTH_SECRET not set — using a throwaway dev secret. Set AUTH_SECRET before deploying."
    );
    g.__devAuthSecret = randomBytes(32);
  }
  return g.__devAuthSecret;
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

/** Signs a JSON-serializable payload into a compact, tamper-proof token. */
export function sign(payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = { ...payload, exp: Date.now() + ttlSeconds * 1000 };
  const encoded = base64url(JSON.stringify(body));
  const mac = createHmac("sha256", getSecret()).update(encoded).digest();
  return `${encoded}.${base64url(mac)}`;
}

/** Verifies a token produced by `sign`, returning the payload or null. */
export function verify<T extends Record<string, unknown>>(token: string | undefined): T | null {
  if (!token) return null;
  const [encoded, mac] = token.split(".");
  if (!encoded || !mac) return null;

  const expectedMac = base64url(createHmac("sha256", getSecret()).update(encoded).digest());
  const a = Buffer.from(mac);
  const b = Buffer.from(expectedMac);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T & {
      exp: number;
    };
    if (typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function hashPassword(password: string, salt = randomBytes(16)): { salt: Buffer; hash: Buffer } {
  const hash = scryptSync(password, salt, 64);
  return { salt, hash };
}

export function verifyPassword(password: string, salt: Buffer, hash: Buffer): boolean {
  const candidate = scryptSync(password, salt, 64);
  return candidate.length === hash.length && timingSafeEqual(candidate, hash);
}
