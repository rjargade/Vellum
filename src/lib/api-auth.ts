import { NextResponse } from "next/server";
import { auth } from "@/auth";

export interface AuthenticatedUser {
  id: string;
  email?: string | null;
  name?: string | null;
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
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
