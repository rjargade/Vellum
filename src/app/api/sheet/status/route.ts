import { NextResponse } from "next/server";
import { eq, and, count } from "drizzle-orm";
import { db } from "@/db";
import { sheetConnections, syncJobs } from "@/db/schema";
import { getSessionUser, apiError } from "@/lib/api-auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  try {
    const [connection] = await db
      .select()
      .from(sheetConnections)
      .where(eq(sheetConnections.userId, user.id))
      .limit(1);

    const [pendingCount] = await db
      .select({ count: count() })
      .from(syncJobs)
      .where(
        and(
          eq(syncJobs.userId, user.id),
          eq(syncJobs.status, "pending")
        )
      );

    const [failedCount] = await db
      .select({ count: count() })
      .from(syncJobs)
      .where(
        and(
          eq(syncJobs.userId, user.id),
          eq(syncJobs.status, "failed")
        )
      );

    return NextResponse.json({
      connected: !!connection,
      spreadsheetId: connection?.spreadsheetId || null,
      spreadsheetUrl: connection
        ? `https://docs.google.com/spreadsheets/d/${connection.spreadsheetId}`
        : null,
      lastSyncedAt: connection?.lastSyncedAt || null,
      pendingCount: pendingCount.count,
      failedCount: failedCount.count,
    });
  } catch (err) {
    console.error("[Sheet Status GET error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to fetch sheet sync status", 500);
  }
}
