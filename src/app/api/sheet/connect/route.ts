import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sheetConnections } from "@/db/schema";
import { getSessionUser, apiError } from "@/lib/api-auth";
import { getFreshGoogleAccessToken } from "@/lib/google-auth";
import {
  createSpendWiseSpreadsheet,
  rebuildSpreadsheet,
} from "@/lib/sheets-service";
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
    // 1. Get Google access token
    const accessToken = await getFreshGoogleAccessToken(user.id);

    // 2. Create the spreadsheet
    const spreadsheetId = await createSpendWiseSpreadsheet(accessToken);

    // 3. Save connection record
    await db
      .insert(sheetConnections)
      .values({
        userId: user.id,
        spreadsheetId,
        createdAt: new Date(),
        lastSyncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: sheetConnections.userId,
        set: {
          spreadsheetId,
          lastSyncedAt: new Date(),
        },
      });

    // 4. Populate with existing database records
    await rebuildSpreadsheet(user.id);

    const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
    return NextResponse.json({
      success: true,
      spreadsheetId,
      spreadsheetUrl,
    });
  } catch (err: any) {
    console.error("[Sheet Connect error]:", err);
    return apiError(
      err.message || "Failed to connect Google Sheet",
      err.status || 500
    );
  }
}
