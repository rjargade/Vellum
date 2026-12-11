"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { formatINR, type TransactionType } from "@/lib/finance";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppNav } from "@/components/app-nav";
import {
  QuickAddSheet,
  type EditableTransaction,
} from "@/components/quick-add-sheet";
import { UndoToast } from "@/components/undo-toast";
import {
  ArrowDownLeft,
  ArrowUpRight,
  HandCoins,
  Trash2,
  Edit2,
  Calendar,
} from "lucide-react";
import type { PaymentMethod, StoredTransaction } from "@/lib/local-store";
import { cn } from "@/lib/utils";

const MODE_LABELS: Record<PaymentMethod, string> = {
  upi: "UPI",
  bank: "Bank",
  card: "Card",
  cash: "Cash",
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = React.useState<StoredTransaction[]>(
    []
  );
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Filters
  const [selectedMonth, setSelectedMonth] = React.useState(
    new Date().toISOString().slice(0, 7)
  );
  const [selectedType, setSelectedType] = React.useState<string>("all");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [selectedAccount, setSelectedAccount] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  // Drawer & Undo state
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingTx, setEditingTx] = React.useState<EditableTransaction | null>(
    null
  );
  const [deletedBackup, setDeletedBackup] =
    React.useState<StoredTransaction | null>(null);
  const undoTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadData = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const { localStore } = await import("@/lib/local-store");
      const allTxs = localStore.getTransactions();
      const filtered = selectedMonth
        ? allTxs.filter((t) => t.date.startsWith(selectedMonth))
        : allTxs;

      setTransactions(filtered);
      setAccounts(localStore.getAccounts());
      setCategories(localStore.getCategories());
    } catch (err) {
      console.error("Error loading transactions:", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStartEdit = (tx: StoredTransaction) => {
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
    setTransactions((prev) => prev.filter((t) => t.id !== tx.id));
    setDeletedBackup(tx);

    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setDeletedBackup(null);
    }, 6000);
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
    loadData();
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (selectedType === "expense_group") {
      if (!["expense", "lent", "repayment_made"].includes(tx.type)) return false;
    } else if (selectedType === "income_group") {
      if (!["income", "borrowed", "repayment_received"].includes(tx.type))
        return false;
    } else if (selectedType !== "all" && tx.type !== selectedType) {
      return false;
    }
    if (selectedCategory !== "all" && tx.categoryId !== selectedCategory)
      return false;
    if (selectedAccount !== "all") {
      if (selectedAccount === "digital") {
        if (tx.paymentMethod === "cash" || tx.accountId === "acc-cash") return false;
      } else if (["upi", "bank", "card", "cash"].includes(selectedAccount)) {
        if (tx.paymentMethod !== selectedAccount) return false;
      } else if (tx.accountId !== selectedAccount) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchNote = tx.note?.toLowerCase().includes(query);
      const matchPerson = tx.person?.toLowerCase().includes(query);
      const matchCat = tx.categoryName?.toLowerCase().includes(query);
      if (!matchNote && !matchPerson && !matchCat) return false;
    }
    return true;
  });

  const groupedByDate: Record<string, StoredTransaction[]> = {};
  for (const tx of filteredTransactions) {
    const d = new Date(tx.date);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    let dateLabel: string;
    if (d.toDateString() === today.toDateString()) {
      dateLabel = "Today";
    } else if (d.toDateString() === yesterday.toDateString()) {
      dateLabel = "Yesterday";
    } else {
      dateLabel = d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }

    if (!groupedByDate[dateLabel]) groupedByDate[dateLabel] = [];
    groupedByDate[dateLabel].push(tx);
  }

  return (
    <AppNav
      selectedMonth={selectedMonth}
      onMonthChange={setSelectedMonth}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onOpenQuickAdd={() => {
        setEditingTx(null);
        setDrawerOpen(true);
      }}
      onDataChanged={loadData}
    >
      <div className="container max-w-5xl py-7 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-muted-foreground">
              Passbook Archive
            </p>
            <h1 className="font-serif text-4xl text-foreground tracking-tight mt-1">
              Transactions
            </h1>
          </div>

          <Tabs
            value={
              selectedType === "expense_group" ||
              selectedType === "income_group" ||
              selectedType === "all"
                ? selectedType
                : "all"
            }
            onValueChange={setSelectedType}
          >
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="expense_group">Expenses</TabsTrigger>
              <TabsTrigger value="income_group">Income</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Granular Filters */}
        <div className="vellum-surface rounded-3xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">
              Exact Type
            </label>
            <Select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="h-10 text-xs"
            >
              <option value="all">All Types</option>
              <option value="expense_group">All Outflows</option>
              <option value="income_group">All Inflows</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="lent">Lent</option>
              <option value="borrowed">Borrowed</option>
              <option value="repayment_received">Repaid to Me</option>
              <option value="repayment_made">Repaid by Me</option>
            </Select>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">
              Category
            </label>
            <Select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-10 text-xs"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground block mb-1">
              Payment Mode
            </label>
            <Select
              value={selectedAccount}
              onChange={(e) => setSelectedAccount(e.target.value)}
              className="h-10 text-xs"
            >
              <option value="all">All Modes (Bank &amp; Cash)</option>
              <option value="digital">Bank · UPI · Card Only</option>
              <option value="upi">UPI Only</option>
              <option value="bank">Bank Transfer Only</option>
              <option value="card">Card Only</option>
              <option value="cash">Cash Wallet Only</option>
              {accounts
                .filter((a) => !["acc-bank", "acc-cash"].includes(a.id))
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </Select>
          </div>
        </div>

        {/* Grouped List */}
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : Object.keys(groupedByDate).length === 0 ? (
          <div className="vellum-surface rounded-3xl p-12 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl vellum-pill text-muted-foreground flex items-center justify-center mx-auto">
              <Calendar className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-2xl text-foreground">
              No transactions found
            </h2>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              No entries match your filters for{" "}
              <span className="tabular-mono">{selectedMonth}</span>.
            </p>
            <Button
              size="sm"
              onClick={() => {
                setEditingTx(null);
                setDrawerOpen(true);
              }}
            >
              Log Entry
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedByDate).map(([dateLabel, items]) => (
              <div key={dateLabel} className="space-y-2.5">
                <h2 className="text-[11px] font-semibold tracking-[0.12em] uppercase text-muted-foreground tabular-mono px-1">
                  {dateLabel}
                </h2>
                <div className="vellum-surface rounded-3xl divide-y divide-black/[0.05] dark:divide-white/[0.06] overflow-hidden">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {items.map((tx) => {
                      const isOutflow = [
                        "expense",
                        "lent",
                        "repayment_made",
                      ].includes(tx.type);
                      const isPeople = [
                        "lent",
                        "borrowed",
                        "repayment_received",
                        "repayment_made",
                      ].includes(tx.type);

                      return (
                        <motion.div
                          key={tx.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -16, height: 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="group p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-10 h-10 rounded-2xl vellum-pill flex items-center justify-center shrink-0">
                              {isPeople ? (
                                <HandCoins className="w-4 h-4 text-status-warning" />
                              ) : isOutflow ? (
                                <ArrowDownLeft className="w-4 h-4 text-status-overspend" />
                              ) : (
                                <ArrowUpRight className="w-4 h-4 text-status-safe" />
                              )}
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-sm truncate text-foreground">
                                  {tx.person
                                    ? `${tx.person} (${tx.type.replace("_", " ")})`
                                    : tx.categoryName || "General"}
                                </span>
                                <Badge variant="outline" className="text-[10px] py-0 px-2">
                                  {MODE_LABELS[tx.paymentMethod || "bank"]}
                                </Badge>
                              </div>
                              {tx.note && (
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {tx.note}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.94 }}
                                onClick={() => handleStartEdit(tx)}
                                title="Edit"
                                aria-label="Edit transaction"
                                className="p-1.5 rounded-xl vellum-pill text-muted-foreground hover:text-foreground"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </motion.button>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.94 }}
                                onClick={() => handleDeleteTx(tx)}
                                title="Delete"
                                aria-label="Delete transaction"
                                className="p-1.5 rounded-xl vellum-pill text-muted-foreground hover:text-status-overspend"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </motion.button>
                            </div>

                            <div className="text-right min-w-[92px]">
                              <p
                                className={cn(
                                  "text-sm sm:text-base font-semibold tabular-mono",
                                  isOutflow
                                    ? "text-foreground"
                                    : "text-status-safe"
                                )}
                              >
                                {isOutflow ? "-" : "+"}
                                {formatINR(tx.amount)}
                              </p>
                              <span className="text-[10px] text-muted-foreground uppercase tabular-mono">
                                {tx.source}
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
      </div>

      <QuickAddSheet
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open);
          if (!open) setEditingTx(null);
        }}
        editingTransaction={editingTx}
        accounts={accounts}
        categories={categories}
        onTransactionCreated={() => loadData()}
        onTransactionUpdated={() => loadData()}
      />

      <UndoToast
        visible={Boolean(deletedBackup)}
        message="Transaction deleted"
        onUndo={handleUndoDelete}
        onDismiss={() => setDeletedBackup(null)}
      />
    </AppNav>
  );
}
