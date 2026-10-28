import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters"),
  AUTH_GOOGLE_ID: z.string().min(1, "AUTH_GOOGLE_ID is required"),
  AUTH_GOOGLE_SECRET: z.string().min(1, "AUTH_GOOGLE_SECRET is required"),
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .min(1, "TOKEN_ENCRYPTION_KEY is required")
    .refine((val) => {
      try {
        const buf = Buffer.from(val, "base64");
        return buf.length === 32;
      } catch {
        return false;
      }
    }, "TOKEN_ENCRYPTION_KEY must be a valid 32-byte base64 string (generate with: openssl rand -base64 32)"),
  ANTHROPIC_API_KEY: z.string().min(1, "ANTHROPIC_API_KEY is required"),
  ANTHROPIC_MODEL: z.string().default("claude-3-5-sonnet-20241022"),
  CRON_SECRET: z.string().min(8, "CRON_SECRET must be at least 8 characters"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

let parsedEnv: Env | null = null;

export function getEnv(): Env {
  if (parsedEnv) return parsedEnv;

  const result = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET,
    TOKEN_ENCRYPTION_KEY: process.env.TOKEN_ENCRYPTION_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-20241022",
    CRON_SECRET: process.env.CRON_SECRET,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  });

  if (!result.success) {
    const errorDetails = result.error.errors
      .map((err) => `  - ${err.path.join(".")}: ${err.message}`)
      .join("\n");
    
    // In build mode without database/auth, allow build to progress if SKIP_ENV_VALIDATION is set
    if (process.env.SKIP_ENV_VALIDATION === "true") {
      console.warn("⚠️ Warning: Environment variables validation skipped via SKIP_ENV_VALIDATION=true");
      return process.env as unknown as Env;
    }

    console.error(`❌ Invalid Environment Variables:\n${errorDetails}`);
    throw new Error(`Environment validation failed:\n${errorDetails}`);
  }

  parsedEnv = result.data;
  return parsedEnv;
}

export const env = {
  get DATABASE_URL() {
    return getEnv().DATABASE_URL;
  },
  get AUTH_SECRET() {
    return getEnv().AUTH_SECRET;
  },
  get AUTH_GOOGLE_ID() {
    return getEnv().AUTH_GOOGLE_ID;
  },
  get AUTH_GOOGLE_SECRET() {
    return getEnv().AUTH_GOOGLE_SECRET;
  },
  get TOKEN_ENCRYPTION_KEY() {
    return getEnv().TOKEN_ENCRYPTION_KEY;
  },
  get ANTHROPIC_API_KEY() {
    return getEnv().ANTHROPIC_API_KEY;
  },
  get ANTHROPIC_MODEL() {
    return getEnv().ANTHROPIC_MODEL;
  },
  get CRON_SECRET() {
    return getEnv().CRON_SECRET;
  },
  get NEXT_PUBLIC_APP_URL() {
    return getEnv().NEXT_PUBLIC_APP_URL;
  },
};
