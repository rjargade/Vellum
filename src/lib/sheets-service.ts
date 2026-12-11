import { google } from "googleapis";
import { eq, and, isNull, desc, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  transactions,
  sheetConnections,
  syncJobs,
  categories,
  accounts,
} from "@/db/schema";
import { getFreshGoogleAccessToken } from "./google-auth";
import { calculatePeopleLedger, type TransactionType } from "./finance";
import { sanitizeSpreadsheetCell } from "./sanitize";

function getClients(accessToken: string) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const sheets = google.sheets({ version: "v4", auth });
  const drive = google.drive({ version: "v3", auth });
  return { sheets, drive };
}

/**
 * Creates the "SpendWise Data" Google Spreadsheet with the 3 required tabs:
 * 1. Transactions (Hidden first column = transaction id)
 * 2. Monthly Summary (SUMIFS formulas)
 * 3. People Ledger
 */
export async function createSpendWiseSpreadsheet(
  accessToken: string
): Promise<string> {
  const { sheets } = getClients(accessToken);

  // 1. Create spreadsheet with 3 sheets
  const createRes = await sheets.spreadsheets.create({
    requestBody: {
      properties: {
        title: "SpendWise Data",
      },
      sheets: [
        {
          properties: {
            title: "Transactions",
            gridProperties: {
              frozenRowCount: 1,
            },
          },
        },
        {
          properties: {
            title: "Monthly Summary",
            gridProperties: {
              frozenRowCount: 1,
            },
          },
        },
        {
          properties: {
            title: "People Ledger",
            gridProperties: {
              frozenRowCount: 1,
            },
          },
        },
      ],
    },
  });

  const spreadsheetId = createRes.data.spreadsheetId;
  if (!spreadsheetId) {
    throw new Error("Google Sheets API did not return a spreadsheet ID");
  }

  // 2. Hide column A (Transaction ID) and style header on Transactions sheet
  const transactionsSheetId = createRes.data.sheets?.[0]?.properties?.sheetId || 0;

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          updateDimensionProperties: {
            range: {
              sheetId: transactionsSheetId,
              dimension: "COLUMNS",
              startIndex: 0,
              endIndex: 1,
            },
            properties: {
              hiddenByUser: true,
            },
            fields: "hiddenByUser",
          },
        },
      ],
    },
  });

  // 3. Write Headers
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data: [
        {
          range: "Transactions!A1:J1",
          values: [
            [
              "ID (Hidden)",
              "Date",
              "Type",
              "Category",
              "Account",
              "Amount (INR)",
              "Person",
              "Note",
              "Source",
              "Logged At",
            ],
          ],
        },
        {
          range: "'Monthly Summary'!A1:F1",
          values: [
            [
              "Month",
              "Total Expense",
              "Total Income",
              "Net Savings",
              "Formula Expense",
              "Formula Income",
            ],
          ],
        },
        {
          range: "'People Ledger'!A1:G1",
          values: [
            [
              "Person",
              "Total Lent",
              "Repaid to Me",
              "Total Borrowed",
              "Repaid by Me",
              "Net Balance",
              "Status",
            ],
          ],
        },
      ],
    },
  });

  return spreadsheetId;
}

/**
 * Rebuilds the user's connected Google Sheet from our PostgreSQL database.
 */
export async function rebuildSpreadsheet(userId: string): Promise<void> {
  const [connection] = await db
    .select()
    .from(sheetConnections)
    .where(eq(sheetConnections.userId, userId))
    .limit(1);

  if (!connection) {
    throw new Error("No Google Sheet connected for this user");
  }

  let accessToken: string;
  try {
    accessToken = await getFreshGoogleAccessToken(userId);
  } catch (err: any) {
    throw new Error(`Authentication with Google failed: ${err.message}`);
  }

  const { sheets } = getClients(accessToken);
  const spreadsheetId = connection.spreadsheetId;

  // Verify spreadsheet exists (handle 404)
  try {
    await sheets.spreadsheets.get({ spreadsheetId });
  } catch (err: any) {
    if (err?.code === 404 || err?.status === 404) {
      // User deleted spreadsheet in Google Drive
      await db
        .delete(sheetConnections)
        .where(eq(sheetConnections.userId, userId));
      throw new Error("Spreadsheet was deleted on Google Drive. Reconnection required.");
    }
    throw err;
  }

  // 1. Fetch all non-deleted transactions for user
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
      categoryName: categories.name,
      accountName: accounts.name,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .where(
      and(
        eq(transactions.userId, userId),
        isNull(transactions.deletedAt)
      )
    )
    .orderBy(desc(transactions.date));

  // Build Transactions Rows (sanitized against spreadsheet formula injection)
  const txRows = userTxs.map((t) => [
    sanitizeSpreadsheetCell(t.id),
    new Date(t.date).toISOString().split("T")[0],
    sanitizeSpreadsheetCell(t.type),
    sanitizeSpreadsheetCell(t.categoryName || ""),
    sanitizeSpreadsheetCell(t.accountName || ""),
    parseFloat(t.amount),
    sanitizeSpreadsheetCell(t.person || ""),
    sanitizeSpreadsheetCell(t.note || ""),
    sanitizeSpreadsheetCell(t.source),
    new Date(t.createdAt).toISOString(),
  ]);

  // Build People Ledger Rows
  const peopleLedger = calculatePeopleLedger(
    userTxs.map((t) => ({
      person: t.person,
      type: t.type as TransactionType,
      amount: t.amount,
    }))
  );

  const ledgerRows = peopleLedger.map((p) => [
    sanitizeSpreadsheetCell(p.person),
    Number(p.lentPaise) / 100,
    Number(p.repaymentReceivedPaise) / 100,
    Number(p.borrowedPaise) / 100,
    Number(p.repaymentMadePaise) / 100,
    Number(p.netPaise) / 100,
    p.direction === "they_owe_me"
      ? "They Owe Me"
      : p.direction === "i_owe_them"
      ? "I Owe Them"
      : "Settled",
  ]);

  // Build Monthly Summary Rows with SUMIFS formulas referencing Transactions tab
  const monthsSet = new Set<string>();
  for (const t of userTxs) {
    const m = new Date(t.date).toISOString().slice(0, 7);
    monthsSet.add(m);
  }
  const sortedMonths = Array.from(monthsSet).sort().reverse();

  const monthlyRows = sortedMonths.map((m, idx) => {
    const rowNum = idx + 2;
    // Transactions columns: Date is Col B, Type is Col C, Amount is Col F
    return [
      m,
      `=SUMIFS(Transactions!F:F, Transactions!C:C, "expense", Transactions!B:B, ">="&"${m}-01", Transactions!B:B, "<="&"${m}-31")`,
      `=SUMIFS(Transactions!F:F, Transactions!C:C, "income", Transactions!B:B, ">="&"${m}-01", Transactions!B:B, "<="&"${m}-31")`,
      `=C${rowNum}-B${rowNum}`,
      `Expense formula`,
      `Income formula`,
    ];
  });

  // Clear existing data and re-insert
  await Promise.all([
    sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: "Transactions!A2:J",
    }),
    sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: "'Monthly Summary'!A2:F",
    }),
    sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: "'People Ledger'!A2:G",
    }),
  ]);

  const updatePayload: any[] = [];
  if (txRows.length > 0) {
    updatePayload.push({
      range: `Transactions!A2:J${txRows.length + 1}`,
      values: txRows,
    });
  }
  if (monthlyRows.length > 0) {
    updatePayload.push({
      range: `'Monthly Summary'!A2:F${monthlyRows.length + 1}`,
      values: monthlyRows,
    });
  }
  if (ledgerRows.length > 0) {
    updatePayload.push({
      range: `'People Ledger'!A2:G${ledgerRows.length + 1}`,
      values: ledgerRows,
    });
  }

  if (updatePayload.length > 0) {
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        valueInputOption: "USER_ENTERED",
        data: updatePayload,
      },
    });
  }

  // Update last synced time and mark pending jobs for user as done
  await db
    .update(sheetConnections)
    .set({ lastSyncedAt: new Date() })
    .where(eq(sheetConnections.userId, userId));

  await db
    .update(syncJobs)
    .set({ status: "done" })
    .where(
      and(
        eq(syncJobs.userId, userId),
        eq(syncJobs.status, "pending")
      )
    );
}

/**
 * Executes due background sync jobs for a specific user.
 */
export async function processSyncJobsForUser(userId: string): Promise<void> {
  const [connection] = await db
    .select()
    .from(sheetConnections)
    .where(eq(sheetConnections.userId, userId))
    .limit(1);

  if (!connection) {
    // No sheet connected, mark pending jobs done
    await db
      .update(syncJobs)
      .set({ status: "done" })
      .where(and(eq(syncJobs.userId, userId), eq(syncJobs.status, "pending")));
    return;
  }

  // Rebuilding the sheet reconciles all upserts & deletes atomically with accurate formulas
  await rebuildSpreadsheet(userId);
}

/**
 * Cron processor: processes all due sync jobs in batches with exponential backoff.
 */
export async function processDueSyncJobs(limit = 25): Promise<{
  processedUsers: number;
  errors: number;
}> {
  const now = new Date();

  // Find users with pending jobs that are due
  const dueJobs = await db
    .select({
      id: syncJobs.id,
      userId: syncJobs.userId,
      attempts: syncJobs.attempts,
    })
    .from(syncJobs)
    .where(
      and(
        eq(syncJobs.status, "pending"),
        lte(syncJobs.nextAttemptAt, now)
      )
    )
    .limit(limit);

  if (dueJobs.length === 0) {
    return { processedUsers: 0, errors: 0 };
  }

  // Unique user IDs
  const userIds = Array.from(new Set(dueJobs.map((j) => j.userId)));
  let processedUsers = 0;
  let errors = 0;

  for (const uid of userIds) {
    try {
      await processSyncJobsForUser(uid);
      processedUsers += 1;
    } catch (err: any) {
      errors += 1;
      console.error(`[Cron Sync] Failed for user ${uid}:`, err);

      // Exponential backoff
      const userJobIds = dueJobs.filter((j) => j.userId === uid);
      for (const j of userJobIds) {
        const nextAttempts = j.attempts + 1;
        const delayMs = Math.min(
          Math.pow(2, nextAttempts) * 60 * 1000,
          24 * 60 * 60 * 1000
        ); // max 24h
        const nextAttemptAt = new Date(Date.now() + delayMs);

        await db
          .update(syncJobs)
          .set({
            attempts: nextAttempts,
            nextAttemptAt,
            lastError: err.message?.slice(0, 500) || "Sync failed",
            status: nextAttempts > 8 ? "failed" : "pending",
          })
          .where(eq(syncJobs.id, j.id));
      }
    }
  }

  return { processedUsers, errors };
}
