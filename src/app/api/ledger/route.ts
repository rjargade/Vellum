import { NextResponse } from "next/server";
import { eq, and, isNull } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getSessionUser, apiError } from "@/lib/api-auth";
import {
  calculatePeopleLedger,
  formatINR,
  type TransactionType,
} from "@/lib/finance";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  try {
    const userTxs = await db
      .select({
        person: transactions.person,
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

    const ledger = calculatePeopleLedger(
      userTxs.map((t) => ({
        person: t.person,
        type: t.type as TransactionType,
        amount: t.amount,
        deletedAt: t.deletedAt,
      }))
    );

    let totalTheyOweMePaise = 0n;
    let totalIOweThemPaise = 0n;

    for (const entry of ledger) {
      if (entry.netPaise > 0n) {
        totalTheyOweMePaise += entry.netPaise;
      } else if (entry.netPaise < 0n) {
        totalIOweThemPaise += -entry.netPaise;
      }
    }

    const netPaise = totalTheyOweMePaise - totalIOweThemPaise;

    return NextResponse.json({
      ledger: ledger.map((entry) => ({
        ...entry,
        lentPaise: entry.lentPaise.toString(),
        repaymentReceivedPaise: entry.repaymentReceivedPaise.toString(),
        borrowedPaise: entry.borrowedPaise.toString(),
        repaymentMadePaise: entry.repaymentMadePaise.toString(),
        theyOweMePaise: entry.theyOweMePaise.toString(),
        iOweThemPaise: entry.iOweThemPaise.toString(),
        netPaise: entry.netPaise.toString(),
      })),
      summary: {
        totalTheyOweMe: formatINR(totalTheyOweMePaise, true),
        totalTheyOweMePaise: totalTheyOweMePaise.toString(),
        totalIOweThem: formatINR(totalIOweThemPaise, true),
        totalIOweThemPaise: totalIOweThemPaise.toString(),
        net: formatINR(netPaise, true),
        netPaise: netPaise.toString(),
      },
    });
  } catch (err) {
    console.error("[Ledger GET error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to fetch people ledger", 500);
  }
}
