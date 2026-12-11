import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";

const uuidSchema = z.string().uuid();

export interface AuthenticatedUser {
  id: string;
  email?: string | null;
  name?: string | null;
}

/**
 * Returns the authenticated session user or null.
 * Never falls back to a default/anonymous user.
 */
export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  try {
    const session = await auth();
    if (session?.user?.id && uuidSchema.safeParse(session.user.id).success) {
      return {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      };
    }
  } catch {
    // Unauthenticated or session unavailable
  }

  return null;
}

export function apiError(
  message: string,
  status = 400,
  details?: Record<string, unknown> | Array<unknown>
) {
  return NextResponse.json(
    {
      error: message,
      status,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

const DEFAULT_MAX_BODY_BYTES = 64 * 1024; // 64 KB

/**
 * Safely parses a JSON request body with a strict byte size limit to prevent DoS.
 */
export async function readJsonWithLimit(
  req: NextRequest,
  maxBytes = DEFAULT_MAX_BODY_BYTES
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; response: NextResponse }
> {
  const contentLength = req.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    return {
      ok: false,
      response: apiError("Request body too large", 413),
    };
  }

  try {
    const text = await req.text();
    if (Buffer.byteLength(text, "utf8") > maxBytes) {
      return {
        ok: false,
        response: apiError("Request body too large", 413),
      };
    }
    if (!text.trim()) {
      return {
        ok: false,
        response: apiError("Empty request body", 400),
      };
    }
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      response: apiError("Invalid JSON request body", 400),
    };
  }
}
