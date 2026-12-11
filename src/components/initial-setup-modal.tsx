"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Landmark,
  Wallet,
  Check,
  X,
  Sparkles,
  FileSpreadsheet,
  FilePlus2,
  FolderOpen,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { localStore } from "@/lib/local-store";
import { cleanRupeeInput } from "@/lib/ledger-helpers";

interface InitialSetupModalProps {
  open: boolean;
  isEditing?: boolean;
  initialBankBalance?: string;
  initialCashBalance?: string;
  onClose: () => void;
  onSaved: () => void;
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
  const [linkedFileName, setLinkedFileName] = React.useState<string | null>(null);
  const [isBusy, setIsBusy] = React.useState(false);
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
      localStore.getLinkedExcelFileName().then(setLinkedFileName);
    }
  }, [open, initialBankBalance, initialCashBalance]);

  const persistEnteredBalances = () => {
    const bankVal = cleanRupeeInput(bankInput) || "0";
    const cashVal = cleanRupeeInput(cashInput) || "0";
    localStore.completeInitialSetup(bankVal, cashVal);
    return { bankVal, cashVal };
  };

  const handleSaveAndCreateExcel = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);
    try {
      setIsBusy(true);
      persistEnteredBalances();

      if (isEditing || linkedFileName) {
        onSaved();
        onClose();
        return;
      }

      const fileName = await localStore.linkLocalExcelFile();
      if (!fileName) {
        setErrorMsg(
          "Excel workbook is required. Please create a new .xlsx file or attach an existing one."
        );
        return;
      }
      setLinkedFileName(fileName);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to create Excel workbook.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleAttachExistingExcel = async () => {
    setErrorMsg(null);
    try {
      setIsBusy(true);
      const bankTyped = cleanRupeeInput(bankInput);
      const cashTyped = cleanRupeeInput(cashInput);
      const res = await localStore.attachLocalExcelFile();
      if (!res) {
        setErrorMsg(
          "Excel selection cancelled. Please attach an existing file or create a new workbook."
        );
        return;
      }

      if (bankTyped || cashTyped) {
        localStore.completeInitialSetup(bankTyped || "0", cashTyped || "0");
      } else {
        localStore.markSetupSkipped();
      }

      setLinkedFileName(res.fileName);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not attach Excel workbook.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleClose = () => {
    // Allow closing if editing or Excel is already linked; if initial setup without Excel,
    // keep SETUP_DONE false so QuickAdd still enforces Excel creation/attachment.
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
            onClick={() => {
              if (isEditing || linkedFileName) handleClose();
            }}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="relative z-10 w-full max-w-md vellum-surface rounded-3xl p-6 sm:p-7 space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] font-semibold text-status-safe mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isEditing ? "Opening Balances" : "Mandatory First Setup"}</span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl text-foreground tracking-tight">
                  {isEditing ? "Edit Starting Balances" : "Setup Balance & Excel"}
                </h2>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  UPI, Card, and Bank Transfer expenses deduct from your Bank
                  Balance. Cash stays separate. Attach or create an Excel workbook
                  before logging your first transaction.
                </p>
              </div>
              {(isEditing || linkedFileName) && (
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close"
                  className="p-2 rounded-xl vellum-pill text-muted-foreground hover:text-foreground shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <form onSubmit={handleSaveAndCreateExcel} className="space-y-4">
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
              </div>

              {/* Mandatory Excel Storage Block */}
              <div className="p-4 rounded-2xl vellum-inset-track space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <FileSpreadsheet className="w-4 h-4 text-status-safe" />
                    <span>Excel Workbook (.xlsx) *</span>
                  </span>
                  {linkedFileName ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-status-safe tabular-mono truncate max-w-[170px]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {linkedFileName}
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-status-warning">
                      Required
                    </span>
                  )}
                </div>
                {!linkedFileName ? (
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Attach an existing <span className="tabular-mono">.xlsx</span>{" "}
                    file or create a new{" "}
                    <span className="tabular-mono">Vellum_Ledger.xlsx</span> workbook
                    to store all transactions and balances.
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    All updates auto-sync to your attached workbook.
                  </p>
                )}

                {!linkedFileName && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={handleAttachExistingExcel}
                      className="h-9 text-xs"
                    >
                      <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
                      Attach Existing Excel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isBusy}
                      className="h-9 text-xs"
                    >
                      <FilePlus2 className="w-3.5 h-3.5 mr-1.5" />
                      {isBusy ? "Creating..." : "Create New Excel"}
                    </Button>
                  </div>
                )}
              </div>

              {(isEditing || linkedFileName) && (
                <div className="flex items-center justify-end gap-2 pt-3 border-t border-black/10 dark:border-white/10">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isBusy}
                    onClick={handleClose}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isBusy} className="min-w-36">
                    <Check className="w-4 h-4 mr-1.5" />
                    Save Balances
                  </Button>
                </div>
              )}
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
