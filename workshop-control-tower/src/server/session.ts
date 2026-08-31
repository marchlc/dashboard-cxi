import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sign, verify } from "./crypto";

const TOWER_COOKIE = "tower_session";
const PORTAL_COOKIE = "portal_session";
const isProd = process.env.NODE_ENV === "production";

const TOWER_TTL_SECONDS = 8 * 60 * 60; // 8h shift
const PORTAL_TTL_SECONDS = 45 * 60; // 45min — customer is actively checking status

interface EmployeePayload extends Record<string, unknown> {
  sub: "employee";
  email: string;
}

interface PortalPayload extends Record<string, unknown> {
  ro: string;
}

export async function createEmployeeSession(email: string): Promise<void> {
  const token = sign({ sub: "employee", email }, TOWER_TTL_SECONDS);
  const store = await cookies();
  store.set(TOWER_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: TOWER_TTL_SECONDS,
  });
}

export async function clearEmployeeSession(): Promise<void> {
  const store = await cookies();
  store.delete(TOWER_COOKIE);
}

export async function getEmployeeSession(): Promise<EmployeePayload | null> {
  const store = await cookies();
  return verify<EmployeePayload>(store.get(TOWER_COOKIE)?.value);
}

/** Server Component guard: redirects to /login when unauthenticated. */
export async function requireEmployeeSession(): Promise<EmployeePayload> {
  const session = await getEmployeeSession();
  if (!session) redirect("/login");
  return session;
}

/** Server Action guard: throws instead of redirecting mid-mutation. */
export async function assertEmployeeSession(): Promise<EmployeePayload> {
  const session = await getEmployeeSession();
  if (!session) throw new Error("Não autenticado.");
  return session;
}

export async function createPortalSession(ro: string): Promise<void> {
  const token = sign({ ro: ro.toUpperCase() }, PORTAL_TTL_SECONDS);
  const store = await cookies();
  store.set(PORTAL_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/portal",
    maxAge: PORTAL_TTL_SECONDS,
  });
}

export async function getPortalSessionRo(): Promise<string | null> {
  const store = await cookies();
  const payload = verify<PortalPayload>(store.get(PORTAL_COOKIE)?.value);
  return payload?.ro ?? null;
}

/** Server Component guard: redirects to the lookup form if not verified for this RO. */
export async function requirePortalSession(ro: string): Promise<void> {
  const sessionRo = await getPortalSessionRo();
  if (!sessionRo || sessionRo !== ro.toUpperCase()) {
    redirect("/portal?error=expired");
  }
}

/** Server Action guard: throws instead of redirecting mid-mutation. */
export async function assertPortalSession(ro: string): Promise<void> {
  const sessionRo = await getPortalSessionRo();
  if (!sessionRo || sessionRo !== ro.toUpperCase()) {
    throw new Error("Sessão expirada. Consulte a OS novamente.");
  }
}
