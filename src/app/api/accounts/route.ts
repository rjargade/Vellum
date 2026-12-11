import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, isNull, and } from "drizzle-orm";
import { db } from "@/db";
import { accounts, transactions } from "@/db/schema";
import { getSessionUser, apiError, readJsonWithLimit } from "@/lib/api-auth";
import { rateLimitMutations } from "@/lib/rate-limit";
import {
  calculateAccountBalance,
  fromPaise,
  toPaise,
  type TransactionType,
} from "@/lib/finance";

const createAccountSchema = z.object({
  name: z.string().trim().min(1, "Account name is required").max(60),
  type: z.enum(["cash", "bank", "upi", "wallet"]),
  openingBalance: z
    .string()
    .or(z.number())
    .transform((val) => String(val))
    .refine((val) => {
      try {
        toPaise(val);
        return true;
      } catch {
        return false;
      }
    }, "Invalid opening balance"),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  try {
    // 1. Fetch user accounts
    const userAccounts = await db
      .select()
      .from(accounts)
      .where(eq(accounts.userId, user.id));

    // 2. Fetch all non-deleted transactions for user to compute accurate balances
    const userTransactions = await db
      .select({
        accountId: transactions.accountId,
        type: transactions.type,
        amount: transactions.amount,
        deletedAt: transactions.deletedAt,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, user.id),
          isNull(transactions.deletedAt)
        )
      );

    // Group transactions by accountId
    const txByAccount = new Map<string, typeof userTransactions>();
    for (const tx of userTransactions) {
      if (!txByAccount.has(tx.accountId)) {
        txByAccount.set(tx.accountId, []);
      }
      txByAccount.get(tx.accountId)!.push(tx);
    }

    const accountsWithBalance = userAccounts.map((acc) => {
      const accTxs = txByAccount.get(acc.id) || [];
      const balance = calculateAccountBalance(
        acc.openingBalance,
        accTxs.map((t) => ({
          type: t.type as TransactionType,
          amount: t.amount,
          deletedAt: t.deletedAt,
        }))
      );

      return {
        ...acc,
        balancePaise: balance.balancePaise.toString(),
        balanceFormatted: balance.balanceFormatted,
        balanceNumeric: balance.balanceNumeric,
      };
    });

    return NextResponse.json({ accounts: accountsWithBalance });
  } catch (err) {
    console.error("[Accounts GET error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to fetch accounts", 500);
  }
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const rateCheck = rateLimitMutations(user.id);
  if (!rateCheck.allowed) {
    return apiError("Rate limit exceeded. Please try again shortly.", 429);
  }

  try {
    const bodyResult = await readJsonWithLimit(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = createAccountSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return apiError("Invalid account data", 400);
    }

    const openingPaise = toPaise(parsed.data.openingBalance);
    const openingNumeric = fromPaise(openingPaise);

    const [created] = await db
      .insert(accounts)
      .values({
        userId: user.id,
        name: parsed.data.name,
        type: parsed.data.type,
        openingBalance: openingNumeric,
      })
      .returning();

    return NextResponse.json(
      {
        account: {
          ...created,
          balancePaise: openingPaise.toString(),
          balanceNumeric: openingNumeric,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Accounts POST error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to create account", 500);
  }
}
