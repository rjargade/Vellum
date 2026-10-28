import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { getEnv } from "@/lib/env";

let client: postgres.Sql | null = null;

export function getDb() {
  if (!client) {
    const env = getEnv();
    client = postgres(env.DATABASE_URL, {
      max: process.env.NODE_ENV === "production" ? 10 : 1,
      idle_timeout: 20,
      connect_timeout: 10,
    });
  }
  return drizzle(client, { schema });
}

export const db = new Proxy({} as ReturnType<typeof drizzle<typeof schema>>, {
  get(_target, prop) {
    const instance = getDb();
    // @ts-expect-error proxy forward
    return instance[prop];
  },
});

export const DEFAULT_CATEGORIES = [
  { name: "Food", icon: "Utensils", color: "#F97316", isDefault: true },
  { name: "Travel", icon: "Plane", color: "#0EA5E9", isDefault: true },
  { name: "Shopping", icon: "ShoppingBag", color: "#EC4899", isDefault: true },
  { name: "Bills", icon: "Receipt", color: "#8B5CF6", isDefault: true },
  { name: "Health", icon: "HeartPulse", color: "#10B981", isDefault: true },
  {
    name: "Entertainment",
    icon: "Film",
    color: "#F59E0B",
    isDefault: true,
  },
  { name: "Other", icon: "MoreHorizontal", color: "#6B7280", isDefault: true },
] as const;
