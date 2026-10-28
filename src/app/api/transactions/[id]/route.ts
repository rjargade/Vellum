import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, and, isNull } from "drizzle-orm";
import { db } from "@/db";
import { transactions, accounts, categories } from "@/db/schema";
import { getSessionUser, apiError } from "@/lib/api-auth";
import { rateLimitMutations } from "@/lib/rate-limit";
import {
  toPaise,
  fromPaise,
  validateTransactionRules,
  type TransactionType,
} from "@/lib/finance";
import { enqueueSyncJob } from "@/lib/sync-dispatcher";

const updateTransactionSchema = z.object({
  accountId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  date: z.string().optional(),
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
  amount: z
    .string()
    .or(z.number())
    .transform((v) => String(v))
    .optional(),
  person: z.string().trim().optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const rateCheck = rateLimitMutations(user.id);
  if (!rateCheck.allowed) {
    return apiError("Rate limit exceeded. Please wait a moment.", 429);
  }

  const { id } = await params;

  try {
    // 1. Fetch existing transaction
    const [existing] = await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.id, id),
          eq(transactions.userId, user.id),
          isNull(transactions.deletedAt)
        )
      )
      .limit(1);

    if (!existing) {
      return apiError("Transaction not found or already deleted", 404);
    }

    const body = await req.json();
    const parsed = updateTransactionSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("Invalid update data", 400, parsed.error.format());
    }

    const data = parsed.data;

    const mergedType = (data.type ?? existing.type) as TransactionType;
    const mergedPerson = data.person !== undefined ? data.person : existing.person;
    const mergedCategoryId =
      data.categoryId !== undefined ? data.categoryId : existing.categoryId;
    const mergedAmount = data.amount ?? existing.amount;

    const ruleCheck = validateTransactionRules({
      type: mergedType,
      person: mergedPerson,
      categoryId: mergedCategoryId,
      amount: mergedAmount,
    });

    if (!ruleCheck.valid) {
      return apiError(ruleCheck.error || "Validation rule failed", 400);
    }

    // Verify account if changed
    if (data.accountId && data.accountId !== existing.accountId) {
      const [acc] = await db
        .select({ id: accounts.id })
        .from(accounts)
        .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, user.id)))
        .limit(1);
      if (!acc) {
        return apiError("Account not found or access denied", 400);
      }
    }

    // Prepare update payload
    const updatePayload: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (data.accountId) updatePayload.accountId = data.accountId;
    if (data.date) updatePayload.date = new Date(data.date);
    if (data.type) updatePayload.type = data.type;
    if (data.amount) {
      const paise = toPaise(data.amount);
      updatePayload.amount = fromPaise(paise);
    }
    if (data.person !== undefined) updatePayload.person = data.person;
    if (data.categoryId !== undefined) updatePayload.categoryId = data.categoryId;
    if (data.note !== undefined) updatePayload.note = data.note;

    const [updated] = await db
      .update(transactions)
      .set(updatePayload)
      .where(and(eq(transactions.id, id), eq(transactions.userId, user.id)))
      .returning();

    // Enqueue sync job
    await enqueueSyncJob(user.id, updated.id, "upsert");

    return NextResponse.json({ transaction: updated });
  } catch (err) {
    console.error("[Transactions PATCH error]:", err);
    return apiError("Failed to update transaction", 500);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const rateCheck = rateLimitMutations(user.id);
  if (!rateCheck.allowed) {
    return apiError("Rate limit exceeded. Please wait a moment.", 429);
  }

  const { id } = await params;

  try {
    const [existing] = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.id, id),
          eq(transactions.userId, user.id),
          isNull(transactions.deletedAt)
        )
      )
      .limit(1);

    if (!existing) {
      return apiError("Transaction not found or already deleted", 404);
    }

    // Soft delete
    await db
      .update(transactions)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(transactions.id, id), eq(transactions.userId, user.id)));

    // Enqueue delete sync job
    await enqueueSyncJob(user.id, id, "delete");

    return NextResponse.json({
      success: true,
      message: "Transaction deleted successfully",
    });
  } catch (err) {
    console.error("[Transactions DELETE error]:", err);
    return apiError("Failed to delete transaction", 500);
  }
}
