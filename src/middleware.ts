import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * SpendWise Local-First Middleware:
 * Allows all dashboard, transactions, reports, and settings pages
 * to run completely client-side without requiring server authentication or cookies.
 */
export function middleware(req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
