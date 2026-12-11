import { NextRequest, NextResponse } from "next/server";
import { eq, and, isNull, gte, lte, desc } from "drizzle-orm";
import { db } from "@/db";
import { transactions, categories, accounts } from "@/db/schema";
import { getSessionUser, apiError } from "@/lib/api-auth";
import {
  toPaise,
  fromPaise,
  formatINR,
  type TransactionType,
} from "@/lib/finance";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const { searchParams } = new URL(req.url);
  const monthParam =
    searchParams.get("month") || new Date().toISOString().slice(0, 7);

  if (!/^\d{4}-\d{2}$/.test(monthParam)) {
    return apiError("Invalid month format. Expected YYYY-MM.", 400);
  }

  const [yearStr, monthStr] = monthParam.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  // Month date bounds
  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  // Previous month date bounds
  const prevMonthDate = new Date(Date.UTC(year, month - 2, 1));
  const prevYear = prevMonthDate.getUTCFullYear();
  const prevMonth = prevMonthDate.getUTCMonth() + 1;
  const prevStartDate = new Date(Date.UTC(prevYear, prevMonth - 1, 1, 0, 0, 0, 0));
  const prevEndDate = new Date(Date.UTC(prevYear, prevMonth, 0, 23, 59, 59, 999));

  try {
    // 1. Fetch current month's transactions
    const currentMonthTxs = await db
      .select({
        id: transactions.id,
        date: transactions.date,
        type: transactions.type,
        amount: transactions.amount,
        person: transactions.person,
        note: transactions.note,
        source: transactions.source,
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        categoryIcon: categories.icon,
        categoryColor: categories.color,
        accountId: transactions.accountId,
        accountName: accounts.name,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .leftJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(
        and(
          eq(transactions.userId, user.id),
          isNull(transactions.deletedAt),
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      )
      .orderBy(desc(transactions.date));

    // 2. Fetch previous month's transactions for comparison
    const prevMonthTxs = await db
      .select({
        type: transactions.type,
        amount: transactions.amount,
        categoryId: transactions.categoryId,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, user.id),
          isNull(transactions.deletedAt),
          gte(transactions.date, prevStartDate),
          lte(transactions.date, prevEndDate)
        )
      );

    // Calculate totals
    let currentExpensePaise = 0n;
    let currentIncomePaise = 0n;
    const categoryTotals = new Map<
      string,
      {
        id: string;
        name: string;
        icon: string;
        color: string;
        totalPaise: bigint;
        count: number;
      }
    >();

    // Daily breakdown: array for days in month
    const daysInMonth = new Date(year, month, 0).getDate();
    const dailyMap = new Map<number, { expensePaise: bigint; incomePaise: bigint }>();
    for (let day = 1; day <= daysInMonth; day++) {
      dailyMap.set(day, { expensePaise: 0n, incomePaise: 0n });
    }

    for (const tx of currentMonthTxs) {
      const paise = toPaise(tx.amount);
      const day = new Date(tx.date).getUTCDate();
      const daily = dailyMap.get(day);

      if (tx.type === "expense") {
        currentExpensePaise += paise;
        if (daily) daily.expensePaise += paise;

        const catId = tx.categoryId || "uncategorized";
        const catName = tx.categoryName || "Uncategorized";
        const catIcon = tx.categoryIcon || "MoreHorizontal";
        const catColor = tx.categoryColor || "#9CA3AF";

        if (!categoryTotals.has(catId)) {
          categoryTotals.set(catId, {
            id: catId,
            name: catName,
            icon: catIcon,
            color: catColor,
            totalPaise: 0n,
            count: 0,
          });
        }
        const catEntry = categoryTotals.get(catId)!;
        catEntry.totalPaise += paise;
        catEntry.count += 1;
      } else if (tx.type === "income") {
        currentIncomePaise += paise;
        if (daily) daily.incomePaise += paise;
      }
    }

    // Previous month total expense and category breakdown
    let prevExpensePaise = 0n;
    let prevIncomePaise = 0n;
    const prevCatTotals = new Map<string, bigint>();

    for (const tx of prevMonthTxs) {
      const paise = toPaise(tx.amount);
      if (tx.type === "expense") {
        prevExpensePaise += paise;
        const catId = tx.categoryId || "uncategorized";
        prevCatTotals.set(catId, (prevCatTotals.get(catId) || 0n) + paise);
      } else if (tx.type === "income") {
        prevIncomePaise += paise;
      }
    }

    // Category breakdown list
    const categoriesList = Array.from(categoryTotals.values())
      .map((cat) => {
        const percentage =
          currentExpensePaise > 0n
            ? Number((cat.totalPaise * 10000n) / currentExpensePaise) / 100
            : 0;

        const prevCatPaise = prevCatTotals.get(cat.id) || 0n;
        let changePercentage: number | null = null;
        if (prevCatPaise > 0n) {
          const diff = cat.totalPaise - prevCatPaise;
          changePercentage =
            Number((diff * 10000n) / prevCatPaise) / 100;
        }

        return {
          id: cat.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          amountPaise: cat.totalPaise.toString(),
          amountFormatted: formatINR(cat.totalPaise, true),
          amountNumeric: fromPaise(cat.totalPaise),
          percentage,
          count: cat.count,
          changePercentage,
        };
      })
      .sort((a, b) => Number(BigInt(b.amountPaise) - BigInt(a.amountPaise)));

    const topCategories = categoriesList.slice(0, 3);

    // Calculate month-over-month total expense change percentage
    let expenseChangePercentage: number | null = null;
    if (prevExpensePaise > 0n) {
      const diff = currentExpensePaise - prevExpensePaise;
      expenseChangePercentage =
        Number((diff * 10000n) / prevExpensePaise) / 100;
    }

    const netSavingsPaise = currentIncomePaise - currentExpensePaise;

    const dailyBreakdown = Array.from(dailyMap.entries()).map(([day, val]) => ({
      day: day.toString(),
      dateLabel: `${day} ${new Date(year, month - 1).toLocaleString("en-US", { month: "short" })}`,
      expense: Number(val.expensePaise) / 100,
      income: Number(val.incomePaise) / 100,
    }));

    return NextResponse.json({
      month: monthParam,
      totals: {
        expensePaise: currentExpensePaise.toString(),
        expenseFormatted: formatINR(currentExpensePaise, true),
        expenseNumeric: fromPaise(currentExpensePaise),
        incomePaise: currentIncomePaise.toString(),
        incomeFormatted: formatINR(currentIncomePaise, true),
        incomeNumeric: fromPaise(currentIncomePaise),
        netSavingsPaise: netSavingsPaise.toString(),
        netSavingsFormatted: formatINR(netSavingsPaise, true),
        netSavingsNumeric: fromPaise(netSavingsPaise),
        previousMonthExpenseFormatted: formatINR(prevExpensePaise, true),
        expenseChangePercentage,
      },
      topCategories,
      categories: categoriesList,
      dailyBreakdown,
      transactions: currentMonthTxs,
    });
  } catch (err) {
    console.error("[Monthly Report GET error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to generate monthly report", 500);
  }
}
