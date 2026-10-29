import { NextResponse } from "next/server";
import { auth } from "@/auth";

export interface AuthenticatedUser {
  id: string;
  email?: string | null;
  name?: string | null;
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  try {
    const session = await auth();
    if (session?.user?.id) {
      return {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      };
    }
  } catch {
    // In local standalone mode, no session is present
  }

  // Default to local user so the entire application functions without server login
  return {
    id: "local-user",
    email: "user@spendwise.local",
    name: "SpendWise User",
  };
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
      details,
    },
    { status }
  );
}
