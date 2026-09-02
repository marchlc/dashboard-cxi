import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verify } from "@/server/crypto";
import { isInstalled } from "@/server/config";

const STAFF_ONLY_PREFIXES = ["/tower", "/integrations"];

// Routing guards only — every Server Action re-checks setup state and session
// itself (see src/server/session.ts and src/server/config.ts), since Proxy is
// not a substitute for that.
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const withCsp = (response: NextResponse) => {
    response.headers.set("Content-Security-Policy", csp);
    return response;
  };

  const { pathname } = request.nextUrl;
  const setUp = isInstalled();

  // Before setup the only page that exists is the installer.
  if (!setUp && pathname !== "/setup") {
    return withCsp(NextResponse.redirect(new URL("/setup", request.url)));
  }
  // After setup the installer is closed for good.
  if (setUp && pathname === "/setup") {
    return withCsp(NextResponse.redirect(new URL("/tower", request.url)));
  }

  if (STAFF_ONLY_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    const session = verify(request.cookies.get("tower_session")?.value);
    if (!session) {
      return withCsp(NextResponse.redirect(new URL("/login", request.url)));
    }
  }

  return withCsp(NextResponse.next({ request: { headers: requestHeaders } }));
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
