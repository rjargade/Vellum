"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Plus, Camera, ImageUp, Check, AlertCircle } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { TransactionType } from "@/lib/finance";
import type { PaymentMethod } from "@/lib/local-store";
import { cleanRupeeInput, isPeopleType } from "@/lib/ledger-helpers";
import {
  Smartphone,
  Landmark,
  CreditCard,
  Banknote,
  FileSpreadsheet,
  FolderOpen,
  FilePlus2,
} from "lucide-react";

const BillScannerModal = dynamic(
  () => import("./bill-scanner-modal").then((m) => m.BillScannerModal),
  { ssr: false }
);

export interface PreFillData {
  amount?: string;
  type?: TransactionType;
  paymentMethod?: PaymentMethod;
  categoryId?: string;
  accountId?: string;
  date?: string;
  person?: string;
  note?: string;
  source?: "manual" | "scan" | "upi_screenshot";
}

export interface EditableTransaction {
  id: string;
  accountId: string;
  paymentMethod?: PaymentMethod;
  categoryId?: string | null;
  date: string;
  type: TransactionType;
  amount: string;
  person?: string | null;
  note?: string | null;
  source?: string;
}

interface QuickAddSheetProps {
  accounts: Array<{ id: string; name: string; type: string }>;
  categories: Array<{ id: string; name: string; icon: string; color: string }>;
  onTransactionCreated?: (transaction: any) => void;
  onTransactionUpdated?: (transaction: any) => void;
  editingTransaction?: EditableTransaction | null;
  open?: boolean;
  initialOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  prefill?: PreFillData | null;
  onOpenScanner?: (type: "camera" | "upload") => void;
}

const TRANSACTION_TYPES: Array<{
  key: TransactionType;
  label: string;
}> = [
  { key: "expense", label: "Expense" },
  { key: "income", label: "Received" },
  { key: "lent", label: "Lent" },
  { key: "borrowed", label: "Borrowed" },
  { key: "repayment_received", label: "Repaid In" },
  { key: "repayment_made", label: "Repaid Out" },
];

const PAYMENT_MODES: Array<{
  key: PaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "upi", label: "UPI", icon: Smartphone },
  { key: "bank", label: "Bank Transfer", icon: Landmark },
  { key: "card", label: "Card", icon: CreditCard },
  { key: "cash", label: "Cash", icon: Banknote },
];

export function QuickAddSheet({
  accounts = [],
  categories = [],
  onTransactionCreated,
  onTransactionUpdated,
  editingTransaction = null,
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
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("upi");
  const [amount, setAmount] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("");
  const [accountId, setAccountId] = React.useState("");
  const [date, setDate] = React.useState(
    new Date().toISOString().split("T")[0]
  );
  const [person, setPerson] = React.useState("");
  const [note, setNote] = React.useState("");
  const [source, setSource] = React.useState<
    "manual" | "scan" | "upi_screenshot"
  >("manual");

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [linkedExcelName, setLinkedExcelName] = React.useState<string | null>(null);
  const [checkingExcel, setCheckingExcel] = React.useState(true);
  const [excelActionBusy, setExcelActionBusy] = React.useState(false);
  const [excelGateError, setExcelGateError] = React.useState<string | null>(null);

  const [scannerOpen, setScannerOpen] = React.useState(false);
  const [scannerMode, setScannerMode] = React.useState<"camera" | "upload">(
    "camera"
  );

  // Verify linked Excel workbook before allowing new transaction entries
  React.useEffect(() => {
    if (!open) return;
    let active = true;
    const verifyExcel = async () => {
      setCheckingExcel(true);
      setExcelGateError(null);
      try {
        const { localStore } = await import("@/lib/local-store");
        const name = await localStore.getLinkedExcelFileName();
        if (active) setLinkedExcelName(name);
      } finally {
        if (active) setCheckingExcel(false);
      }
    };
    verifyExcel();
    window.addEventListener("vellum-excel-linked", verifyExcel);
    return () => {
      active = false;
      window.removeEventListener("vellum-excel-linked", verifyExcel);
    };
  }, [open]);

  const handleGateAttachExcel = async () => {
    setExcelGateError(null);
    try {
      setExcelActionBusy(true);
      const { localStore } = await import("@/lib/local-store");
      const res = await localStore.attachLocalExcelFile();
      if (res) {
        localStore.markSetupSkipped();
        setLinkedExcelName(res.fileName);
        onTransactionUpdated?.(null);
      }
    } catch (err: any) {
      setExcelGateError(err?.message || "Failed to attach existing Excel file.");
    } finally {
      setExcelActionBusy(false);
    }
  };

  const handleGateCreateExcel = async () => {
    setExcelGateError(null);
    try {
      setExcelActionBusy(true);
      const { localStore } = await import("@/lib/local-store");
      const name = await localStore.linkLocalExcelFile();
      if (name) {
        localStore.markSetupSkipped();
        setLinkedExcelName(name);
        onTransactionUpdated?.(null);
      }
    } catch (err: any) {
      setExcelGateError(err?.message || "Failed to create Excel workbook.");
    } finally {
      setExcelActionBusy(false);
    }
  };

  const resolveAccountForMode = React.useCallback(
    (mode: PaymentMethod) => {
      if (mode === "cash") {
        const cashAcc = accounts.find(
          (a) => a.id === "acc-cash" || a.type === "cash"
        );
        return cashAcc?.id || "acc-cash";
      }
      const bankAcc = accounts.find(
        (a) => a.id === "acc-bank" || (a.type !== "cash" && a.id !== "acc-cash")
      );
      return bankAcc?.id || "acc-bank";
    },
    [accounts]
  );

  const handleSelectPaymentMethod = (mode: PaymentMethod) => {
    setPaymentMethod(mode);
    setAccountId(resolveAccountForMode(mode));
  };

  // Set default account and category when available
  React.useEffect(() => {
    if (accounts.length > 0 && !accountId) {
      setAccountId(resolveAccountForMode(paymentMethod));
    }
  }, [accounts, accountId, paymentMethod, resolveAccountForMode]);

  React.useEffect(() => {
    if (categories.length > 0 && !categoryId) {
      const foodCat = categories.find((c) =>
        c.name.toLowerCase().includes("food")
      );
      setCategoryId(foodCat ? foodCat.id : categories[0].id);
    }
  }, [categories, categoryId]);

  // Populate fields when editing an existing transaction
  React.useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      const inferredMode: PaymentMethod =
        editingTransaction.paymentMethod ||
        (editingTransaction.accountId === "acc-cash" ? "cash" : "upi");
      setPaymentMethod(inferredMode);
      setAmount(editingTransaction.amount);
      setAccountId(editingTransaction.accountId);
      setCategoryId(editingTransaction.categoryId || "");
      setDate(new Date(editingTransaction.date).toISOString().split("T")[0]);
      setPerson(editingTransaction.person || "");
      setNote(editingTransaction.note || "");
      setSource((editingTransaction.source as any) || "manual");
      setErrorMsg(null);
    }
  }, [editingTransaction]);

  // Apply prefill if supplied
  React.useEffect(() => {
    if (prefill && !editingTransaction) {
      if (prefill.amount) setAmount(prefill.amount);
      if (prefill.type) setType(prefill.type);
      if (prefill.paymentMethod) {
        setPaymentMethod(prefill.paymentMethod);
        setAccountId(resolveAccountForMode(prefill.paymentMethod));
      }
      if (prefill.categoryId) setCategoryId(prefill.categoryId);
      if (prefill.accountId) setAccountId(prefill.accountId);
      if (prefill.date) setDate(prefill.date);
      if (prefill.person) setPerson(prefill.person);
      if (prefill.note) setNote(prefill.note);
      if (prefill.source) setSource(prefill.source);
    }
  }, [prefill, editingTransaction, resolveAccountForMode]);

  const isPeopleTx = isPeopleType(type);

  const resetForm = () => {
    setAmount("");
    setNote("");
    setPerson("");
    setErrorMsg(null);
    setSource("manual");
    setType("expense");
    setPaymentMethod("upi");
    setAccountId(resolveAccountForMode("upi"));
    setDate(new Date().toISOString().split("T")[0]);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    const cleanAmount = cleanRupeeInput(amount);
    if (!cleanAmount || parseFloat(cleanAmount) <= 0) {
      setErrorMsg("Please enter a valid amount greater than ₹0");
      return;
    }

    const finalAccountId = accountId || resolveAccountForMode(paymentMethod);
    if (!finalAccountId) {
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
      accountId: finalAccountId,
      paymentMethod,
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
      const { localStore } = await import("@/lib/local-store");

      if (!editingTransaction) {
        const activeExcel = await localStore.getLinkedExcelFileName();
        if (!activeExcel) {
          setLinkedExcelName(null);
          setErrorMsg(
            "Please attach or create an Excel (.xlsx) workbook before adding any transaction."
          );
          return;
        }
      }

      if (editingTransaction) {
        const updated = localStore.updateTransaction(
          editingTransaction.id,
          payload
        );
        if (updated) {
          onTransactionUpdated?.(updated);
        }
      } else {
        const createdTx = localStore.addTransaction(payload);
        onTransactionCreated?.(createdTx);
      }

      resetForm();
      setOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save entry");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEditing = Boolean(editingTransaction);

  return (
    <>
      {!onOpenChange && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => setOpen(true)}
          aria-label="Log entry"
          className="fixed right-6 bottom-20 sm:bottom-8 z-40 w-14 h-14 rounded-full vellum-cta flex items-center justify-center shadow-xl"
        >
          <Plus className="w-6 h-6 stroke-[2.25]" />
        </motion.button>
      )}

      <Sheet
        open={open}
        onOpenChange={setOpen}
        position="right"
        title={isEditing ? "Edit Ledger Entry" : "Log Ledger Entry"}
        description={
          isEditing
            ? "Update amount, category, account, or notes."
            : !checkingExcel && !linkedExcelName
            ? "Attach or create your Excel workbook before logging entries."
            : "Record an expense, income, or personal split."
        }
      >
        {!isEditing && checkingExcel ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-xs text-muted-foreground">
            <div className="w-6 h-6 border-2 border-foreground/20 border-t-foreground dark:border-primary/30 dark:border-t-primary rounded-full animate-spin" />
            <span>Checking Excel workbook connection...</span>
          </div>
        ) : !isEditing && !linkedExcelName ? (
          <div className="py-4 space-y-5">
            <div className="vellum-inset-track rounded-3xl p-5 space-y-3 text-center">
              <div className="w-12 h-12 rounded-2xl vellum-pill text-status-safe flex items-center justify-center mx-auto">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl text-foreground">
                Connect Excel First
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Before logging your first transaction, attach an existing{" "}
                <span className="tabular-mono">.xlsx</span> workbook or create a
                new <span className="tabular-mono">Vellum_Ledger.xlsx</span>{" "}
                file so every entry is saved directly to disk.
              </p>
            </div>

            {excelGateError && (
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-status-overspend/10 border border-status-overspend/25 text-status-overspend text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{excelGateError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={excelActionBusy}
                onClick={handleGateAttachExcel}
                className="h-11 text-xs"
              >
                <FolderOpen className="w-4 h-4 mr-1.5" />
                {excelActionBusy ? "Working..." : "Attach Existing Excel"}
              </Button>
              <Button
                type="button"
                disabled={excelActionBusy}
                onClick={handleGateCreateExcel}
                className="h-11 text-xs"
              >
                <FilePlus2 className="w-4 h-4 mr-1.5" />
                {excelActionBusy ? "Creating..." : "Create New Excel"}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {!isEditing && (
              <div className="grid grid-cols-2 gap-2.5 mb-5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.975 }}
                  onClick={() => {
                    if (onOpenScanner) onOpenScanner("camera");
                    else {
                      setScannerMode("camera");
                      setScannerOpen(true);
                    }
                  }}
                  className="flex items-center justify-center gap-2 p-2.5 rounded-2xl vellum-pill text-xs font-medium text-foreground"
                >
                  <Camera className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Scan Receipt</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.975 }}
                  onClick={() => {
                    if (onOpenScanner) onOpenScanner("upload");
                    else {
                      setScannerMode("upload");
                      setScannerOpen(true);
                    }
                  }}
                  className="flex items-center justify-center gap-2 p-2.5 rounded-2xl vellum-pill text-xs font-medium text-foreground"
                >
                  <ImageUp className="w-3.5 h-3.5 text-status-safe" />
                  <span>UPI Screenshot</span>
                </motion.button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-status-overspend/10 border border-status-overspend/25 text-status-overspend text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Amount Input */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Amount (INR ₹)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 text-xl font-medium tabular-mono text-muted-foreground select-none">
                ₹
              </span>
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex h-14 w-full rounded-2xl pl-9 pr-4 text-2xl font-semibold tabular-mono vellum-pill text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          {/* Type Segmented Control with Framer Motion layoutId */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Entry Type
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl vellum-inset-track">
              {TRANSACTION_TYPES.map((t) => {
                const isSelected = type === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setType(t.key)}
                    className={cn(
                      "relative py-2 px-1 text-center rounded-xl text-[11px] font-medium transition-colors",
                      isSelected
                        ? "text-primary-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="vellum-drawer-type-pill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-xl vellum-cta"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Chips */}
          {!isPeopleTx && categories.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Category
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-0.5">
                {categories.map((cat) => {
                  const isSelected = categoryId === cat.id;
                  return (
                    <motion.button
                      key={cat.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setCategoryId(cat.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                        isSelected
                          ? "vellum-cta"
                          : "vellum-pill text-foreground hover:opacity-90"
                      )}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.name}</span>
                      {isSelected && <Check className="w-3 h-3 ml-0.5" />}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Person Input */}
          {isPeopleTx && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Person *
              </label>
              <Input
                placeholder="e.g. Rahul, Priya, Landlord"
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                required
              />
            </div>
          )}

          {/* Payment Mode Selector (UPI / Bank / Card -> Bank Balance; Cash -> Cash Wallet) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Payment Mode
              </label>
              <span className="text-[10px] text-muted-foreground">
                {paymentMethod === "cash"
                  ? "Separate Cash Wallet"
                  : type === "income" || type === "borrowed" || type === "repayment_received"
                  ? "Adds to Bank Balance"
                  : "Deducts from Bank Balance"}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {PAYMENT_MODES.map((m) => {
                const Icon = m.icon;
                const isSelected = paymentMethod === m.key;
                return (
                  <motion.button
                    key={m.key}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleSelectPaymentMethod(m.key)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-medium transition-colors",
                      isSelected
                        ? "vellum-cta font-semibold"
                        : "vellum-pill text-foreground hover:opacity-90"
                    )}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{m.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Account (only if user added extra custom accounts) & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {accounts.length > 2 && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Account Pool
                </label>
                <Select
                  value={accountId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAccountId(val);
                    const acc = accounts.find((a) => a.id === val);
                    if (acc?.type === "cash") setPaymentMethod("cash");
                    else if (paymentMethod === "cash") setPaymentMethod("bank");
                  }}
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div className={cn("space-y-1.5", accounts.length <= 2 && "sm:col-span-2")}>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Date
              </label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tabular-mono"
                required
              />
            </div>
          </div>

          {/* Note Input */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Note
            </label>
            <Input
              placeholder="e.g. Coffee, Grocery, Rent"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-black/10 dark:border-white/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!isEditing) resetForm();
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="min-w-28">
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin mr-2" />
              ) : (
                <Check className="w-4 h-4 mr-1.5" />
              )}
              <span>{isEditing ? "Update Entry" : "Save Entry"}</span>
            </Button>
          </div>
            </form>
          </>
        )}
      </Sheet>

      {scannerOpen && (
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
            if (prefillData.source === "upi_screenshot") {
              setPaymentMethod("upi");
              setAccountId(resolveAccountForMode("upi"));
            }
            if (warnings && warnings.length > 0) {
              setErrorMsg(`Note: ${warnings.join(". ")}`);
            }
          }}
        />
      )}
    </>
  );
}
