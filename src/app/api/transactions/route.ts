import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, and, isNull, desc, lt, gte, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { transactions, categories, accounts } from "@/db/schema";
import { getSessionUser, apiError, readJsonWithLimit } from "@/lib/api-auth";
import { rateLimitMutations } from "@/lib/rate-limit";
import {
  toPaise,
  fromPaise,
  validateTransactionRules,
  type TransactionType,
} from "@/lib/finance";
import { enqueueSyncJob } from "@/lib/sync-dispatcher";

const createTransactionSchema = z.object({
  accountId: z.string().uuid("Invalid account ID"),
  categoryId: z.string().uuid("Invalid category ID").optional().nullable(),
  date: z.string().min(1, "Date is required"),
  type: z.enum([
    "expense",
    "income",
    "lent",
    "borrowed",
    "repayment_received",
    "repayment_made",
  ]),
  amount: z
    .string()
    .or(z.number())
    .transform((v) => String(v)),
  person: z.string().trim().optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
  source: z.enum(["manual", "scan", "upi_screenshot"]).default("manual"),
});

const listQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  type: z
    .enum([
      "expense",
      "income",
      "lent",
      "borrowed",
      "repayment_received",
      "repayment_made",
    ])
    .optional(),
  category: z.string().uuid().optional(),
  account: z.string().uuid().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const { searchParams } = new URL(req.url);
  const queryParsed = listQuerySchema.safeParse({
    month: searchParams.get("month") || undefined,
    type: searchParams.get("type") || undefined,
    category: searchParams.get("category") || undefined,
    account: searchParams.get("account") || undefined,
    cursor: searchParams.get("cursor") || undefined,
    limit: searchParams.get("limit") || undefined,
  });

  if (!queryParsed.success) {
    return apiError("Invalid query parameters", 400);
  }

  const { month, type, category: categoryId, account: accountId, cursor, limit } =
    queryParsed.data;

  try {
    const conditions = [
      eq(transactions.userId, user.id),
      isNull(transactions.deletedAt),
    ];

    if (type) {
      conditions.push(eq(transactions.type, type));
    }
    if (categoryId) {
      conditions.push(eq(transactions.categoryId, categoryId));
    }
    if (accountId) {
      conditions.push(eq(transactions.accountId, accountId));
    }

    if (month && /^\d{4}-\d{2}$/.test(month)) {
      const [yearStr, monthStr] = month.split("-");
      const year = parseInt(yearStr, 10);
      const m = parseInt(monthStr, 10);
      const startDate = new Date(Date.UTC(year, m - 1, 1, 0, 0, 0, 0));
      const endDate = new Date(Date.UTC(year, m, 0, 23, 59, 59, 999));
      conditions.push(gte(transactions.date, startDate));
      conditions.push(lte(transactions.date, endDate));
    }

    if (cursor) {
      const cursorDate = new Date(cursor);
      if (!isNaN(cursorDate.getTime())) {
        conditions.push(lt(transactions.date, cursorDate));
      }
    }

    const items = await db
      .select({
        id: transactions.id,
        userId: transactions.userId,
        accountId: transactions.accountId,
        categoryId: transactions.categoryId,
        date: transactions.date,
        type: transactions.type,
        amount: transactions.amount,
        person: transactions.person,
        note: transactions.note,
        source: transactions.source,
        createdAt: transactions.createdAt,
        updatedAt: transactions.updatedAt,
        categoryName: categories.name,
        categoryIcon: categories.icon,
        categoryColor: categories.color,
        accountName: accounts.name,
        accountType: accounts.type,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .leftJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(and(...conditions))
      .orderBy(desc(transactions.date), desc(transactions.createdAt))
      .limit(limit + 1);

    const hasMore = items.length > limit;
    const records = hasMore ? items.slice(0, limit) : items;
    const nextCursor = hasMore
      ? records[records.length - 1].date.toISOString()
      : null;

    return NextResponse.json({
      transactions: records,
      nextCursor,
      hasMore,
    });
  } catch (err) {
    console.error("[Transactions GET error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to fetch transactions", 500);
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const rateCheck = rateLimitMutations(user.id);
  if (!rateCheck.allowed) {
    return apiError("Rate limit exceeded. Please wait a moment.", 429);
  }

  try {
    const bodyResult = await readJsonWithLimit(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = createTransactionSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return apiError("Invalid transaction data", 400);
    }

    const data = parsed.data;

    // Rule validation: person required for lent/borrowed/repayment_*, category for expense/income
    const ruleCheck = validateTransactionRules({
      type: data.type,
      person: data.person,
      categoryId: data.categoryId,
      amount: data.amount,
    });

    if (!ruleCheck.valid) {
      return apiError(ruleCheck.error || "Validation rule failed", 400);
    }

    const txDate = new Date(data.date);
    if (isNaN(txDate.getTime())) {
      return apiError("Invalid transaction date", 400);
    }

    // Convert amount to paise and back to normalized numeric string
    const amountPaise = toPaise(data.amount);
    const amountNumeric = fromPaise(amountPaise);

    // Verify account belongs to user
    const [acc] = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, user.id)))
      .limit(1);

    if (!acc) {
      return apiError("Selected account does not exist or access denied", 400);
    }

    // If category provided, verify it is either default (userId IS NULL) or belongs to user
    if (data.categoryId) {
      const [cat] = await db
        .select({ id: categories.id })
        .from(categories)
        .where(
          and(
            eq(categories.id, data.categoryId),
            or(isNull(categories.userId), eq(categories.userId, user.id))
          )
        )
        .limit(1);
      if (!cat) {
        return apiError("Selected category does not exist or access denied", 400);
      }
    }

    const [created] = await db
      .insert(transactions)
      .values({
        userId: user.id,
        accountId: data.accountId,
        categoryId: data.categoryId || null,
        date: txDate,
        type: data.type,
        amount: amountNumeric,
        person: data.person || null,
        note: data.note || null,
        source: data.source,
      })
      .returning();

    // Enqueue sync job for Google Sheets
    await enqueueSyncJob(user.id, created.id, "upsert");

    return NextResponse.json({ transaction: created }, { status: 201 });
  } catch (err) {
    console.error("[Transactions POST error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to create transaction", 500);
  }
}
