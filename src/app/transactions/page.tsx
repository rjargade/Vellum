"use client";

import * as React from "react";
import {
  formatINR,
  type TransactionType,
} from "@/lib/finance";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { AppNav } from "@/components/app-nav";
import { QuickAddSheet } from "@/components/quick-add-sheet";
import {
  ArrowDownLeft,
  ArrowUpRight,
  HandCoins,
  Receipt,
  Search,
  Filter,
  Trash2,
  Edit2,
  Calendar,
  AlertCircle,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TransactionItem {
  id: string;
  accountId: string;
  categoryId?: string | null;
  date: string;
  type: TransactionType;
  amount: string;
  person?: string | null;
  note?: string | null;
  source: string;
  categoryName?: string | null;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  accountName?: string | null;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = React.useState<TransactionItem[]>([]);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Filters
  const [selectedMonth, setSelectedMonth] = React.useState(
    new Date().toISOString().slice(0, 7) // YYYY-MM
  );
  const [selectedType, setSelectedType] = React.useState<string>("all");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [selectedAccount, setSelectedAccount] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  // Edit Sheet State
  const [editingTx, setEditingTx] = React.useState<TransactionItem | null>(null);
  const [editAmount, setEditAmount] = React.useState("");
  const [editDate, setEditDate] = React.useState("");
  const [editType, setEditType] = React.useState<TransactionType>("expense");
  const [editAccountId, setEditAccountId] = React.useState("");
  const [editCategoryId, setEditCategoryId] = React.useState("");
  const [editPerson, setEditPerson] = React.useState("");
  const [editNote, setEditNote] = React.useState("");
  const [isUpdating, setIsUpdating] = React.useState(false);

  // Quick Add Sheet
  const [quickAddOpen, setQuickAddOpen] = React.useState(false);

  // Fetch initial data
  const loadData = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const [txRes, accRes, catRes] = await Promise.all([
        fetch(`/api/transactions?month=${selectedMonth}`),
        fetch("/api/accounts"),
        fetch("/api/categories"),
      ]);

      if (txRes.ok) {
        const txData = await txRes.json();
        setTransactions(txData.transactions || []);
      }
      if (accRes.ok) {
        const accData = await accRes.json();
        setAccounts(accData.accounts || []);
      }
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData.categories || []);
      }
    } catch (err) {
      console.error("Error loading transactions:", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Edit Click
  const handleStartEdit = (tx: TransactionItem) => {
    setEditingTx(tx);
    setEditAmount(tx.amount);
    setEditDate(new Date(tx.date).toISOString().split("T")[0]);
    setEditType(tx.type);
    setEditAccountId(tx.accountId);
    setEditCategoryId(tx.categoryId || "");
    setEditPerson(tx.person || "");
    setEditNote(tx.note || "");
  };

  // Submit Edit
  const handleSaveEdit = async () => {
    if (!editingTx) return;
    try {
      setIsUpdating(true);
      const payload: Record<string, any> = {
        amount: editAmount,
        date: new Date(editDate).toISOString(),
        type: editType,
        accountId: editAccountId,
        categoryId: ["expense", "income"].includes(editType) ? editCategoryId : null,
        person: ["expense", "income"].includes(editType) ? null : editPerson,
        note: editNote,
      };

      const res = await fetch(`/api/transactions/${editingTx.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update transaction");
      }

      const updated = await res.json();
      setTransactions((prev) =>
        prev.map((t) => (t.id === editingTx.id ? { ...t, ...updated.transaction } : t))
      );
      setEditingTx(null);
    } catch (err: any) {
      alert(err.message || "Update failed");
    } finally {
      setIsUpdating(false);
    }
  };

  // Delete Transaction with Optimistic rollback
  const handleDeleteTx = async (id: string) => {
    if (!confirm("Are you sure you want to delete this transaction?")) return;
    const backup = [...transactions];
    setTransactions((prev) => prev.filter((t) => t.id !== id));

    try {
      const res = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!res.ok) {
        throw new Error("Failed to delete transaction");
      }
    } catch (err) {
      console.error("Delete error:", err);
      setTransactions(backup);
      alert("Failed to delete transaction. Rolled back.");
    }
  };

  // Filtered transactions
  const filteredTransactions = transactions.filter((tx) => {
    if (selectedType !== "all" && tx.type !== selectedType) return false;
    if (selectedCategory !== "all" && tx.categoryId !== selectedCategory) return false;
    if (selectedAccount !== "all" && tx.accountId !== selectedAccount) return false;
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchNote = tx.note?.toLowerCase().includes(query);
      const matchPerson = tx.person?.toLowerCase().includes(query);
      const matchCat = tx.categoryName?.toLowerCase().includes(query);
      if (!matchNote && !matchPerson && !matchCat) return false;
    }
    return true;
  });

  // Group by date
  const groupedByDate: Record<string, TransactionItem[]> = {};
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

    if (!groupedByDate[dateLabel]) {
      groupedByDate[dateLabel] = [];
    }
    groupedByDate[dateLabel].push(tx);
  }

  const getTypeIcon = (type: TransactionType) => {
    switch (type) {
      case "income":
      case "repayment_received":
        return <ArrowUpRight className="w-4 h-4 text-semantic-income" />;
      case "expense":
      case "repayment_made":
        return <ArrowDownLeft className="w-4 h-4 text-semantic-expense" />;
      case "lent":
        return <HandCoins className="w-4 h-4 text-semantic-lent" />;
      case "borrowed":
        return <Receipt className="w-4 h-4 text-semantic-borrowed" />;
    }
  };

  const getTypeAmountColor = (type: TransactionType) => {
    switch (type) {
      case "income":
      case "repayment_received":
        return "text-semantic-income";
      case "expense":
      case "repayment_made":
        return "text-semantic-expense";
      case "lent":
        return "text-semantic-lent";
      case "borrowed":
        return "text-semantic-borrowed";
    }
  };

  return (
    <AppNav onOpenQuickAdd={() => setQuickAddOpen(true)}>
      <div className="container max-w-4xl py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Passbook &amp; Transactions
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Review and manage your complete transaction history.
            </p>
          </div>
          <Button
            onClick={() => setQuickAddOpen(true)}
            size="sm"
            className="rounded-2xl"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add Entry
          </Button>
        </div>

        {/* Filter Bar */}
        <Card className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {/* Month Picker */}
            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                Month
              </label>
              <Input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="h-10 text-xs"
              />
            </div>

            {/* Type Filter */}
            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                Type
              </label>
              <Select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="h-10 text-xs"
              >
                <option value="all">All Types</option>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
                <option value="lent">Lent</option>
                <option value="borrowed">Borrowed</option>
                <option value="repayment_received">Repaid to Me</option>
                <option value="repayment_made">Repaid by Me</option>
              </Select>
            </div>

            {/* Category Filter */}
            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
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

            {/* Account Filter */}
            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                Account
              </label>
              <Select
                value={selectedAccount}
                onChange={(e) => setSelectedAccount(e.target.value)}
                className="h-10 text-xs"
              >
                <option value="all">All Accounts</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative pt-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by note, person, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 pl-9 text-xs"
            />
          </div>
        </Card>

        {/* Transaction Grouped List */}
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : Object.keys(groupedByDate).length === 0 ? (
          <Card className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-muted/40 text-muted-foreground flex items-center justify-center mx-auto">
              <Calendar className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold">No transactions found</h2>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              No transactions match your current filters for {selectedMonth}. Log a
              new transaction or change the filter settings.
            </p>
            <Button
              onClick={() => setQuickAddOpen(true)}
              size="sm"
              variant="outline"
              className="mt-2"
            >
              Log an Expense Now
            </Button>
          </Card>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedByDate).map(([dateLabel, items]) => (
              <div key={dateLabel} className="space-y-2.5">
                <h2 className="text-xs font-bold tracking-wider uppercase text-muted-foreground px-1">
                  {dateLabel}
                </h2>
                <div className="space-y-2">
                  {items.map((tx) => (
                    <Card
                      key={tx.id}
                      className="p-4 flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-black/5 dark:bg-[#151722] border border-border/50 flex items-center justify-center shrink-0">
                          {getTypeIcon(tx.type)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm truncate text-foreground">
                              {tx.person
                                ? `${tx.person} (${tx.type.replace("_", " ")})`
                                : tx.categoryName || "General"}
                            </span>
                            <Badge variant="outline" className="text-[10px] py-0 px-2">
                              {tx.accountName || "Account"}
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
                        <div className="text-right">
                          <p
                            className={cn(
                              "text-sm sm:text-base font-extrabold",
                              getTypeAmountColor(tx.type)
                            )}
                          >
                            {["expense", "lent", "repayment_made"].includes(tx.type)
                              ? "-"
                              : "+"}
                            {formatINR(tx.amount)}
                          </p>
                          <span className="text-[10px] text-muted-foreground uppercase font-medium">
                            {tx.source}
                          </span>
                        </div>

                        {/* Edit and Delete Actions */}
                        <div className="flex items-center gap-1 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(tx)}
                            title="Edit"
                            aria-label="Edit transaction"
                            className="p-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-muted-foreground hover:text-foreground"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTx(tx.id)}
                            title="Delete"
                            aria-label="Delete transaction"
                            className="p-1.5 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Add Sheet */}
      <QuickAddSheet
        open={quickAddOpen}
        onOpenChange={setQuickAddOpen}
        accounts={accounts}
        categories={categories}
        onTransactionCreated={(newTx) => {
          setTransactions((prev) => [newTx, ...prev]);
          loadData();
        }}
      />

      {/* Edit Transaction Modal / Sheet */}
      <Sheet
        open={!!editingTx}
        onOpenChange={(open) => !open && setEditingTx(null)}
        title="Edit Transaction"
        description="Update amount, account, or notes."
      >
        {editingTx && (
          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Amount (₹)
              </label>
              <Input
                type="text"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Date
              </label>
              <Input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
              />
            </div>

            {["lent", "borrowed", "repayment_received", "repayment_made"].includes(
              editType
            ) ? (
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Person
                </label>
                <Input
                  value={editPerson}
                  onChange={(e) => setEditPerson(e.target.value)}
                />
              </div>
            ) : (
              <div>
                <label className="text-xs font-semibold uppercase text-muted-foreground">
                  Category
                </label>
                <Select
                  value={editCategoryId}
                  onChange={(e) => setEditCategoryId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Account
              </label>
              <Select
                value={editAccountId}
                onChange={(e) => setEditAccountId(e.target.value)}
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Note
              </label>
              <Input
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <Button
                variant="outline"
                onClick={() => setEditingTx(null)}
                disabled={isUpdating}
              >
                Cancel
              </Button>
              <Button onClick={handleSaveEdit} disabled={isUpdating}>
                {isUpdating ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </AppNav>
  );
}
