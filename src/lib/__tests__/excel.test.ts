import { describe, it, expect } from "vitest";
import {
  createSpendWiseWorkbook,
  workbookToArrayBuffer,
  parseExcelWorkbook,
  type ExcelTransactionRow,
  type ExcelAccountRow,
  type ExcelLedgerRow,
} from "../excel-service";

describe("Excel Service & Auto-Append", () => {
  it("generates a valid multi-tab Excel workbook", () => {
    const transactions: ExcelTransactionRow[] = [
      {
        id: "tx-1",
        date: "2026-10-29T10:00:00.000Z",
        type: "expense",
        category: "Food & Dining",
        account: "UPI",
        amount: 450.5,
        person: null,
        note: "Swiggy Dinner",
        source: "manual",
        createdAt: "2026-10-29T10:00:00.000Z",
      },
      {
        id: "tx-2",
        date: "2026-10-29T11:00:00.000Z",
        type: "lent",
        category: "General",
        account: "Bank Account",
        amount: 1200,
        person: "Rahul",
        note: "Weekend trip split",
        source: "manual",
        createdAt: "2026-10-29T11:00:00.000Z",
      },
    ];

    const accounts: ExcelAccountRow[] = [
      { name: "Bank / Digital Balance", type: "bank", openingBalance: 30000, balance: 28349.5 },
      { name: "Cash Wallet", type: "cash", openingBalance: 1000, balance: 1000 },
    ];

    const ledger: ExcelLedgerRow[] = [
      {
        person: "Rahul",
        totalLent: 1200,
        totalBorrowed: 0,
        netBalance: 1200,
        status: "You get back ₹1,200.00",
      },
    ];

    const summary = {
      totalIncome: 0,
      totalExpense: 1650.5,
      netSavings: -1650.5,
      totalLent: 1200,
      totalBorrowed: 0,
      categoryBreakdown: [
        { category: "Food & Dining", amount: 450.5, percentage: 27.3 },
      ],
    };

    const wb = createSpendWiseWorkbook({
      transactions,
      accounts,
      ledger,
      summary,
    });

    expect(wb.SheetNames).toContain("Summary & Totals");
    expect(wb.SheetNames).toContain("Transactions");
    expect(wb.SheetNames).toContain("People Ledger");
    expect(wb.SheetNames).toContain("Accounts");

    // Convert to ArrayBuffer
    const buffer = workbookToArrayBuffer(wb);
    expect(buffer.byteLength).toBeGreaterThan(0);

    // Parse back
    const parsed = parseExcelWorkbook(buffer);
    expect(parsed.transactions.length).toBe(2);
    expect(parsed.transactions[0].note).toBe("Swiggy Dinner");
    expect(parsed.transactions[0].amount).toBe(450.5);
    expect(parsed.transactions[0].date.startsWith("2026-10-29")).toBe(true);
    expect(parsed.transactions[1].person).toBe("Rahul");
    expect(parsed.accounts.length).toBe(2);
    expect(parsed.accounts[0].openingBalance).toBe(30000);
    expect(parsed.accounts[0].balance).toBe(28349.5);
  });
});
