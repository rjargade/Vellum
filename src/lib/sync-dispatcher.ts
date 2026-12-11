import { db } from "@/db";
import { syncJobs } from "@/db/schema";

/**
 * Enqueues a sync job in the database.
 * The job is processed either immediately in the background or via /api/cron/sync.
 */
export async function enqueueSyncJob(
  userId: string,
  transactionId: string,
  op: "upsert" | "delete"
) {
  try {
    const [job] = await db
      .insert(syncJobs)
      .values({
        userId,
        transactionId,
        op,
        status: "pending",
        attempts: 0,
        nextAttemptAt: new Date(),
      })
      .returning();

    // Trigger immediate async sync job attempt (non-blocking)
    triggerImmediateSync(userId).catch((err) => {
      console.warn(
        "[Sync] Background dispatch failed:",
        err instanceof Error ? err.message : "Unknown error"
      );
    });

    return job;
  } catch (err) {
    console.error(
      "[Sync] Error enqueuing sync job:",
      err instanceof Error ? err.message : "Unknown error"
    );
  }
}

// Background sync worker trigger
export async function triggerImmediateSync(userId: string) {
  // Dynamically import to avoid circular dependencies
  const { processSyncJobsForUser } = await import("./sheets-service");
  await processSyncJobsForUser(userId);
}
