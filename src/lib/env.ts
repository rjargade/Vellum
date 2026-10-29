import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().optional().default(""),
  AUTH_SECRET: z.string().optional().default("local-auth-secret-for-spendwise-local-app-key"),
  AUTH_GOOGLE_ID: z.string().optional().default(""),
  AUTH_GOOGLE_SECRET: z.string().optional().default(""),
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .optional()
    .default("w/eaenjMUHzSqfYylv04HP1ONe/tm/fH8IXwuoInQN0="),
  ANTHROPIC_API_KEY: z.string().optional().default(""),
  ANTHROPIC_MODEL: z.string().default("claude-3-5-sonnet-20241022"),
  CRON_SECRET: z.string().optional().default("local-cron-secret-spendwise"),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

let parsedEnv: Env | null = null;

export function getEnv(): Env {
  if (parsedEnv) return parsedEnv;

  const result = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL || "",
    AUTH_SECRET: process.env.AUTH_SECRET || "local-auth-secret-for-spendwise-local-app-key",
    AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID || "",
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET || "",
    TOKEN_ENCRYPTION_KEY:
      process.env.TOKEN_ENCRYPTION_KEY || "w/eaenjMUHzSqfYylv04HP1ONe/tm/fH8IXwuoInQN0=",
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || "",
    ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-20241022",
    CRON_SECRET: process.env.CRON_SECRET || "local-cron-secret-spendwise",
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  });

  if (!result.success) {
    return {
      DATABASE_URL: "",
      AUTH_SECRET: "local-auth-secret-for-spendwise-local-app-key",
      AUTH_GOOGLE_ID: "",
      AUTH_GOOGLE_SECRET: "",
      TOKEN_ENCRYPTION_KEY: "w/eaenjMUHzSqfYylv04HP1ONe/tm/fH8IXwuoInQN0=",
      ANTHROPIC_API_KEY: "",
      ANTHROPIC_MODEL: "claude-3-5-sonnet-20241022",
      CRON_SECRET: "local-cron-secret-spendwise",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    };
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
