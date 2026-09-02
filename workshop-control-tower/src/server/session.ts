import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sign, verify } from "./crypto";

const STAFF_COOKIE = "tower_session";
const PORTAL_COOKIE = "portal_session";
const isProd = process.env.NODE_ENV === "production";

const STAFF_TTL_SECONDS = 8 * 60 * 60; // one shift
const PORTAL_TTL_SECONDS = 45 * 60; // long enough to follow a repair, short enough to expire

interface StaffPayload extends Record<string, unknown> {
  sub: "staff";
  email: string;
}

interface PortalPayload extends Record<string, unknown> {
  orderNumber: string;
}

export async function createStaffSession(email: string): Promise<void> {
  const token = sign({ sub: "staff", email }, STAFF_TTL_SECONDS);
  const store = await cookies();
  store.set(STAFF_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: STAFF_TTL_SECONDS,
  });
}

export async function clearStaffSession(): Promise<void> {
  const store = await cookies();
  store.delete(STAFF_COOKIE);
}

export async function getStaffSession(): Promise<StaffPayload | null> {
  const store = await cookies();
  return verify<StaffPayload>(store.get(STAFF_COOKIE)?.value);
}

/** Server Component guard: redirects to the sign-in page when unauthenticated. */
export async function requireStaffSession(): Promise<StaffPayload> {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  return session;
}

/** Server Action guard: throws instead of redirecting mid-mutation. */
export async function assertStaffSession(): Promise<StaffPayload> {
  const session = await getStaffSession();
  if (!session) throw new Error("You are signed out. Sign in again to continue.");
  return session;
}

export async function createPortalSession(orderNumber: string): Promise<void> {
  const token = sign({ orderNumber: orderNumber.toUpperCase() }, PORTAL_TTL_SECONDS);
  const store = await cookies();
  store.set(PORTAL_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/portal",
    maxAge: PORTAL_TTL_SECONDS,
  });
}

export async function getPortalSessionOrderNumber(): Promise<string | null> {
  const store = await cookies();
  const payload = verify<PortalPayload>(store.get(PORTAL_COOKIE)?.value);
  return payload?.orderNumber ?? null;
}

/** Server Component guard: sends the customer back to the lookup form. */
export async function requirePortalSession(orderNumber: string): Promise<void> {
  const verified = await getPortalSessionOrderNumber();
  if (!verified || verified !== orderNumber.toUpperCase()) {
    redirect("/portal?error=expired");
  }
}

/** Server Action guard: throws instead of redirecting mid-mutation. */
export async function assertPortalSession(orderNumber: string): Promise<void> {
  const verified = await getPortalSessionOrderNumber();
  if (!verified || verified !== orderNumber.toUpperCase()) {
    throw new Error("Your session expired. Look up your repair order again.");
  }
}
