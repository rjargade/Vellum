import { eq } from "drizzle-orm";
import { db } from "@/db";
import { googleTokens, sheetConnections } from "@/db/schema";
import { decryptToken } from "./crypto";
import { getEnv } from "./env";

export interface FreshTokenResult {
  accessToken: string;
  expiresIn?: number;
}

/**
 * Retrieves and refreshes the Google OAuth access token for a given user.
 * Decrypts the stored AES-256-GCM refresh token, calls Google's token endpoint,
 * and handles invalid_grant/revocation.
 */
export async function getFreshGoogleAccessToken(
  userId: string
): Promise<string> {
  const env = getEnv();

  // 1. Fetch encrypted refresh token from database
  const [tokenRecord] = await db
    .select()
    .from(googleTokens)
    .where(eq(googleTokens.userId, userId))
    .limit(1);

  if (!tokenRecord || !tokenRecord.refreshTokenEnc) {
    throw new Error("No Google refresh token found for user. Re-authentication required.");
  }

  // 2. Decrypt the refresh token
  const refreshToken = decryptToken(tokenRecord.refreshTokenEnc);

  // 3. Request fresh access token from Google OAuth endpoint
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: env.AUTH_GOOGLE_ID,
        client_secret: env.AUTH_GOOGLE_SECRET,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      // Handle revoked token or invalid_grant
      if (
        data.error === "invalid_grant" ||
        data.error_description?.includes("revoked")
      ) {
        console.warn(
          `[Auth] Google refresh token for user ${userId} revoked or expired. Marking sheet connection.`
        );
        // Mark sheet connection as needing re-auth by resetting lastSyncedAt
        await db
          .update(sheetConnections)
          .set({ lastSyncedAt: null })
          .where(eq(sheetConnections.userId, userId));
      }
      throw new Error(
        `Failed to refresh Google access token: ${data.error_description || data.error || response.statusText}`
      );
    }

    if (!data.access_token) {
      throw new Error("Missing access_token in Google OAuth refresh response");
    }

    return data.access_token as string;
  } catch (err) {
    console.error(`[Auth] Error refreshing Google token for user ${userId}:`, err);
    throw err;
  }
}
