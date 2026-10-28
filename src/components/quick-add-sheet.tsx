"use client";

import * as React from "react";
import { Plus, Camera, ImageUp, Sparkles, Check, AlertCircle } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { TransactionType } from "@/lib/finance";
import { BillScannerModal } from "./bill-scanner-modal";

export interface PreFillData {
  amount?: string;
  type?: TransactionType;
  categoryId?: string;
  accountId?: string;
  date?: string;
  person?: string;
  note?: string;
  source?: "manual" | "scan" | "upi_screenshot";
}

interface QuickAddSheetProps {
  accounts: Array<{ id: string; name: string; type: string }>;
  categories: Array<{ id: string; name: string; icon: string; color: string }>;
  onTransactionCreated?: (transaction: any) => void;
  open?: boolean;
  initialOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  prefill?: PreFillData | null;
  onOpenScanner?: (type: "camera" | "upload") => void;
}

const TRANSACTION_TYPES: Array<{
  key: TransactionType;
  label: string;
  badgeClass: string;
}> = [
  { key: "expense", label: "Expense", badgeClass: "hover:border-semantic-expense" },
  { key: "income", label: "Income", badgeClass: "hover:border-semantic-income" },
  { key: "lent", label: "Lent", badgeClass: "hover:border-semantic-lent" },
  { key: "borrowed", label: "Borrowed", badgeClass: "hover:border-semantic-borrowed" },
  { key: "repayment_received", label: "Repaid to Me", badgeClass: "hover:border-semantic-income" },
  { key: "repayment_made", label: "Repaid by Me", badgeClass: "hover:border-semantic-expense" },
];

export function QuickAddSheet({
  accounts = [],
  categories = [],
  onTransactionCreated,
  open: controlledOpen,
  initialOpen = false,
  onOpenChange,
  prefill,
  onOpenScanner,
}: QuickAddSheetProps) {
  const [internalOpen, setInternalOpen] = React.useState(initialOpen);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = (val: boolean) => {
    setInternalOpen(val);
    onOpenChange?.(val);
  };

  const [type, setType] = React.useState<TransactionType>("expense");
  const [amount, setAmount] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [accountId, setAccountId] = React.useState("");
  const [date, setDate] = React.useState(
    new Date().toISOString().split("T")[0]
  );
  const [person, setPerson] = React.useState("");
  const [note, setNote] = React.useState("");
  const [source, setSource] = React.useState<"manual" | "scan" | "upi_screenshot">("manual");

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Scanner modal states
  const [scannerOpen, setScannerOpen] = React.useState(false);
  const [scannerMode, setScannerMode] = React.useState<"camera" | "upload">("camera");

  // Set default account and category when available
  React.useEffect(() => {
    if (accounts.length > 0 && !accountId) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  React.useEffect(() => {
    if (categories.length > 0 && !categoryId) {
      const foodCat = categories.find((c) => c.name.toLowerCase() === "food");
      setCategoryId(foodCat ? foodCat.id : categories[0].id);
    }
  }, [categories, categoryId]);

  // Apply prefill if supplied (e.g. from receipt scan)
  React.useEffect(() => {
    if (prefill) {
      if (prefill.amount) setAmount(prefill.amount);
      if (prefill.type) setType(prefill.type);
      if (prefill.categoryId) setCategoryId(prefill.categoryId);
      if (prefill.accountId) setAccountId(prefill.accountId);
      if (prefill.date) setDate(prefill.date);
      if (prefill.person) setPerson(prefill.person);
      if (prefill.note) setNote(prefill.note);
      if (prefill.source) setSource(prefill.source);
    }
  }, [prefill]);

  const isPeopleTx = [
    "lent",
    "borrowed",
    "repayment_received",
    "repayment_made",
  ].includes(type);

  const resetForm = () => {
    setAmount("");
    setNote("");
    setPerson("");
    setErrorMsg(null);
    setSource("manual");
    setDate(new Date().toISOString().split("T")[0]);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    const cleanAmount = amount.replace(/[^0.0-9]/g, "");
    if (!cleanAmount || parseFloat(cleanAmount) <= 0) {
      setErrorMsg("Please enter a valid amount greater than ₹0");
      return;
    }

    if (!accountId) {
      setErrorMsg("Please select an account");
      return;
    }

    if (isPeopleTx && !person.trim()) {
      setErrorMsg("Please specify the person name");
      return;
    }

    if (!isPeopleTx && !categoryId) {
      setErrorMsg("Please select a category");
      return;
    }

    const payload = {
      accountId,
      categoryId: isPeopleTx ? null : categoryId,
      date: new Date(date).toISOString(),
      type,
      amount: cleanAmount,
      person: isPeopleTx ? person.trim() : null,
      note: note.trim() || null,
      source,
    };

    try {
      setIsSubmitting(true);

      // Check if client is offline
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const { enqueueOfflineTransaction } = await import("@/lib/offline-queue");
        await enqueueOfflineTransaction(payload);
        setErrorMsg("You are offline. Transaction queued in IndexedDB and will sync once back online.");
        onTransactionCreated?.({
          ...payload,
          id: `offline-${Date.now()}`,
          createdAt: new Date().toISOString(),
          isOffline: true,
        });
        setTimeout(() => {
          resetForm();
          setOpen(false);
        }, 1200);
        return;
      }

      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save transaction");
      }

      onTransactionCreated?.(data.transaction);
      resetForm();
      setOpen(false);
    } catch (err: any) {
      if (err.name === "TypeError" || !navigator.onLine) {
        // Network failure: fallback to offline queue
        try {
          const { enqueueOfflineTransaction } = await import("@/lib/offline-queue");
          await enqueueOfflineTransaction(payload);
          setErrorMsg("Network offline. Saved to offline queue!");
          setTimeout(() => {
            resetForm();
            setOpen(false);
          }, 1200);
          return;
        } catch {}
      }
      setErrorMsg(err.message || "Something went wrong saving the transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Action Button (FAB) */}
      {!onOpenChange && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add transaction"
          className={cn(
            "fixed right-6 bottom-20 sm:bottom-8 z-40 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95",
            "bg-primary text-primary-foreground shadow-xl dark:shadow-clay-card hover:scale-105"
          )}
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      )}

      {/* Quick Add Sheet */}
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Log Transaction"
        description="Quickly record an expense, income, or money lent / borrowed."
      >
        {/* Quick action buttons: Scan receipt or upload screenshot */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <button
            type="button"
            onClick={() => {
              if (onOpenScanner) onOpenScanner("camera");
              else {
                setScannerMode("camera");
                setScannerOpen(true);
              }
            }}
            className="flex items-center justify-center gap-2 p-3 rounded-2xl border border-border/60 bg-white/40 dark:bg-card/50 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all"
          >
            <Camera className="w-4 h-4 text-primary" />
            <span>Scan Bill / Camera</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenScanner) onOpenScanner("upload");
              else {
                setScannerMode("upload");
                setScannerOpen(true);
              }
            }}
            className="flex items-center justify-center gap-2 p-3 rounded-2xl border border-border/60 bg-white/40 dark:bg-card/50 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all"
          >
            <ImageUp className="w-4 h-4 text-emerald-500" />
            <span>Upload UPI Screenshot</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-destructive/15 text-destructive text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Large Autofocused Amount Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              Amount (INR ₹)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 text-2xl font-bold text-muted-foreground select-none">
                ₹
              </span>
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={cn(
                  "flex h-16 w-full rounded-2xl pl-10 pr-4 text-3xl font-extrabold transition-all duration-150 focus-visible:outline-none",
                  "bg-white/70 border border-slate-200/80 shadow-[inset_1px_1px_3px_rgba(0,0,0,0.06)] focus-visible:ring-2 focus-visible:ring-primary text-slate-900",
                  "dark:bg-[#151722] dark:border-black/30 dark:shadow-clay-input dark:text-foreground dark:focus-visible:ring-primary/80"
                )}
              />
            </div>
          </div>

          {/* Type Segmented Control */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              Transaction Type
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 rounded-2xl bg-black/5 dark:bg-[#141620] border border-border/50">
              {TRANSACTION_TYPES.map((t) => {
                const isSelected = type === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setType(t.key)}
                    className={cn(
                      "py-2 px-1 text-center rounded-xl text-xs font-semibold transition-all duration-150",
                      isSelected
                        ? "bg-white text-slate-900 shadow-sm dark:bg-card dark:text-foreground dark:shadow-clay-btn scale-[1.02]"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Chips (Only for Expense & Income) */}
          {!isPeopleTx && categories.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Category
              </label>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-1">
                {categories.map((cat) => {
                  const isSelected = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 active:scale-95",
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-sm dark:shadow-clay-btn"
                          : "bg-white/60 dark:bg-card border border-border/50 text-foreground hover:bg-black/5 dark:hover:bg-white/5"
                      )}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.name}</span>
                      {isSelected && <Check className="w-3 h-3 ml-0.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Person Input (Only for Lent, Borrowed, Repayments) */}
          {isPeopleTx && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Person Name *
              </label>
              <Input
                placeholder="e.g. Rahul, Priya, Landlord"
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                required
              />
            </div>
          )}

          {/* Account and Date Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Account
              </label>
              <Select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.type.toUpperCase()})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-muted-foreground">
                Date
              </label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Note Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase text-muted-foreground">
              Note (Optional)
            </label>
            <Input
              placeholder="e.g. Team lunch, Grocery at Blinkit"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm();
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="min-w-28 shadow-lg"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
              ) : (
                <Check className="w-4 h-4 mr-1.5" />
              )}
              <span>Save</span>
            </Button>
          </div>
        </form>
      </Sheet>

      <BillScannerModal
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        mode={scannerMode}
        categories={categories}
        onScanComplete={(prefillData, warnings) => {
          if (prefillData.amount) setAmount(prefillData.amount);
          if (prefillData.type) setType(prefillData.type);
          if (prefillData.categoryId) setCategoryId(prefillData.categoryId);
          if (prefillData.date) setDate(prefillData.date);
          if (prefillData.note) setNote(prefillData.note);
          if (prefillData.source) setSource(prefillData.source);
          if (warnings && warnings.length > 0) {
            setErrorMsg(`Note: ${warnings.join(". ")}`);
          }
        }}
      />
    </>
  );
}
