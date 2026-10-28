import { eq, and } from "drizzle-orm";
import { db, DEFAULT_CATEGORIES } from "@/db";
import { accounts, categories } from "@/db/schema";

/**
 * Initializes default accounts and categories for a user upon first sign-in.
 */
export async function initializeUserDefaults(userId: string) {
  // 1. Check if user already has an account
  const existingAccounts = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.userId, userId))
    .limit(1);

  if (existingAccounts.length === 0) {
    // Create default "Cash" account with 0.00 opening balance
    await db.insert(accounts).values({
      userId,
      name: "Cash",
      type: "cash",
      openingBalance: "0.00",
    });
  }

  // 2. Check if user has default categories
  const existingCategories = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.userId, userId))
    .limit(1);

  if (existingCategories.length === 0) {
    // Seed standard categories for user
    const toInsert = DEFAULT_CATEGORIES.map((cat) => ({
      userId,
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      isDefault: true,
    }));

    await db.insert(categories).values(toInsert);
  }
}
