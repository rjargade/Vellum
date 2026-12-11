import { describe, it, expect } from "vitest";
import { sanitizeSpreadsheetCell, toSafeCsvCell } from "@/lib/sanitize";
import { parseExcelWorkbook } from "@/lib/excel-service";

describe("Security Hardening", () => {
  describe("Spreadsheet & CSV Formula Injection Protection", () => {
    it("neutralizes dangerous formula prefixes", () => {
      expect(sanitizeSpreadsheetCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
      expect(sanitizeSpreadsheetCell("+1+1")).toBe("'+1+1");
      expect(sanitizeSpreadsheetCell("-1+1")).toBe("'-1+1");
      expect(sanitizeSpreadsheetCell("@SUM(1+1)")).toBe("'@SUM(1+1)");
      expect(sanitizeSpreadsheetCell("\t=1+1")).toBe("'\t=1+1");
      expect(sanitizeSpreadsheetCell("  =HYPERLINK(\"http://evil.com\")")).toBe(
        "'  =HYPERLINK(\"http://evil.com\")"
      );
    });

    it("leaves normal text untouched", () => {
      expect(sanitizeSpreadsheetCell("Swiggy Dinner")).toBe("Swiggy Dinner");
      expect(sanitizeSpreadsheetCell("450.00")).toBe("450.00");
      expect(sanitizeSpreadsheetCell("")).toBe("");
      expect(sanitizeSpreadsheetCell(null)).toBe("");
    });

    it("safely quotes and sanitizes CSV cells", () => {
      expect(toSafeCsvCell('=1+1,"quoted"')).toBe(`"'=1+1,""quoted"""`);
      expect(toSafeCsvCell(123.45)).toBe('"123.45"');
    });
  });

  describe("Excel Import Validation", () => {
    it("rejects empty or non-Excel buffers", () => {
      const textBuf = new TextEncoder().encode("<html><script>alert(1)</script></html>").buffer;
      expect(() => parseExcelWorkbook(textBuf)).toThrow(/Invalid Excel file format/);

      const emptyBuf = new ArrayBuffer(0);
      expect(() => parseExcelWorkbook(emptyBuf)).toThrow(/Empty or invalid/);
    });

    it("rejects oversized files (>5MB)", () => {
      const large = new ArrayBuffer(5 * 1024 * 1024 + 10);
      expect(() => parseExcelWorkbook(large)).toThrow(/exceeds 5 MB/);
    });
  });
});
