import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().optional().default(""),
  AUTH_SECRET: z.string().optional().default(""),
  AUTH_GOOGLE_ID: z.string().optional().default(""),
  AUTH_GOOGLE_SECRET: z.string().optional().default(""),
  TOKEN_ENCRYPTION_KEY: z.string().optional().default(""),
  ANTHROPIC_API_KEY: z.string().optional().default(""),
  ANTHROPIC_MODEL: z.string().default("claude-3-5-sonnet-20241022"),
  CRON_SECRET: z.string().optional().default(""),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

let parsedEnv: Env | null = null;

function isValidBase64Key32(val: string): boolean {
  if (!val) return false;
  try {
    return Buffer.from(val, "base64").length === 32;
  } catch {
    return false;
  }
}

export function getEnv(): Env {
  if (parsedEnv) return parsedEnv;

  const raw = {
    DATABASE_URL: process.env.DATABASE_URL || "",
    AUTH_SECRET: process.env.AUTH_SECRET || "",
    AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID || "",
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET || "",
    TOKEN_ENCRYPTION_KEY: process.env.TOKEN_ENCRYPTION_KEY || "",
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || "",
    ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-20241022",
    CRON_SECRET: process.env.CRON_SECRET || "",
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  };

  // In production server runtime (when DB/Auth are configured), fail fast on weak/missing secrets
  if (
    process.env.NODE_ENV === "production" &&
    process.env.SKIP_ENV_VALIDATION !== "true" &&
    raw.DATABASE_URL
  ) {
    const errors: string[] = [];
    if (raw.AUTH_SECRET.length < 16) errors.push("AUTH_SECRET must be at least 16 characters");
    if (!isValidBase64Key32(raw.TOKEN_ENCRYPTION_KEY)) {
      errors.push("TOKEN_ENCRYPTION_KEY must be a 32-byte base64 string");
    }
    if (raw.CRON_SECRET.length < 16) errors.push("CRON_SECRET must be at least 16 characters");
    if (errors.length > 0) {
      throw new Error(`Invalid production environment configuration:\n- ${errors.join("\n- ")}`);
    }
  }

  const result = envSchema.safeParse(raw);
  if (!result.success) {
    throw new Error("Failed to parse environment variables");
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
