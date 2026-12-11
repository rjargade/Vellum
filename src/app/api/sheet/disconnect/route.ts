import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sheetConnections } from "@/db/schema";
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
    await db
      .delete(sheetConnections)
      .where(eq(sheetConnections.userId, user.id));

    return NextResponse.json({
      success: true,
      message: "Google Sheet disconnected successfully",
    });
  } catch (err) {
    console.error("[Sheet Disconnect error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to disconnect Google Sheet", 500);
  }
}
