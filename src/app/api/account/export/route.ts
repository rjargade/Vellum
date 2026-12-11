import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  accounts,
  categories,
  transactions,
  sheetConnections,
} from "@/db/schema";
import { getSessionUser, apiError } from "@/lib/api-auth";
import { rateLimitMutations } from "@/lib/rate-limit";
import { toSafeCsvCell } from "@/lib/sanitize";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return apiError("Unauthorized", 401);
  }

  const rateCheck = rateLimitMutations(user.id);
  if (!rateCheck.allowed) {
    return apiError("Rate limit exceeded. Please wait a moment.", 429);
  }

  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") || "json";

  try {
    const [userProfile] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);

    const userAccounts = await db
      .select()
      .from(accounts)
      .where(eq(accounts.userId, user.id));

    const userCategories = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, user.id));

    const userTxs = await db
      .select({
        id: transactions.id,
        date: transactions.date,
        type: transactions.type,
        amount: transactions.amount,
        person: transactions.person,
        note: transactions.note,
        source: transactions.source,
        createdAt: transactions.createdAt,
        updatedAt: transactions.updatedAt,
        deletedAt: transactions.deletedAt,
        categoryName: categories.name,
        accountName: accounts.name,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .leftJoin(accounts, eq(transactions.accountId, accounts.id))
      .where(eq(transactions.userId, user.id));

    const [connection] = await db
      .select({
        spreadsheetId: sheetConnections.spreadsheetId,
        createdAt: sheetConnections.createdAt,
        lastSyncedAt: sheetConnections.lastSyncedAt,
      })
      .from(sheetConnections)
      .where(eq(sheetConnections.userId, user.id))
      .limit(1);

    if (format === "csv") {
      const headers = [
        "Transaction ID",
        "Date",
        "Type",
        "Category",
        "Account",
        "Amount (INR)",
        "Person",
        "Note",
        "Source",
        "Created At",
        "Deleted At",
      ];

      const rows = userTxs.map((t) => [
        toSafeCsvCell(t.id),
        toSafeCsvCell(new Date(t.date).toISOString().split("T")[0]),
        toSafeCsvCell(t.type),
        toSafeCsvCell(t.categoryName || ""),
        toSafeCsvCell(t.accountName || ""),
        toSafeCsvCell(t.amount),
        toSafeCsvCell(t.person || ""),
        toSafeCsvCell(t.note || ""),
        toSafeCsvCell(t.source),
        toSafeCsvCell(new Date(t.createdAt).toISOString()),
        toSafeCsvCell(t.deletedAt ? new Date(t.deletedAt).toISOString() : ""),
      ]);

      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="SpendWise_Export_${new Date().toISOString().split("T")[0]}.csv"`,
        },
      });
    }

    // Default: JSON export
    const exportBundle = {
      exportedAt: new Date().toISOString(),
      user: userProfile,
      sheetConnection: connection || null,
      accounts: userAccounts,
      categories: userCategories,
      transactions: userTxs,
    };

    return new NextResponse(JSON.stringify(exportBundle, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="SpendWise_Export_${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (err) {
    console.error("[Account Export error]:", err instanceof Error ? err.message : "Unknown error");
    return apiError("Failed to export account data", 500);
  }
}
