import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * SpendWise Security Middleware:
 * - Client-side local-first UI routes remain accessible offline/standalone.
 * - All server API routes (/api/*) are strictly protected and hidden behind authentication,
 *   except /api/auth/* (OAuth callbacks) and /api/cron/* (Bearer CRON_SECRET verified in route).
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    // Allow Auth.js OAuth endpoints
    if (pathname.startsWith("/api/auth/")) {
      return NextResponse.next();
    }

    // Cron endpoint must carry a Bearer Authorization header (constant-time check in handler)
    if (pathname.startsWith("/api/cron/")) {
      const authHeader = req.headers.get("authorization");
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return NextResponse.json(
          { error: "Unauthorized" },
          { status: 401, headers: { "Cache-Control": "no-store" } }
        );
      }
      return NextResponse.next();
    }

    // All other /api/* routes require a valid session cookie
    const sessionToken =
      req.cookies.get("authjs.session-token")?.value ||
      req.cookies.get("__Secure-authjs.session-token")?.value ||
      req.cookies.get("next-auth.session-token")?.value ||
      req.cookies.get("__Secure-next-auth.session-token")?.value;

    if (!sessionToken) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const res = NextResponse.next();
    res.headers.set("Cache-Control", "no-store");
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
