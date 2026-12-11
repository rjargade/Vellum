"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Landmark, Wallet, Check, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { localStore } from "@/lib/local-store";

interface InitialSetupModalProps {
  open: boolean;
  isEditing?: boolean;
  initialBankBalance?: string;
  initialCashBalance?: string;
  onClose: () => void;
  onSaved: () => void;
}

function cleanRupeeInput(val: string): string {
  const cleaned = val.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join("").slice(0, 2)}`;
}

export function InitialSetupModal({
  open,
  isEditing = false,
  initialBankBalance = "",
  initialCashBalance = "",
  onClose,
  onSaved,
}: InitialSetupModalProps) {
  const [bankInput, setBankInput] = React.useState(initialBankBalance);
  const [cashInput, setCashInput] = React.useState(initialCashBalance);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setBankInput(
        initialBankBalance && parseFloat(initialBankBalance) > 0
          ? initialBankBalance
          : ""
      );
      setCashInput(
        initialCashBalance && parseFloat(initialCashBalance) > 0
          ? initialCashBalance
          : ""
      );
      setErrorMsg(null);
    }
  }, [open, initialBankBalance, initialCashBalance]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const bankVal = cleanRupeeInput(bankInput) || "0";
      const cashVal = cleanRupeeInput(cashInput) || "0";
      localStore.completeInitialSetup(bankVal, cashVal);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Please enter valid numeric amounts.");
    }
  };

  const handleSkipOrZero = () => {
    if (!isEditing) {
      localStore.markSetupSkipped();
      onSaved();
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          data-lenis-prevent
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 dark:bg-black/70 backdrop-blur-md"
            onClick={handleSkipOrZero}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="relative z-10 w-full max-w-md vellum-surface rounded-3xl p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] font-semibold text-status-safe mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isEditing ? "Opening Balances" : "First-Time Setup"}</span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl text-foreground tracking-tight">
                  {isEditing ? "Edit Starting Balances" : "Set Your Current Balance"}
                </h2>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  UPI, Card, and Bank Transfer expenses deduct from your Bank
                  Balance. Received payments top it back up. Cash expenses stay
                  in a separate Cash Wallet.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSkipOrZero}
                aria-label="Close"
                className="p-2 rounded-xl vellum-pill text-muted-foreground hover:text-foreground shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {errorMsg && (
                <div className="p-3 rounded-2xl bg-status-overspend/10 border border-status-overspend/25 text-status-overspend text-xs font-medium">
                  {errorMsg}
                </div>
              )}

              {/* Bank / UPI / Card Pool */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Landmark className="w-3.5 h-3.5 text-status-safe" />
                  <span>Bank &amp; Digital Balance (UPI · Card · Bank)</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 text-lg font-medium tabular-mono text-muted-foreground select-none">
                    ₹
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoFocus
                    placeholder="0.00"
                    value={bankInput}
                    onChange={(e) => setBankInput(cleanRupeeInput(e.target.value))}
                    className="flex h-13 py-3 w-full rounded-2xl pl-9 pr-4 text-xl font-semibold tabular-mono vellum-pill text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Starting amount currently in your bank account(s).
                </p>
              </div>

              {/* Separate Cash Wallet */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Wallet className="w-3.5 h-3.5 text-status-warning" />
                  <span>Cash in Hand (Separate Cash Wallet)</span>
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 text-lg font-medium tabular-mono text-muted-foreground select-none">
                    ₹
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={cashInput}
                    onChange={(e) => setCashInput(cleanRupeeInput(e.target.value))}
                    className="flex h-12 py-2.5 w-full rounded-2xl pl-9 pr-4 text-lg font-semibold tabular-mono vellum-pill text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Optional — tracked independently in the Cash Expenses section.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-black/10 dark:border-white/10">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSkipOrZero}
                >
                  {isEditing ? "Cancel" : "Start at ₹0.00"}
                </Button>
                <Button type="submit" className="min-w-36">
                  <Check className="w-4 h-4 mr-1.5" />
                  Save Balances
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
