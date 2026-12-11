"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import {
  Edit2,
  Trash2,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  HandCoins,
  Plus,
  Wallet,
  Landmark,
  SlidersHorizontal,
} from "lucide-react";
import { formatINR, rupeesToPaise } from "@/lib/finance";
import { AppNav } from "@/components/app-nav";
import { DailySpendChart } from "@/components/daily-spend-chart";
import {
  CategoryBudgetsRail,
  type CategoryBudgetRow,
} from "@/components/category-budgets-rail";
import type { EditableTransaction, PreFillData } from "@/components/quick-add-sheet";
import { UndoToast } from "@/components/undo-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { PaymentMethod, StoredTransaction } from "@/lib/local-store";
import {
  PAYMENT_MODE_LABELS,
  groupTransactionsByDateLabel,
  isOutflowType,
  isPeopleType,
} from "@/lib/ledger-helpers";
import { cn } from "@/lib/utils";

const QuickAddSheet = dynamic(
  () => import("@/components/quick-add-sheet").then((m) => m.QuickAddSheet),
  { ssr: false }
);

const InitialSetupModal = dynamic(
  () => import("@/components/initial-setup-modal").then((m) => m.InitialSetupModal),
  { ssr: false }
);

type FilterTab = "digital" | "expense" | "income" | "all";

export default function DashboardPage() {
  const [selectedMonth, setSelectedMonth] = React.useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<FilterTab>("digital");
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string | null>(
    null
  );

  const [isLoading, setIsLoading] = React.useState(true);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [allTransactions, setAllTransactions] = React.useState<StoredTransaction[]>(
    []
  );
  const [monthlyReport, setMonthlyReport] = React.useState<any>(null);
  const [peopleLedger, setPeopleLedger] = React.useState<any[]>([]);
  const [linkedExcelName, setLinkedExcelName] = React.useState<string | null>(null);
  const [poolBalances, setPoolBalances] = React.useState({
    bankOpeningPaise: 0n,
    bankBalancePaise: 0n,
    cashOpeningPaise: 0n,
    cashBalancePaise: 0n,
    totalBalancePaise: 0n,
  });

  // First-time / edit opening balance setup modal
  const [setupModalOpen, setSetupModalOpen] = React.useState(false);
  const [setupIsEditing, setSetupIsEditing] = React.useState(false);

  // Slide-over drawer state (Create or Edit)
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [drawerPrefill, setDrawerPrefill] = React.useState<PreFillData | null>(null);
  const [editingTx, setEditingTx] = React.useState<EditableTransaction | null>(null);

  // Undo delete toast state
  const [deletedBackup, setDeletedBackup] = React.useState<StoredTransaction | null>(
    null
  );
  const undoTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadDashboardData = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const { localStore } = await import("@/lib/local-store");

      const rawAccounts = localStore.getAccounts();
      const rawCategories = localStore.getCategories();
      const allTxs = localStore.getTransactions();
      const monthly = localStore.getMonthlyReport(selectedMonth);
      const ledgerRes = localStore.getPeopleLedger();
      const fileName = await localStore.getLinkedExcelFileName();
      const pools = localStore.getPoolBalances();

      const computedAccounts = rawAccounts.map((a) => {
        const isCash = a.type === "cash" || a.id === "acc-cash";
        const balPaise = isCash ? pools.cashBalancePaise : pools.bankBalancePaise;
        return {
          ...a,
          balancePaise: balPaise.toString(),
        };
      });

      setAccounts(computedAccounts);
      setPoolBalances(pools);
      setCategories(rawCategories);
      setAllTransactions(allTxs);
      setMonthlyReport(monthly);
      setPeopleLedger(ledgerRes.ledger || []);
      setLinkedExcelName(fileName);

      if (!localStore.isSetupComplete() || (!fileName && allTxs.length === 0)) {
        setSetupIsEditing(false);
        setSetupModalOpen(true);
      }
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth]);

  React.useEffect(() => {
    loadDashboardData();
    const onExcelLinked = () => loadDashboardData();
    const onOpenSetup = () => {
      setSetupIsEditing(true);
      setSetupModalOpen(true);
    };
    const onOpenQuickAdd = () => {
      setEditingTx(null);
      setDrawerPrefill(null);
      setDrawerOpen(true);
    };
    window.addEventListener("vellum-excel-linked", onExcelLinked);
    window.addEventListener("vellum-open-setup", onOpenSetup);
    window.addEventListener("vellum-open-quickadd", onOpenQuickAdd);
    return () => {
      window.removeEventListener("vellum-excel-linked", onExcelLinked);
      window.removeEventListener("vellum-open-setup", onOpenSetup);
      window.removeEventListener("vellum-open-quickadd", onOpenQuickAdd);
    };
  }, [loadDashboardData]);

  // Transactions scoped to selected month
  const monthTransactions = React.useMemo(
    () =>
      allTransactions.filter((t) =>
        t.date.startsWith(selectedMonth)
      ),
    [allTransactions, selectedMonth]
  );

  // Separate Cash section transactions vs Digital (UPI/Bank/Card) monthly totals
  const cashMonthTransactions = React.useMemo(
    () =>
      monthTransactions.filter((tx) => {
        const isCash = tx.paymentMethod === "cash" || tx.accountId === "acc-cash";
        if (!isCash) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchNote = tx.note?.toLowerCase().includes(q);
          const matchPerson = tx.person?.toLowerCase().includes(q);
          const matchCat = tx.categoryName?.toLowerCase().includes(q);
          if (!matchNote && !matchPerson && !matchCat) return false;
        }
        return true;
      }),
    [monthTransactions, searchQuery]
  );

  const digitalMonthMetrics = React.useMemo(() => {
    let spentPaise = 0n;
    let receivedPaise = 0n;
    let cashSpentPaise = 0n;
    for (const tx of monthTransactions) {
      const amt = rupeesToPaise(tx.amount);
      const isCash = tx.paymentMethod === "cash" || tx.accountId === "acc-cash";
      const isInflow =
        tx.type === "income" ||
        tx.type === "borrowed" ||
        tx.type === "repayment_received";
      if (isCash) {
        if (!isInflow) cashSpentPaise += amt;
      } else {
        if (isInflow) receivedPaise += amt;
        else spentPaise += amt;
      }
    }
    return { spentPaise, receivedPaise, cashSpentPaise };
  }, [monthTransactions]);

  const filteredTransactions = React.useMemo(() => {
    return monthTransactions.filter((tx) => {
      const isCash = tx.paymentMethod === "cash" || tx.accountId === "acc-cash";

      if (activeTab === "digital") {
        if (isCash) return false;
      } else if (activeTab === "expense") {
        if (isCash || !["expense", "lent", "repayment_made"].includes(tx.type)) {
          return false;
        }
      } else if (activeTab === "income") {
        if (!["income", "borrowed", "repayment_received"].includes(tx.type)) {
          return false;
        }
      }

      if (selectedCategoryId && tx.categoryId !== selectedCategoryId) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNote = tx.note?.toLowerCase().includes(q);
        const matchPerson = tx.person?.toLowerCase().includes(q);
        const matchCat = tx.categoryName?.toLowerCase().includes(q);
        const matchAcc = tx.accountName?.toLowerCase().includes(q);
        const matchMode = tx.paymentMethod?.toLowerCase().includes(q);
        if (!matchNote && !matchPerson && !matchCat && !matchAcc && !matchMode) {
          return false;
        }
      }
      return true;
    });
  }, [monthTransactions, activeTab, selectedCategoryId, searchQuery]);

  // Group filtered transactions by date
  const groupedTransactions = React.useMemo(
    () => groupTransactionsByDateLabel(filteredTransactions),
    [filteredTransactions]
  );

  // Category budget rows for sticky right rail (real spend per expense category)
  const categoryBudgetRows: CategoryBudgetRow[] = React.useMemo(() => {
    const spendByCatId = new Map<string, bigint>();
    for (const tx of monthTransactions) {
      if (tx.type === "expense") {
        const key = tx.categoryId || "cat-misc";
        spendByCatId.set(
          key,
          (spendByCatId.get(key) || 0n) + rupeesToPaise(tx.amount)
        );
      }
    }

    return categories
      .filter((c) => c.type === "expense" || spendByCatId.has(c.id))
      .map((c) => ({
        id: c.id,
        name: c.name,
        color: c.color,
        spentRupees: Number(spendByCatId.get(c.id) || 0n) / 100,
      }))
      .sort((a, b) => b.spentRupees - a.spentRupees);
  }, [categories, monthTransactions]);

  const handleOpenCreate = () => {
    setEditingTx(null);
    setDrawerPrefill(null);
    setDrawerOpen(true);
  };

  const handleOpenAddMoney = (mode: PaymentMethod = "upi") => {
    setEditingTx(null);
    setDrawerPrefill({
      type: "income",
      paymentMethod: mode,
      note: mode === "cash" ? "Cash added to wallet" : "Payment received",
    });
    setDrawerOpen(true);
  };

  const handleOpenCashExpense = () => {
    setEditingTx(null);
    setDrawerPrefill({
      type: "expense",
      paymentMethod: "cash",
    });
    setDrawerOpen(true);
  };

  const handleOpenEdit = (tx: StoredTransaction) => {
    setDrawerPrefill(null);
    setEditingTx({
      id: tx.id,
      accountId: tx.accountId,
      paymentMethod: tx.paymentMethod,
      categoryId: tx.categoryId,
      date: tx.date,
      type: tx.type,
      amount: tx.amount,
      person: tx.person,
      note: tx.note,
      source: tx.source,
    });
    setDrawerOpen(true);
  };

  const handleDeleteTx = async (tx: StoredTransaction) => {
    const { localStore } = await import("@/lib/local-store");
    localStore.deleteTransaction(tx.id);
    setAllTransactions((prev) => prev.filter((item) => item.id !== tx.id));
    setDeletedBackup(tx);

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setDeletedBackup(null);
    }, 6000);

    loadDashboardData();
  };

  const handleUndoDelete = async () => {
    if (!deletedBackup) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    const { localStore } = await import("@/lib/local-store");
    localStore.addTransaction({
      accountId: deletedBackup.accountId,
      paymentMethod: deletedBackup.paymentMethod,
      categoryId: deletedBackup.categoryId,
      date: deletedBackup.date,
      type: deletedBackup.type,
      amount: deletedBackup.amount,
      person: deletedBackup.person,
      note: deletedBackup.note,
      source: deletedBackup.source,
    });
    setDeletedBackup(null);
    loadDashboardData();
  };

  const handleSettlePerson = (item: any) => {
    const isTheyOwe =
      item.direction === "they_owe_me" || item.status === "you_are_owed";
    const numAmount = (item.formattedAmount || "").replace(/[^0-9.]/g, "");
    setEditingTx(null);
    setDrawerPrefill({
      type: isTheyOwe ? "repayment_received" : "repayment_made",
      person: item.person,
      amount: numAmount || undefined,
      note: `Settlement with ${item.person}`,
    });
    setDrawerOpen(true);
  };

  const handleExportExcel = async () => {
    const { localStore } = await import("@/lib/local-store");
    localStore.exportToExcel();
  };

  const activeCategoryObj = categories.find((c) => c.id === selectedCategoryId);

  return (
    <AppNav
      selectedMonth={selectedMonth}
      onMonthChange={setSelectedMonth}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onOpenQuickAdd={handleOpenCreate}
      onDataChanged={loadDashboardData}
    >
      <div className="container max-w-6xl py-7 sm:py-10 space-y-6">
        {!isLoading && !linkedExcelName && (
          <div className="vellum-surface rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-status-warning/30">
            <p className="text-xs text-foreground">
              <span className="font-semibold text-status-warning">Excel Required:</span>{" "}
              Attach an existing <span className="tabular-mono">.xlsx</span> or create a new workbook before logging entries.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => window.dispatchEvent(new Event("vellum-open-excel-hub"))}
              className="h-8 text-xs rounded-xl"
            >
              Attach or Create Excel
            </Button>
          </div>
        )}
        {/* Asymmetric 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px] gap-8 items-start">
          {/* LEFT COLUMN: Unboxed Hero Summary, Daily Spend Rhythm, Tabs & Date-Grouped Ledger */}
          <div className="space-y-8 min-w-0">
            {/* Unboxed Editorial Hero Summary */}
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-14 w-72" />
                <Skeleton className="h-8 w-full max-w-md" />
              </div>
            ) : (
              <section aria-label="Monthly balance overview" className="space-y-5">
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-muted-foreground">
                    Bank &amp; Digital Balance (UPI · Card · Transfer) &middot;{" "}
                    <span className="tabular-mono">{selectedMonth}</span>
                  </p>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
                    <h1 className="font-serif text-5xl sm:text-6xl tracking-tight text-foreground leading-none tabular-mono">
                      {formatINR(poolBalances.bankBalancePaise, true)}
                    </h1>

                    {/* Inline Digital Spent & Received figures */}
                    <div className="flex items-center gap-6 sm:gap-8">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                          UPI / Card / Bank Spent
                        </span>
                        <span className="text-lg sm:text-xl font-semibold tabular-mono text-status-overspend">
                          {formatINR(digitalMonthMetrics.spentPaise, true)}
                        </span>
                      </div>
                      <div className="h-8 w-px bg-black/10 dark:bg-white/10" />
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-muted-foreground block">
                          Received
                        </span>
                        <span className="text-lg sm:text-xl font-semibold tabular-mono text-status-safe">
                          {formatINR(digitalMonthMetrics.receivedPaise, true)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Actions + Pool Balances Strip */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleOpenAddMoney("upi")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl vellum-cta text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Money / Received</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      setSetupIsEditing(true);
                      setSetupModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl vellum-pill text-xs font-medium text-foreground hover:opacity-90"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Edit Starting Balance</span>
                  </motion.button>

                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl vellum-pill text-xs">
                    <Landmark className="w-3.5 h-3.5 text-status-safe" />
                    <span className="text-muted-foreground">Bank Start</span>
                    <span className="font-semibold tabular-mono text-foreground">
                      {formatINR(poolBalances.bankOpeningPaise, true)}
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl vellum-pill text-xs">
                    <Wallet className="w-3.5 h-3.5 text-status-warning" />
                    <span className="text-muted-foreground">Cash Wallet</span>
                    <span className="font-semibold tabular-mono text-foreground">
                      {formatINR(poolBalances.cashBalancePaise, true)}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Minimalist Daily Spend Rhythm Chart */}
            <DailySpendChart
              month={selectedMonth}
              dailySpend={monthlyReport?.dailySpend || []}
            />

            {/* Separate Cash Wallet & Cash Expenses Section */}
            <section aria-label="Cash wallet and expenses" className="vellum-surface rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl vellum-pill flex items-center justify-center text-status-warning shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-serif text-xl sm:text-2xl text-foreground tracking-tight">
                      Cash Wallet &amp; Cash Expenses
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Separate from Bank / UPI / Card &middot; Cash Balance:{" "}
                      <span className="font-semibold tabular-mono text-foreground">
                        {formatINR(poolBalances.cashBalancePaise, true)}
                      </span>
                      {" "}&middot; Month Cash Spent:{" "}
                      <span className="font-semibold tabular-mono text-status-overspend">
                        {formatINR(digitalMonthMetrics.cashSpentPaise, true)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenAddMoney("cash")}
                    className="h-8 rounded-xl text-xs gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Cash</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleOpenCashExpense}
                    className="h-8 rounded-xl text-xs gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Cash Expense</span>
                  </Button>
                </div>
              </div>

              {cashMonthTransactions.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  No cash entries for <span className="tabular-mono">{selectedMonth}</span>. Log pocket cash spending here without touching your Bank / UPI balance.
                </p>
              ) : (
                <div className="rounded-2xl vellum-inset-track divide-y divide-black/[0.05] dark:divide-white/[0.06] overflow-hidden">
                  {cashMonthTransactions.map((tx) => {
                    const isOutflow = isOutflowType(tx.type);
                    return (
                      <div
                        key={tx.id}
                        className="group flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">
                            {tx.note || tx.person || tx.categoryName || "Cash entry"}
                          </p>
                          <p className="text-[10px] text-muted-foreground tabular-mono">
                            {new Date(tx.date).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })}{" "}
                            &middot; {tx.person ? tx.person : tx.categoryName || "Cash"}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(tx)}
                              aria-label="Edit cash entry"
                              className="p-1 rounded-lg vellum-pill text-muted-foreground hover:text-foreground"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTx(tx)}
                              aria-label="Delete cash entry"
                              className="p-1 rounded-lg vellum-pill text-muted-foreground hover:text-status-overspend"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <span
                            className={cn(
                              "text-xs font-semibold tabular-mono min-w-[72px] text-right",
                              isOutflow ? "text-foreground" : "text-status-safe"
                            )}
                          >
                            {isOutflow ? "-" : "+"}
                            {formatINR(tx.amount)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Filter Tabs & Active Category Indicator */}
            <section aria-label="Transaction ledger" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs
                  value={activeTab}
                  onValueChange={(v) => setActiveTab(v as FilterTab)}
                >
                  <TabsList>
                    <TabsTrigger value="digital">Bank · UPI · Card</TabsTrigger>
                    <TabsTrigger value="expense">Expenses</TabsTrigger>
                    <TabsTrigger value="income">Received</TabsTrigger>
                    <TabsTrigger value="all">All</TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="flex items-center gap-2">
                  {activeCategoryObj && (
                    <motion.button
                      type="button"
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setSelectedCategoryId(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl vellum-pill text-xs font-medium text-foreground"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: activeCategoryObj.color }}
                      />
                      <span>{activeCategoryObj.name}</span>
                      <X className="w-3 h-3 text-muted-foreground" />
                    </motion.button>
                  )}
                  <span className="text-xs tabular-mono text-muted-foreground">
                    {filteredTransactions.length}{" "}
                    {filteredTransactions.length === 1 ? "entry" : "entries"}
                  </span>
                </div>
              </div>

              {/* Date-Grouped Transaction Ledger */}
              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : groupedTransactions.length === 0 ? (
                <div className="vellum-surface rounded-3xl p-10 text-center space-y-3">
                  <h3 className="font-serif text-2xl text-foreground">
                    Quiet ledger for this view
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    No entries match your active filters for{" "}
                    <span className="tabular-mono">{selectedMonth}</span>. Log an
                    entry to start tracking your spend rhythm.
                  </p>
                  <div className="pt-1">
                    <Button size="sm" onClick={handleOpenCreate}>
                      Log First Entry
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {groupedTransactions.map((group) => (
                    <div key={group.label} className="space-y-2.5">
                      <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground tabular-mono px-1">
                        {group.label}
                      </h3>

                      <div className="vellum-surface rounded-3xl divide-y divide-black/[0.05] dark:divide-white/[0.06] overflow-hidden">
                        <AnimatePresence mode="popLayout" initial={false}>
                          {group.items.map((tx) => {
                            const isOutflow = isOutflowType(tx.type);
                            const isPeople = isPeopleType(tx.type);

                            return (
                              <motion.div
                                key={tx.id}
                                layout
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -16 }}
                                transition={{
                                  type: "spring",
                                  stiffness: 380,
                                  damping: 32,
                                }}
                                className="group flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                              >
                                <div className="flex items-center gap-3.5 min-w-0">
                                  <div className="w-9 h-9 rounded-2xl vellum-pill flex items-center justify-center shrink-0">
                                    {isPeople ? (
                                      <HandCoins className="w-4 h-4 text-status-warning" />
                                    ) : isOutflow ? (
                                      <ArrowDownLeft className="w-4 h-4 text-status-overspend" />
                                    ) : (
                                      <ArrowUpRight className="w-4 h-4 text-status-safe" />
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-sm font-medium text-foreground truncate">
                                        {tx.note ||
                                          (tx.person
                                            ? `${tx.person} (${tx.type.replace(
                                                "_",
                                                " "
                                              )})`
                                            : tx.categoryName || "Entry")}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                                      <span className="inline-flex items-center gap-1.5">
                                        <span
                                          className="w-1.5 h-1.5 rounded-full"
                                          style={{
                                            backgroundColor:
                                              tx.categoryColor || "#6B6A64",
                                          }}
                                        />
                                        <span>
                                          {tx.person
                                            ? tx.person
                                            : tx.categoryName || "General"}
                                        </span>
                                      </span>
                                      <span>&middot;</span>
                                      <span className="px-1.5 py-0.5 rounded-md vellum-pill text-[10px] font-semibold uppercase tracking-wide text-foreground">
                                        {PAYMENT_MODE_LABELS[tx.paymentMethod || "bank"]}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2.5 shrink-0">
                                  {/* Hover-revealed Edit/Delete actions */}
                                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.94 }}
                                      onClick={() => handleOpenEdit(tx)}
                                      aria-label="Edit entry"
                                      title="Edit entry"
                                      className="p-1.5 rounded-xl vellum-pill text-muted-foreground hover:text-foreground"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </motion.button>
                                    <motion.button
                                      type="button"
                                      whileTap={{ scale: 0.94 }}
                                      onClick={() => handleDeleteTx(tx)}
                                      aria-label="Delete entry"
                                      title="Delete entry"
                                      className="p-1.5 rounded-xl vellum-pill text-muted-foreground hover:text-status-overspend"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </motion.button>
                                  </div>

                                  <div className="text-right min-w-[84px]">
                                    <span
                                      className={cn(
                                        "text-sm font-semibold tabular-mono",
                                        isOutflow
                                          ? "text-foreground"
                                          : "text-status-safe"
                                      )}
                                    >
                                      {isOutflow ? "-" : "+"}
                                      {formatINR(tx.amount)}
                                    </span>
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN (Sticky Rail): Category Budgets, People Balances & Ledger Note */}
          <CategoryBudgetsRail
            categories={categoryBudgetRows}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
            peopleLedger={peopleLedger}
            onSettlePerson={handleSettlePerson}
            linkedExcelName={linkedExcelName}
            onExportExcel={handleExportExcel}
          />
        </div>
      </div>

      {/* Slide-Over Drawer for Creating / Editing Entries */}
      {drawerOpen && (
        <QuickAddSheet
          open={drawerOpen}
          onOpenChange={(val) => {
            setDrawerOpen(val);
            if (!val) setEditingTx(null);
          }}
          prefill={drawerPrefill}
          editingTransaction={editingTx}
          accounts={accounts}
          categories={categories}
          onTransactionCreated={() => loadDashboardData()}
          onTransactionUpdated={() => loadDashboardData()}
        />
      )}

      {/* First-Time / Edit Starting Balances Modal */}
      {setupModalOpen && (
        <InitialSetupModal
          open={setupModalOpen}
          isEditing={setupIsEditing}
          initialBankBalance={(Number(poolBalances.bankOpeningPaise) / 100).toFixed(2)}
          initialCashBalance={(Number(poolBalances.cashOpeningPaise) / 100).toFixed(2)}
          onClose={() => setSetupModalOpen(false)}
          onSaved={() => loadDashboardData()}
        />
      )}

      {/* Undo Delete Toast */}
      <UndoToast
        visible={Boolean(deletedBackup)}
        message="Entry removed from ledger"
        onUndo={handleUndoDelete}
        onDismiss={() => setDeletedBackup(null)}
      />
    </AppNav>
  );
}
