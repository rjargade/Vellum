import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  accounts,
  categories,
  transactions,
  sheetConnections,
  googleTokens,
  syncJobs,
} from "@/db/schema";
import { getSessionUser, apiError } from "@/lib/api-auth";
import { rateLimitMutations } from "@/lib/rate-limit";

export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const rateCheck = rateLimitMutations(user.id);
  if (!rateCheck.allowed) {
    return apiError("Rate limit exceeded. Please wait a moment.", 429);
  }

  try {
    const userId = user.id;

    // Hard delete all user-associated rows in cascade order
    await db.delete(syncJobs).where(eq(syncJobs.userId, userId));
    await db.delete(sheetConnections).where(eq(sheetConnections.userId, userId));
    await db.delete(transactions).where(eq(transactions.userId, userId));
    await db.delete(accounts).where(eq(accounts.userId, userId));
    await db.delete(categories).where(eq(categories.userId, userId));
    await db.delete(googleTokens).where(eq(googleTokens.userId, userId));
    await db.delete(users).where(eq(users.id, userId));

    return NextResponse.json({
      success: true,
      message: "Your SpendWise account and all associated data have been permanently deleted.",
    });
  } catch (err) {
    console.error("[Account Delete error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to delete account data", 500);
  }
}
