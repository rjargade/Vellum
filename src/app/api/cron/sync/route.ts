import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { processDueSyncJobs } from "@/lib/sheets-service";

function isValidCronAuth(authHeader: string | null, secret: string): boolean {
  if (!authHeader || !secret || secret.length < 16) {
    return false;
  }
  const expected = `Bearer ${secret}`;
  const actualDigest = crypto.createHash("sha256").update(authHeader).digest();
  const expectedDigest = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(actualDigest, expectedDigest);
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}

async function handleCron(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const env = getEnv();

  if (!isValidCronAuth(authHeader, env.CRON_SECRET)) {
    return NextResponse.json(
      { error: "Unauthorized" },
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
  } catch (err) {
    console.error("[Cron Sync Error]:", err instanceof Error ? err.message : "Unknown error");
    return NextResponse.json(
      { error: "Internal cron job error" },
      { status: 500 }
    );
  }
}
