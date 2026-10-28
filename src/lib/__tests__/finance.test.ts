import { describe, it, expect } from "vitest";
import {
  toPaise,
  fromPaise,
  formatINR,
  calculateAccountBalance,
  calculatePeopleLedger,
  validateTransactionRules,
  type TransactionMoneyInput,
} from "@/lib/finance";

describe("Finance Pure Module (lib/finance.ts)", () => {
  describe("Paise conversion & Rounding", () => {
    it("converts integer rupees to paise without floating-point errors", () => {
      expect(toPaise("100")).toBe(10000n);
      expect(toPaise("0")).toBe(0n);
      expect(toPaise(100)).toBe(10000n);
      expect(toPaise(10000n)).toBe(10000n);
    });

    it("handles 1-digit decimal places by padding with 0", () => {
      expect(toPaise("10.5")).toBe(1050n);
      expect(toPaise("0.1")).toBe(10n);
    });

    it("handles 2-digit decimal places exactly", () => {
      expect(toPaise("123.45")).toBe(12345n);
      expect(toPaise("999999.99")).toBe(99999999n);
    });

    it("rounds 3+ decimal places correctly using half-up rule", () => {
      expect(toPaise("10.555")).toBe(1056n);
      expect(toPaise("10.554")).toBe(1055n);
      expect(toPaise("10.556")).toBe(1056n);
      expect(toPaise("0.009")).toBe(1n);
      expect(toPaise("0.004")).toBe(0n);
    });

    it("handles negative amounts correctly", () => {
      expect(toPaise("-50.25")).toBe(-5025n);
      expect(fromPaise(-5025n)).toBe("-50.25");
    });

    it("converts paise back to numeric(12,2) string accurately", () => {
      expect(fromPaise(123456n)).toBe("1234.56");
      expect(fromPaise(5n)).toBe("0.05");
      expect(fromPaise(0n)).toBe("0.00");
    });

    it("throws on invalid currency strings", () => {
      expect(() => toPaise("abc")).toThrow();
      expect(() => toPaise("12.34.56")).toThrow();
      expect(() => toPaise("")).toThrow();
    });
  });

  describe("Indian Rupee Formatting (formatINR)", () => {
    it("formats with Indian grouping (1,23,456.00)", () => {
      const formatted = formatINR("123456.78");
      // Check for Indian grouping pattern (1,23,456)
      expect(formatted).toMatch(/1,23,456\.78/);
    });

    it("formats negative amounts with leading minus", () => {
      const formatted = formatINR("-5000.00");
      expect(formatted).toMatch(/-.*5,000\.00/);
    });

    it("formats BigInt paise directly", () => {
      const formatted = formatINR(10000000n, true); // 1,00,000.00
      expect(formatted).toMatch(/1,00,000\.00/);
    });
  });

  describe("Account Balance Calculation", () => {
    it("correctly computes balance across all 6 transaction types", () => {
      // Formula: opening_balance + income + borrowed + repayment_received - expense - lent - repayment_made
      const transactions: TransactionMoneyInput[] = [
        { type: "income", amount: "50000.00" },             // +50000
        { type: "borrowed", amount: "10000.00" },           // +10000
        { type: "repayment_received", amount: "2000.00" },   // +2000
        { type: "expense", amount: "15000.00" },            // -15000
        { type: "lent", amount: "5000.00" },                // -5000
        { type: "repayment_made", amount: "3000.00" },      // -3000
      ];

      // Net change = 50000 + 10000 + 2000 - 15000 - 5000 - 3000 = +39000.00
      // Opening = 10000.00 -> Total = 49000.00
      const result = calculateAccountBalance("10000.00", transactions);
      expect(result.balancePaise).toBe(4900000n);
      expect(result.balanceNumeric).toBe("49000.00");
    });

    it("handles negative balances when expenses exceed opening balance", () => {
      const transactions: TransactionMoneyInput[] = [
        { type: "expense", amount: "25000.00" },
      ];
      const result = calculateAccountBalance("5000.00", transactions);
      expect(result.balancePaise).toBe(-2000000n);
      expect(result.balanceNumeric).toBe("-20000.00");
    });

    it("ignores soft-deleted transactions in balance calculation", () => {
      const transactions: TransactionMoneyInput[] = [
        { type: "income", amount: "1000.00" },
        { type: "expense", amount: "500.00", deletedAt: new Date() }, // deleted
      ];
      const result = calculateAccountBalance("0.00", transactions);
      expect(result.balanceNumeric).toBe("1000.00");
    });
  });

  describe("People Ledger Calculation", () => {
    it("calculates they_owe_me when lent exceeds repayments received", () => {
      const txs: TransactionMoneyInput[] = [
        { type: "lent", amount: "5000.00", person: "Rahul" },
        { type: "repayment_received", amount: "2000.00", person: "Rahul" },
      ];

      const ledger = calculatePeopleLedger(txs);
      expect(ledger).toHaveLength(1);
      expect(ledger[0].person).toBe("Rahul");
      expect(ledger[0].theyOweMePaise).toBe(300000n);
      expect(ledger[0].direction).toBe("they_owe_me");
      expect(ledger[0].netPaise).toBe(300000n);
    });

    it("calculates i_owe_them when borrowed exceeds repayments made", () => {
      const txs: TransactionMoneyInput[] = [
        { type: "borrowed", amount: "8000.00", person: "Priya" },
        { type: "repayment_made", amount: "3000.00", person: "Priya" },
      ];

      const ledger = calculatePeopleLedger(txs);
      expect(ledger).toHaveLength(1);
      expect(ledger[0].person).toBe("Priya");
      expect(ledger[0].iOweThemPaise).toBe(500000n);
      expect(ledger[0].direction).toBe("i_owe_them");
      expect(ledger[0].netPaise).toBe(-500000n);
    });

    it("detects settled status when net is zero", () => {
      const txs: TransactionMoneyInput[] = [
        { type: "lent", amount: "1500.00", person: "Amit" },
        { type: "repayment_received", amount: "1500.00", person: "Amit" },
      ];

      const ledger = calculatePeopleLedger(txs);
      expect(ledger[0].direction).toBe("settled");
      expect(ledger[0].netPaise).toBe(0n);
    });

    it("flips direction correctly on over-repayment", () => {
      // Lent 1000, but person repaid 1500 (now I owe them 500)
      const txs: TransactionMoneyInput[] = [
        { type: "lent", amount: "1000.00", person: "Karan" },
        { type: "repayment_received", amount: "1500.00", person: "Karan" },
      ];

      const ledger = calculatePeopleLedger(txs);
      expect(ledger[0].direction).toBe("i_owe_them");
      expect(ledger[0].netPaise).toBe(-50000n);
    });
  });

  describe("Validation Rules", () => {
    it("requires category and forbids person for expense and income", () => {
      expect(
        validateTransactionRules({
          type: "expense",
          amount: "100.00",
          categoryId: "cat-1",
        }).valid
      ).toBe(true);

      expect(
        validateTransactionRules({
          type: "expense",
          amount: "100.00",
          categoryId: null,
        }).valid
      ).toBe(false);

      expect(
        validateTransactionRules({
          type: "expense",
          amount: "100.00",
          categoryId: "cat-1",
          person: "Rahul",
        }).valid
      ).toBe(false);
    });

    it("requires person and forbids category for lent, borrowed, repayment_*", () => {
      expect(
        validateTransactionRules({
          type: "lent",
          amount: "500.00",
          person: "Rahul",
        }).valid
      ).toBe(true);

      expect(
        validateTransactionRules({
          type: "lent",
          amount: "500.00",
          person: "",
        }).valid
      ).toBe(false);

      expect(
        validateTransactionRules({
          type: "borrowed",
          amount: "500.00",
          person: "Priya",
          categoryId: "cat-1",
        }).valid
      ).toBe(false);
    });

    it("rejects non-positive amounts", () => {
      expect(
        validateTransactionRules({
          type: "income",
          amount: "0.00",
          categoryId: "cat-1",
        }).valid
      ).toBe(false);

      expect(
        validateTransactionRules({
          type: "income",
          amount: "-50.00",
          categoryId: "cat-1",
        }).valid
      ).toBe(false);
    });
  });
});
