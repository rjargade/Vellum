import { describe, it, expect } from "vitest";
import { getEnv } from "@/lib/env";

describe("Environment Validation", () => {
  it("successfully reads and validates env variables in test environment", () => {
    const env = getEnv();
    expect(env.DATABASE_URL).toBeDefined();
    expect(env.AUTH_SECRET).toBeDefined();
    expect(env.TOKEN_ENCRYPTION_KEY).toBeDefined();
    // Validate that encryption key is 32 bytes base64
    const keyBuf = Buffer.from(env.TOKEN_ENCRYPTION_KEY, "base64");
    expect(keyBuf.length).toBe(32);
  });
});
