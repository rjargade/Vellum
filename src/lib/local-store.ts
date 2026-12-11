import {
  rupeesToPaise,
  paiseToRupees,
  formatINR,
  isPeopleTx,
  calculatePeopleLedger,
  type TransactionType,
  type TransactionMoneyInput,
} from "./finance";
import {
  createSpendWiseWorkbook,
  downloadWorkbook,
  getLinkedFileHandle,
  saveToLinkedExcelFile,
  storeLinkedFileHandle,
  clearLinkedFileHandle,
  pickOrLinkExcelFile,
  attachExistingExcelFile,
  parseExcelWorkbook,
  type ExcelTransactionRow,
  type ExcelAccountRow,
  type ExcelLedgerRow,
  type ExcelSummaryData,
} from "./excel-service";

export interface StoredTransaction {
  id: string;
  accountId: string;
  categoryId?: string | null;
  date: string; // ISO string
  type: TransactionType;
  amount: string; // rupees string, e.g. "450.00"
  person?: string | null;
  note?: string | null;
  source: string;
  createdAt: string;
  categoryName?: string;
  categoryIcon?: string;
  categoryColor?: string;
  accountName?: string;
}

export interface StoredAccount {
  id: string;
  name: string;
  type: "bank" | "cash" | "upi" | "credit_card";
  initialBalance: string;
}

export interface StoredCategory {
  id: string;
  name: string;
  type: "expense" | "income";
  icon: string;
  color: string;
}

const STORAGE_KEYS = {
  TRANSACTIONS: "spendwise_local_transactions_v2",
  ACCOUNTS: "spendwise_local_accounts_v2",
  CATEGORIES: "spendwise_local_categories_v2",
  USER_PROFILE: "spendwise_user_profile_v2",
  LINKED_FILE_NAME: "spendwise_linked_excel_name",
  ANTHROPIC_KEY: "spendwise_anthropic_api_key",
};

export const DEFAULT_ACCOUNTS: StoredAccount[] = [
  { id: "acc-bank", name: "Bank Account (Primary)", type: "bank", initialBalance: "0.00" },
  { id: "acc-upi", name: "UPI (GPay / PhonePe)", type: "upi", initialBalance: "0.00" },
  { id: "acc-cash", name: "Cash Wallet", type: "cash", initialBalance: "0.00" },
  { id: "acc-card", name: "Credit Card", type: "credit_card", initialBalance: "0.00" },
];

export const DEFAULT_CATEGORIES: StoredCategory[] = [
  { id: "cat-food", name: "Food & Dining", type: "expense", icon: "Utensils", color: "#F59E0B" },
  { id: "cat-groceries", name: "Groceries & Supermarket", type: "expense", icon: "ShoppingCart", color: "#10B981" },
  { id: "cat-shopping", name: "Shopping", type: "expense", icon: "ShoppingBag", color: "#EC4899" },
  { id: "cat-travel", name: "Travel & Fuel", type: "expense", icon: "Car", color: "#3B82F6" },
  { id: "cat-bills", name: "Bills & Utilities", type: "expense", icon: "Zap", color: "#8B5CF6" },
  { id: "cat-ent", name: "Entertainment", type: "expense", icon: "Film", color: "#6366F1" },
  { id: "cat-health", name: "Healthcare & Meds", type: "expense", icon: "HeartPulse", color: "#EF4444" },
  { id: "cat-housing", name: "Rent & Housing", type: "expense", icon: "Home", color: "#14B8A6" },
  { id: "cat-salary", name: "Salary & Compensation", type: "income", icon: "Briefcase", color: "#10B981" },
  { id: "cat-freelance", name: "Freelance & Consulting", type: "income", icon: "Sparkles", color: "#06B6D4" },
  { id: "cat-investment", name: "Investments & Dividends", type: "income", icon: "TrendingUp", color: "#8B5CF6" },
  { id: "cat-misc", name: "Other / Miscellaneous", type: "expense", icon: "CircleEllipsis", color: "#64748B" },
];

// Helper to safely read from localStorage
function getLocalItem<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : defaultValue;
  } catch (e) {
    console.warn(`[LocalStore] Failed to parse key ${key}:`, e);
    return defaultValue;
  }
}

// Helper to write to localStorage
function setLocalItem<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`[LocalStore] Failed to save key ${key}:`, e);
  }
}

/**
 * Main Client-Side Data Store for SpendWise
 */
export const localStore = {
  // -----------------------------------------------------------------
  // Transactions
  // -----------------------------------------------------------------
  getTransactions(): StoredTransaction[] {
    const rawTxs = getLocalItem<StoredTransaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    const cats = this.getCategories();
    const accs = this.getAccounts();

    const catMap = new Map(cats.map((c) => [c.id, c]));
    const accMap = new Map(accs.map((a) => [a.id, a]));

    return rawTxs
      .map((tx) => {
        const cat = tx.categoryId ? catMap.get(tx.categoryId) : undefined;
        const acc = accMap.get(tx.accountId);
        return {
          ...tx,
          categoryName: cat?.name || (tx.person ? `Split with ${tx.person}` : "Uncategorized"),
          categoryIcon: cat?.icon || "HandCoins",
          categoryColor: cat?.color || "#94A3B8",
          accountName: acc?.name || "Primary Account",
        };
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  },

  addTransaction(txData: Omit<StoredTransaction, "id" | "createdAt">): StoredTransaction {
    const txs = this.getTransactions();
    const newTx: StoredTransaction = {
      ...txData,
      id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
    };

    txs.unshift(newTx);
    setLocalItem(STORAGE_KEYS.TRANSACTIONS, txs);

    // Auto-save to linked Excel file in background
    this.triggerAutoSaveToExcel();

    return newTx;
  },

  updateTransaction(id: string, updates: Partial<StoredTransaction>): StoredTransaction | null {
    const txs = this.getTransactions();
    const idx = txs.findIndex((t) => t.id === id);
    if (idx === -1) return null;

    txs[idx] = { ...txs[idx], ...updates };
    setLocalItem(STORAGE_KEYS.TRANSACTIONS, txs);

    this.triggerAutoSaveToExcel();
    return txs[idx];
  },

  deleteTransaction(id: string): boolean {
    const txs = this.getTransactions();
    const filtered = txs.filter((t) => t.id !== id);
    if (filtered.length === txs.length) return false;

    setLocalItem(STORAGE_KEYS.TRANSACTIONS, filtered);
    this.triggerAutoSaveToExcel();
    return true;
  },

  // -----------------------------------------------------------------
  // Accounts
  // -----------------------------------------------------------------
  getAccounts(): StoredAccount[] {
    let accs = getLocalItem<StoredAccount[]>(STORAGE_KEYS.ACCOUNTS, []);
    if (accs.length === 0) {
      setLocalItem(STORAGE_KEYS.ACCOUNTS, DEFAULT_ACCOUNTS);
      return DEFAULT_ACCOUNTS;
    }

    // One-time migration: clear legacy sample balances (25000/5000/2000) so users start at 0
    if (typeof window !== "undefined" && !localStorage.getItem("vellum_zero_init_v1")) {
      const hasLegacyDefaults =
        accs.length === 4 &&
        accs[0]?.id === "acc-bank" &&
        accs[0]?.initialBalance === "25000.00" &&
        accs[1]?.id === "acc-upi" &&
        accs[1]?.initialBalance === "5000.00" &&
        accs[2]?.id === "acc-cash" &&
        accs[2]?.initialBalance === "2000.00";

      if (hasLegacyDefaults) {
        accs = DEFAULT_ACCOUNTS;
        setLocalItem(STORAGE_KEYS.ACCOUNTS, accs);
      }
      localStorage.setItem("vellum_zero_init_v1", "1");
    }

    return accs;
  },

  addAccount(acc: Omit<StoredAccount, "id">): StoredAccount {
    const accs = this.getAccounts();
    const newAcc: StoredAccount = {
      ...acc,
      initialBalance: acc.initialBalance || "0.00",
      id: `acc-${Date.now()}`,
    };
    accs.push(newAcc);
    setLocalItem(STORAGE_KEYS.ACCOUNTS, accs);
    this.triggerAutoSaveToExcel();
    return newAcc;
  },

  updateAccountBalance(id: string, initialBalance: string): StoredAccount | null {
    const accs = this.getAccounts();
    const idx = accs.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    const p = rupeesToPaise(initialBalance || "0");
    accs[idx] = { ...accs[idx], initialBalance: (Number(p) / 100).toFixed(2) };
    setLocalItem(STORAGE_KEYS.ACCOUNTS, accs);
    this.triggerAutoSaveToExcel();
    return accs[idx];
  },

  // -----------------------------------------------------------------
  // Categories
  // -----------------------------------------------------------------
  getCategories(): StoredCategory[] {
    const cats = getLocalItem<StoredCategory[]>(STORAGE_KEYS.CATEGORIES, []);
    if (cats.length === 0) {
      setLocalItem(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
      return DEFAULT_CATEGORIES;
    }
    return cats;
  },

  // -----------------------------------------------------------------
  // Financial Calculations & Totals (100% Integer Paise Math)
  // -----------------------------------------------------------------
  getTotals() {
    const txs = this.getTransactions();
    let totalIncomePaise = 0n;
    let totalExpensePaise = 0n;
    let totalLentPaise = 0n;
    let totalBorrowedPaise = 0n;

    for (const tx of txs) {
      const amountPaise = rupeesToPaise(tx.amount);

      switch (tx.type) {
        case "income":
        case "repayment_received":
          totalIncomePaise += amountPaise;
          break;
        case "expense":
        case "repayment_made":
          totalExpensePaise += amountPaise;
          break;
        case "lent":
          totalLentPaise += amountPaise;
          totalExpensePaise += amountPaise;
          break;
        case "borrowed":
          totalBorrowedPaise += amountPaise;
          totalIncomePaise += amountPaise;
          break;
        default:
          break;
      }
    }

    const netSavingsPaise = totalIncomePaise - totalExpensePaise;

    return {
      totalIncomePaise,
      totalExpensePaise,
      netSavingsPaise,
      totalLentPaise,
      totalBorrowedPaise,
      totalIncomeRupees: paiseToRupees(totalIncomePaise),
      totalExpenseRupees: paiseToRupees(totalExpensePaise),
      netSavingsRupees: paiseToRupees(netSavingsPaise),
      totalLentRupees: paiseToRupees(totalLentPaise),
      totalBorrowedRupees: paiseToRupees(totalBorrowedPaise),
      totalIncomeFormatted: formatINR(totalIncomePaise),
      totalExpenseFormatted: formatINR(totalExpensePaise),
      netSavingsFormatted: formatINR(netSavingsPaise),
    };
  },

  // -----------------------------------------------------------------
  // People Ledger (Who Owes Whom)
  // -----------------------------------------------------------------
  getPeopleLedger() {
    const txs = this.getTransactions();
    const moneyInputs: TransactionMoneyInput[] = txs
      .filter((t) => t.person && isPeopleTx(t.type))
      .map((t) => ({
        type: t.type,
        amount: t.amount,
        person: t.person,
      }));

    const entries = calculatePeopleLedger(moneyInputs);
    let overallNetPaise = 0n;

    const ledgerList = entries.map((e) => {
      overallNetPaise += e.netPaise;
      return {
        person: e.person,
        totalLentPaise: Number(e.lentPaise),
        totalBorrowedPaise: Number(e.borrowedPaise),
        netBalancePaise: Number(e.netPaise),
        direction: e.direction,
        formattedAmount: e.formattedAmount,
        status:
          e.direction === "they_owe_me"
            ? ("you_are_owed" as const)
            : e.direction === "i_owe_them"
            ? ("you_owe" as const)
            : ("settled" as const),
        formattedNetBalance: e.formattedAmount,
      };
    });

    return {
      ledger: ledgerList,
      overallNetPaise: Number(overallNetPaise),
      overallFormatted: formatINR(overallNetPaise, true),
      net: formatINR(overallNetPaise, true),
    };
  },

  // -----------------------------------------------------------------
  // Monthly Reporting Data
  // -----------------------------------------------------------------
  getMonthlyReport(yearMonth?: string) {
    const targetMonth = yearMonth || new Date().toISOString().slice(0, 7);
    const txs = this.getTransactions().filter((t) => t.date.startsWith(targetMonth));

    let monthlyIncomePaise = 0n;
    let monthlyExpensePaise = 0n;
    const catMap = new Map<string, { name: string; color: string; amountPaise: bigint }>();
    const dailyMap = new Map<string, bigint>();

    for (const tx of txs) {
      const p = rupeesToPaise(tx.amount);
      const day = tx.date.slice(0, 10);

      if (tx.type === "income" || tx.type === "repayment_received") {
        monthlyIncomePaise += p;
      } else if (tx.type === "expense" || tx.type === "lent" || tx.type === "repayment_made") {
        monthlyExpensePaise += p;

        // Daily spend
        dailyMap.set(day, (dailyMap.get(day) || 0n) + p);

        // Category breakdown
        const catKey = tx.categoryId || "cat-misc";
        const catName = tx.categoryName || "General";
        const catColor = tx.categoryColor || "#64748B";

        const existing = catMap.get(catKey) || { name: catName, color: catColor, amountPaise: 0n };
        existing.amountPaise += p;
        catMap.set(catKey, existing);
      }
    }

    const categoryBreakdown = Array.from(catMap.values()).map((c) => ({
      category: c.name,
      amount: paiseToRupees(c.amountPaise),
      formattedAmount: formatINR(c.amountPaise),
      percentage:
        monthlyExpensePaise > 0n
          ? Number(((Number(c.amountPaise) / Number(monthlyExpensePaise)) * 100).toFixed(1))
          : 0,
      color: c.color,
    }));

    const dailySpend = Array.from(dailyMap.entries())
      .map(([date, amountPaise]) => ({
        date,
        day: date.slice(8),
        amount: paiseToRupees(amountPaise),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      month: targetMonth,
      totalIncomePaise: monthlyIncomePaise,
      totalExpensePaise: monthlyExpensePaise,
      netSavingsPaise: monthlyIncomePaise - monthlyExpensePaise,
      totalIncomeFormatted: formatINR(monthlyIncomePaise),
      totalExpenseFormatted: formatINR(monthlyExpensePaise),
      netSavingsFormatted: formatINR(monthlyIncomePaise - monthlyExpensePaise),
      categoryBreakdown,
      dailySpend,
      transactionCount: txs.length,
      recentTransactions: txs.slice(0, 10),
    };
  },

  // -----------------------------------------------------------------
  // Excel File Integration & Automatic Append
  // -----------------------------------------------------------------

  /**
   * Builds the exportable Excel data structures
   */
  prepareExcelData() {
    const txs = this.getTransactions();
    const accs = this.getAccounts();
    const ledgerData = this.getPeopleLedger();
    const totals = this.getTotals();
    const monthly = this.getMonthlyReport();

    const excelTxs: ExcelTransactionRow[] = txs.map((t) => ({
      id: t.id,
      date: t.date,
      type: t.type,
      category: t.categoryName || "General",
      account: t.accountName || "Account",
      amount: paiseToRupees(rupeesToPaise(t.amount)),
      person: t.person,
      note: t.note,
      source: t.source,
      createdAt: t.createdAt,
    }));

    const excelAccs: ExcelAccountRow[] = accs.map((a) => {
      // Calculate current balance based on txs
      let balPaise = rupeesToPaise(a.initialBalance);
      for (const t of txs.filter((tx) => tx.accountId === a.id)) {
        const amt = rupeesToPaise(t.amount);
        if (t.type === "income" || t.type === "borrowed" || t.type === "repayment_received") {
          balPaise += amt;
        } else {
          balPaise -= amt;
        }
      }
      return {
        name: a.name,
        type: a.type,
        balance: paiseToRupees(balPaise),
      };
    });

    const excelLedger: ExcelLedgerRow[] = ledgerData.ledger.map((l) => ({
      person: l.person,
      totalLent: paiseToRupees(l.totalLentPaise),
      totalBorrowed: paiseToRupees(l.totalBorrowedPaise),
      netBalance: paiseToRupees(l.netBalancePaise),
      status:
        l.status === "you_are_owed"
          ? `You get back ${l.formattedNetBalance}`
          : l.status === "you_owe"
          ? `You owe ${l.formattedNetBalance}`
          : "Settled",
    }));

    const excelSummary: ExcelSummaryData = {
      totalIncome: totals.totalIncomeRupees,
      totalExpense: totals.totalExpenseRupees,
      netSavings: totals.netSavingsRupees,
      totalLent: totals.totalLentRupees,
      totalBorrowed: totals.totalBorrowedRupees,
      categoryBreakdown: monthly.categoryBreakdown.map((c) => ({
        category: c.category,
        amount: c.amount,
        percentage: c.percentage,
      })),
    };

    return {
      transactions: excelTxs,
      accounts: excelAccs,
      ledger: excelLedger,
      summary: excelSummary,
    };
  },

  /**
   * Generates and triggers a direct browser download of the full Excel file
   */
  exportToExcel(fileName?: string) {
    const data = this.prepareExcelData();
    const wb = createSpendWiseWorkbook(data);
    const name = fileName || `SpendWise_${new Date().toISOString().slice(0, 10)}.xlsx`;
    downloadWorkbook(wb, name);
  },

  /**
   * Automatically saves to the linked Excel file on disk if linked by user
   */
  async triggerAutoSaveToExcel(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    try {
      const handle = await getLinkedFileHandle();
      if (!handle) return false;

      const data = this.prepareExcelData();
      const wb = createSpendWiseWorkbook(data);
      const saved = await saveToLinkedExcelFile(handle, wb);
      if (saved) {
        console.log(`[Excel Auto-Save] Appended and updated ${handle.name} successfully.`);
      }
      return saved;
    } catch (err) {
      console.warn("[Excel Auto-Save] Auto-save skipped or error:", err);
      return false;
    }
  },

  /**
   * Creates a new local Excel file via File System Access API where everything is stored
   */
  async linkLocalExcelFile(): Promise<string | null> {
    const handle = await pickOrLinkExcelFile();
    if (!handle) return null;

    // Immediately write current data into the newly created file
    const data = this.prepareExcelData();
    const wb = createSpendWiseWorkbook(data);
    await saveToLinkedExcelFile(handle, wb);

    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.LINKED_FILE_NAME, handle.name);
    }
    return handle.name;
  },

  /**
   * Attaches an existing Excel (.xlsx) file on disk, imports its entries, and keeps it synced
   */
  async attachLocalExcelFile(): Promise<{ fileName: string; importedCount: number } | null> {
    const attached = await attachExistingExcelFile();
    if (!attached) return null;

    let importedCount = 0;
    try {
      const res = await this.importFromExcel(attached.buffer, { allowEmpty: true });
      importedCount = res.importedCount;
    } catch {
      // File may be blank or new; initialize it with Vellum structure
    }

    // Write back synchronized workbook structure so all tabs remain up to date
    const data = this.prepareExcelData();
    const wb = createSpendWiseWorkbook(data);
    await saveToLinkedExcelFile(attached.handle, wb);

    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.LINKED_FILE_NAME, attached.handle.name);
    }
    return { fileName: attached.handle.name, importedCount };
  },

  /**
   * Unlinks the currently connected local Excel file
   */
  async unlinkLocalExcelFile(): Promise<void> {
    await clearLinkedFileHandle();
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_KEYS.LINKED_FILE_NAME);
    }
  },

  /**
   * Checks if a local Excel file is currently linked
   */
  async getLinkedExcelFileName(): Promise<string | null> {
    if (typeof window === "undefined") return null;
    const name = localStorage.getItem(STORAGE_KEYS.LINKED_FILE_NAME);
    const handle = await getLinkedFileHandle();
    return handle ? handle.name || name : null;
  },

  /**
   * Imports an uploaded Excel file, parsing its transactions and accounts into local storage
   */
  async importFromExcel(
    fileBuffer: ArrayBuffer,
    options?: { allowEmpty?: boolean }
  ): Promise<{ importedCount: number }> {
    const parsed = parseExcelWorkbook(fileBuffer);
    if (!parsed.transactions.length && !options?.allowEmpty) {
      throw new Error("No valid transactions found in the uploaded Excel workbook.");
    }

    const currentTxs = this.getTransactions();
    const accounts = this.getAccounts();
    const categories = this.getCategories();
    const defaultAccId = accounts[0]?.id || "acc-bank";

    let importedCount = 0;
    const existingIds = new Set(currentTxs.map((t) => t.id));

    for (const raw of parsed.transactions) {
      if (!existingIds.has(raw.id)) {
        // Match category
        const cat = categories.find(
          (c) => c.name.toLowerCase() === raw.category.toLowerCase()
        );
        // Match account
        const acc = accounts.find(
          (a) => a.name.toLowerCase() === raw.account.toLowerCase()
        );

        currentTxs.push({
          id: raw.id,
          date: raw.date,
          type: (raw.type as TransactionType) || "expense",
          amount: raw.amount.toFixed(2),
          categoryId: cat?.id || null,
          accountId: acc?.id || defaultAccId,
          person: raw.person,
          note: raw.note,
          source: raw.source || "excel_import",
          createdAt: raw.createdAt || new Date().toISOString(),
        });
        importedCount++;
      }
    }

    setLocalItem(STORAGE_KEYS.TRANSACTIONS, currentTxs);
    this.triggerAutoSaveToExcel();
    return { importedCount };
  },

  // -----------------------------------------------------------------
  // User Profile & Settings
  // -----------------------------------------------------------------
  getUserProfile(): { name: string; currency: string } {
    return getLocalItem(STORAGE_KEYS.USER_PROFILE, {
      name: "My Personal Ledger",
      currency: "INR (₹)",
    });
  },

  updateUserProfile(profile: { name: string; currency?: string }) {
    setLocalItem(STORAGE_KEYS.USER_PROFILE, profile);
  },

  getAnthropicApiKey(): string {
    if (typeof window === "undefined") return "";
    return localStorage.getItem(STORAGE_KEYS.ANTHROPIC_KEY) || "";
  },

  setAnthropicApiKey(key: string) {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEYS.ANTHROPIC_KEY, key.trim());
  },

  /**
   * Clears all local data (Reset)
   */
  resetAllData() {
    if (typeof window === "undefined") return;
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.ACCOUNTS);
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
    localStorage.removeItem(STORAGE_KEYS.LINKED_FILE_NAME);
    clearLinkedFileHandle();
  },
};
