import { NextResponse } from "next/server";
import { getSessionUser, apiError } from "@/lib/api-auth";
import { rebuildSpreadsheet } from "@/lib/sheets-service";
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
    await rebuildSpreadsheet(user.id);
    return NextResponse.json({
      success: true,
      message: "Spreadsheet resynced successfully from database",
    });
  } catch (err) {
    console.error("[Sheet Resync error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to resync Google Sheet", 500);
  }
}
