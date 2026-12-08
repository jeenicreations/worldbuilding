import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./lib/session-token";

const PROTECTED_PAGE_PREFIXES = ["/vault", "/gallery", "/pdfs", "/admin"];
const PROTECTED_API_PREFIXES = [
  "/api/vault",
  "/api/media",
  "/api/pdfs",
  "/api/admin",
];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtectedPage = matchesPrefix(pathname, PROTECTED_PAGE_PREFIXES);
  const isProtectedApi = matchesPrefix(pathname, PROTECTED_API_PREFIXES);

  if (!isProtectedPage && !isProtectedApi) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    if (isProtectedApi) {
      return NextResponse.json(
        { error: "Access Denied. Authentication required." },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    const loginUrl = new URL("/", request.url);
    const response = NextResponse.redirect(loginUrl);
    if (token) {
      response.cookies.delete(SESSION_COOKIE_NAME);
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/vault/:path*",
    "/gallery/:path*",
    "/pdfs/:path*",
    "/admin/:path*",
    "/api/vault/:path*",
    "/api/media/:path*",
    "/api/pdfs/:path*",
    "/api/admin/:path*",
  ],
};
