import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { processDueSyncJobs } from "@/lib/sheets-service";

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}

async function handleCron(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const env = getEnv();

  if (!authHeader || authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid or missing cron secret" },
      { status: 401 }
    );
  }

  try {
    const result = await processDueSyncJobs(50);
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      ...result,
    });
  } catch (err: any) {
    console.error("[Cron Sync Error]:", err);
    return NextResponse.json(
      { error: "Internal cron job error", message: err.message },
      { status: 500 }
    );
  }
}
