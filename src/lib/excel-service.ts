import * as XLSX from "xlsx";
import { formatINR, paiseToRupees, rupeesToPaise } from "./finance";
import { sanitizeSpreadsheetCell } from "./sanitize";

export interface ExcelTransactionRow {
  id: string;
  date: string;
  type: string;
  category: string;
  account: string;
  amount: number; // in rupees
  person?: string | null;
  note?: string | null;
  source?: string;
  createdAt?: string;
}

export interface ExcelAccountRow {
  name: string;
  type: string;
  balance: number;
  openingBalance?: number;
}

export interface ExcelLedgerRow {
  person: string;
  totalLent: number;
  totalBorrowed: number;
  netBalance: number;
  status: string;
}

export interface ExcelSummaryData {
  totalIncome: number;
  totalExpense: number;
  netSavings: number;
  totalLent: number;
  totalBorrowed: number;
  monthlyBreakdown?: Array<{ month: string; income: number; expense: number; net: number }>;
  categoryBreakdown?: Array<{ category: string; amount: number; percentage: number }>;
}

/**
 * Creates a comprehensive multi-tab Excel workbook from SpendWise data
 */
export function createSpendWiseWorkbook(data: {
  transactions: ExcelTransactionRow[];
  accounts: ExcelAccountRow[];
  ledger: ExcelLedgerRow[];
  summary: ExcelSummaryData;
}): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  // ----------------------------------------------------
  // 1. Summary Sheet
  // ----------------------------------------------------
  const summaryRows: any[][] = [
    ["SPENDWISE FINANCIAL OVERVIEW & TOTALS"],
    ["Generated on:", new Date().toLocaleString()],
    [],
    ["METRIC", "AMOUNT (INR)"],
    ["Total Income", data.summary.totalIncome],
    ["Total Expenses", data.summary.totalExpense],
    ["Net Savings", data.summary.netSavings],
    ["Total Lent to Others (Receivable)", data.summary.totalLent],
    ["Total Borrowed from Others (Payable)", data.summary.totalBorrowed],
    [],
  ];

  // Category breakdown table
  if (data.summary.categoryBreakdown && data.summary.categoryBreakdown.length > 0) {
    summaryRows.push(["CATEGORY BREAKDOWN"]);
    summaryRows.push(["Category", "Total Spent (INR)", "Share (%)"]);
    data.summary.categoryBreakdown.forEach((cat) => {
      summaryRows.push([cat.category, cat.amount, `${cat.percentage.toFixed(1)}%`]);
    });
    summaryRows.push([]);
  }

  // Monthly breakdown table
  if (data.summary.monthlyBreakdown && data.summary.monthlyBreakdown.length > 0) {
    summaryRows.push(["MONTHLY PERFORMANCE"]);
    summaryRows.push(["Month", "Income (INR)", "Expense (INR)", "Net (INR)"]);
    data.summary.monthlyBreakdown.forEach((m) => {
      summaryRows.push([m.month, m.income, m.expense, m.net]);
    });
  }

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet["!cols"] = [{ wch: 35 }, { wch: 22 }, { wch: 15 }, { wch: 15 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, "Summary & Totals");

  // ----------------------------------------------------
  // 2. Transactions Sheet
  // ----------------------------------------------------
  const txHeaders = [
    "ID",
    "Date",
    "Type",
    "Category",
    "Account",
    "Amount (INR)",
    "Person / Debt Entity",
    "Notes / Description",
    "Source",
    "Logged At",
  ];

  const txRows = data.transactions.map((t) => [
    sanitizeSpreadsheetCell(t.id),
    t.date ? t.date.slice(0, 10) : "",
    sanitizeSpreadsheetCell(t.type.toUpperCase()),
    sanitizeSpreadsheetCell(t.category || "Uncategorized"),
    sanitizeSpreadsheetCell(t.account || "Default"),
    t.amount,
    sanitizeSpreadsheetCell(t.person || ""),
    sanitizeSpreadsheetCell(t.note || ""),
    sanitizeSpreadsheetCell(t.source || "manual"),
    t.createdAt || new Date().toISOString(),
  ]);

  const txSheet = XLSX.utils.aoa_to_sheet([txHeaders, ...txRows]);
  txSheet["!cols"] = [
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 22 },
    { wch: 32 },
    { wch: 14 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, txSheet, "Transactions");

  // ----------------------------------------------------
  // 3. People Ledger Sheet
  // ----------------------------------------------------
  const ledgerHeaders = [
    "Person Name",
    "Total Lent (INR)",
    "Total Borrowed (INR)",
    "Net Balance (INR)",
    "Settlement Status",
  ];

  const ledgerRows = data.ledger.map((l) => [
    sanitizeSpreadsheetCell(l.person),
    l.totalLent,
    l.totalBorrowed,
    l.netBalance,
    sanitizeSpreadsheetCell(l.status),
  ]);

  const ledgerSheet = XLSX.utils.aoa_to_sheet([ledgerHeaders, ...ledgerRows]);
  ledgerSheet["!cols"] = [
    { wch: 26 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, ledgerSheet, "People Ledger");

  // ----------------------------------------------------
  // 4. Accounts Sheet
  // ----------------------------------------------------
  const accHeaders = [
    "Account Name",
    "Account Type",
    "Opening Balance (INR)",
    "Current Balance (INR)",
  ];
  const accRows = data.accounts.map((a) => [
    sanitizeSpreadsheetCell(a.name),
    sanitizeSpreadsheetCell(a.type.toUpperCase()),
    a.openingBalance ?? a.balance,
    a.balance,
  ]);

  const accSheet = XLSX.utils.aoa_to_sheet([accHeaders, ...accRows]);
  accSheet["!cols"] = [{ wch: 28 }, { wch: 18 }, { wch: 22 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, accSheet, "Accounts");

  return wb;
}

/**
 * Converts a workbook to an ArrayBuffer for file saving or writing
 */
export function workbookToArrayBuffer(wb: XLSX.WorkBook): ArrayBuffer {
  return XLSX.write(wb, { bookType: "xlsx", type: "array" });
}

/**
 * Triggers a direct browser file download of the workbook
 */
export function downloadWorkbook(wb: XLSX.WorkBook, fileName = "SpendWise_Financials.xlsx") {
  if (typeof window === "undefined") return;
  XLSX.writeFile(wb, fileName);
}

// ----------------------------------------------------
// Browser File System Access API (Direct Local File Auto-Save)
// ----------------------------------------------------

const DB_NAME = "spendwise_excel_db";
const STORE_NAME = "file_handles";
const HANDLE_KEY = "linked_excel_file_handle";

/**
 * Open IndexedDB to store/retrieve the FileSystemFileHandle
 */
function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("IndexedDB not supported"));
    }
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Stores a linked FileSystemFileHandle in IndexedDB
 */
export async function storeLinkedFileHandle(handle: FileSystemFileHandle): Promise<void> {
  const db = await openHandleDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(handle, HANDLE_KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Retrieves the stored FileSystemFileHandle from IndexedDB
 */
export async function getLinkedFileHandle(): Promise<FileSystemFileHandle | null> {
  try {
    const db = await openHandleDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(HANDLE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

/**
 * Clears the stored FileSystemFileHandle
 */
export async function clearLinkedFileHandle(): Promise<void> {
  try {
    const db = await openHandleDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(HANDLE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore error
  }
}

/**
 * Requests the user to create a new Excel file on disk where all ledger data is stored
 */
export async function pickOrLinkExcelFile(): Promise<FileSystemFileHandle | null> {
  if (typeof window === "undefined" || !(window as any).showSaveFilePicker) {
    throw new Error("File System Access API is not supported in this browser. You can still download and import Excel files freely!");
  }

  try {
    const handle: FileSystemFileHandle = await (window as any).showSaveFilePicker({
      suggestedName: "Vellum_Ledger.xlsx",
      types: [
        {
          description: "Microsoft Excel Workbook (*.xlsx)",
          accept: {
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
          },
        },
      ],
    });

    await storeLinkedFileHandle(handle);
    return handle;
  } catch (err: any) {
    if (err.name === "AbortError") {
      return null;
    }
    throw err;
  }
}

/**
 * Lets the user attach an existing Excel (.xlsx) file from disk, reads its contents, and stores the handle for auto-save
 */
export async function attachExistingExcelFile(): Promise<{
  handle: FileSystemFileHandle;
  buffer: ArrayBuffer;
} | null> {
  if (typeof window === "undefined" || !(window as any).showOpenFilePicker) {
    throw new Error("File System Access API is not supported in this browser. Use Import .xlsx below instead.");
  }

  try {
    const [handle]: FileSystemFileHandle[] = await (window as any).showOpenFilePicker({
      multiple: false,
      types: [
        {
          description: "Microsoft Excel Workbook (*.xlsx)",
          accept: {
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
          },
        },
      ],
    });
    if (!handle) return null;

    // Request readwrite permission upfront so auto-append works immediately
    const opts = { mode: "readwrite" as const };
    if ((handle as any).queryPermission && (await (handle as any).queryPermission(opts)) !== "granted") {
      const perm = await (handle as any).requestPermission(opts);
      if (perm !== "granted") {
        throw new Error("Write permission is required to sync changes back to your attached Excel file.");
      }
    }

    const file = await handle.getFile();
    const buffer = await file.arrayBuffer();
    await storeLinkedFileHandle(handle);
    return { handle, buffer };
  } catch (err: any) {
    if (err.name === "AbortError") {
      return null;
    }
    throw err;
  }
}

/**
 * Writes workbook data directly into the linked Excel file on the user's disk
 */
export async function saveToLinkedExcelFile(
  handle: FileSystemFileHandle,
  wb: XLSX.WorkBook
): Promise<boolean> {
  try {
    // Verify permission
    const opts = { mode: "readwrite" as const };
    if ((handle as any).queryPermission && (await (handle as any).queryPermission(opts)) !== "granted") {
      const perm = await (handle as any).requestPermission(opts);
      if (perm !== "granted") return false;
    }

    const buffer = workbookToArrayBuffer(wb);
    const writable = await (handle as any).createWritable();
    await writable.write(buffer);
    await writable.close();
    return true;
  } catch (err) {
    console.warn("[Excel Auto-Save] Failed to write directly to linked file:", err);
    return false;
  }
}

const MAX_EXCEL_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB

function stripUnsafeKeys(row: Record<string, unknown>): Record<string, any> {
  const safe: Record<string, any> = {};
  for (const [k, v] of Object.entries(row)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    safe[k] = v;
  }
  return safe;
}

function parseExcelDate(rawVal: unknown): string {
  if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
    // Excel serial date number (days since 1899-12-30 UTC)
    const utcMillis = Math.round((rawVal - 25569) * 86400 * 1000);
    const d = new Date(utcMillis);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  const str = String(rawVal || "").trim();
  if (!str) return new Date().toISOString();

  // ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const d = new Date(`${str}T12:00:00.000Z`);
    if (!isNaN(d.getTime())) return d.toISOString();
  }

  // DD/MM/YYYY or D/M/YYYY (common Indian/UK spreadsheet format)
  const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const mon = parseInt(dmyMatch[2], 10);
    const yr = parseInt(dmyMatch[3], 10);
    if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31) {
      const d = new Date(Date.UTC(yr, mon - 1, day, 12, 0, 0));
      if (!isNaN(d.getTime())) return d.toISOString();
    }
  }

  const parsed = new Date(str);
  return !isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
}

/**
 * Parses an uploaded Excel file back into structured transactions and accounts.
 * Enforces file size, container magic bytes (ZIP/OLE2), and prototype pollution stripping.
 */
export function parseExcelWorkbook(fileBuffer: ArrayBuffer): {
  transactions: ExcelTransactionRow[];
  accounts: ExcelAccountRow[];
} {
  if (!fileBuffer || fileBuffer.byteLength < 4) {
    throw new Error("Empty or invalid Excel file.");
  }
  if (fileBuffer.byteLength > MAX_EXCEL_IMPORT_BYTES) {
    throw new Error("Excel file exceeds 5 MB import limit.");
  }

  const header = new Uint8Array(fileBuffer.slice(0, 4));
  const isZipXlsx = header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04;
  const isOleXls = header[0] === 0xd0 && header[1] === 0xcf && header[2] === 0x11 && header[3] === 0xe0;
  if (!isZipXlsx && !isOleXls) {
    throw new Error("Invalid Excel file format. Expected a valid .xlsx or .xls workbook.");
  }

  const wb = XLSX.read(fileBuffer, { type: "array", cellFormula: false, cellHTML: false });

  const transactions: ExcelTransactionRow[] = [];
  const accounts: ExcelAccountRow[] = [];

  // Parse Transactions sheet
  const txSheet = wb.Sheets["Transactions"];
  if (txSheet) {
    const rawTxRows: any[] = XLSX.utils.sheet_to_json(txSheet);
    rawTxRows.forEach((unsafeRow, idx) => {
      const row = stripUnsafeKeys(unsafeRow);
      const amountVal = parseFloat(row["Amount (INR)"] || row["Amount"] || "0");
      if (Number.isFinite(amountVal) && amountVal > 0) {
        transactions.push({
          id: String(row["ID"] || `imported-${Date.now()}-${idx}`),
          date: parseExcelDate(row["Date"]),
          type: String(row["Type"] || "expense").toLowerCase(),
          category: String(row["Category"] || "General"),
          account: String(row["Account"] || "Primary Account"),
          amount: amountVal,
          person: row["Person / Debt Entity"] || row["Person"] || null,
          note: row["Notes / Description"] || row["Notes"] || null,
          source: String(row["Source"] || "excel_import"),
          createdAt: String(row["Logged At"] || new Date().toISOString()),
        });
      }
    });
  }

  // Parse Accounts sheet
  const accSheet = wb.Sheets["Accounts"];
  if (accSheet) {
    const rawAccRows: any[] = XLSX.utils.sheet_to_json(accSheet);
    rawAccRows.forEach((unsafeRow) => {
      const row = stripUnsafeKeys(unsafeRow);
      const bal = parseFloat(row["Current Balance (INR)"] || row["Balance"] || "0");
      const rawOpening = row["Opening Balance (INR)"];
      const opening =
        rawOpening !== undefined && rawOpening !== ""
          ? parseFloat(rawOpening)
          : undefined;
      accounts.push({
        name: String(row["Account Name"] || row["Name"] || "Account"),
        type: String(row["Account Type"] || row["Type"] || "bank").toLowerCase(),
        balance: Number.isFinite(bal) ? bal : 0,
        openingBalance:
          opening !== undefined && Number.isFinite(opening) ? opening : undefined,
      });
    });
  }

  return { transactions, accounts };
}
