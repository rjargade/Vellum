/**
 * Neutralizes spreadsheet/CSV formula injection (CWE-1236).
 * Prefixes values starting with '=', '+', '-', '@', '\t', or '\r' with a single quote.
 */
export function sanitizeSpreadsheetCell(value: string | null | undefined): string {
  if (!value) return "";
  const str = String(value);
  if (/^[\s\t\r]*[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Escapes and sanitizes a value for RFC-4180 CSV cells.
 */
export function toSafeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '""';
  const sanitized =
    typeof value === "number" ? String(value) : sanitizeSpreadsheetCell(String(value));
  return `"${sanitized.replace(/"/g, '""')}"`;
}
