"use client";

import * as React from "react";
import {
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  FolderSync,
  AlertCircle,
  X,
  Sparkles,
  Link2,
  Unlink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { localStore } from "@/lib/local-store";

interface ExcelHubModalProps {
  open: boolean;
  onClose: () => void;
  onDataChanged?: () => void;
}

export function ExcelHubModal({ open, onClose, onDataChanged }: ExcelHubModalProps) {
  const [linkedFileName, setLinkedFileName] = React.useState<string | null>(null);
  const [isLinking, setIsLinking] = React.useState(false);
  const [isImporting, setIsImporting] = React.useState(false);
  const [message, setMessage] = React.useState<{ text: string; type: "success" | "error" } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      localStore.getLinkedExcelFileName().then(setLinkedFileName);
      setMessage(null);
    }
  }, [open]);

  if (!open) return null;

  const handleLinkFile = async () => {
    try {
      setIsLinking(true);
      setMessage(null);
      const fileName = await localStore.linkLocalExcelFile();
      if (fileName) {
        setLinkedFileName(fileName);
        setMessage({
          type: "success",
          text: `Linked "${fileName}" successfully! Any transaction you log will now auto-append directly to this file.`,
        });
        onDataChanged?.();
      }
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.message || "Failed to link local Excel file",
      });
    } finally {
      setIsLinking(false);
    }
  };

  const handleUnlink = async () => {
    await localStore.unlinkLocalExcelFile();
    setLinkedFileName(null);
    setMessage({
      type: "success",
      text: "Local Excel file unlinked. You can still export or link another file anytime.",
    });
  };

  const handleExport = () => {
    localStore.exportToExcel();
    setMessage({
      type: "success",
      text: "Excel workbook downloaded with Summary, Transactions, People Ledger, and Accounts!",
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsImporting(true);
      setMessage(null);
      const buffer = await file.arrayBuffer();
      const res = await localStore.importFromExcel(buffer);
      setMessage({
        type: "success",
        text: `Successfully imported ${res.importedCount} transactions from ${file.name}!`,
      });
      onDataChanged?.();
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.message || "Could not read this Excel file. Ensure it contains a 'Transactions' sheet.",
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl bg-card border border-border/60 shadow-2xl p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-border/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Excel Integration Hub</h2>
              <p className="text-xs text-muted-foreground">
                Zero-server &bull; Your data stays in your personal Excel workbook
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message banner */}
        {message && (
          <div
            className={`p-3.5 rounded-2xl text-xs flex items-start gap-2.5 ${
              message.type === "success"
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                : "bg-destructive/10 text-destructive border border-destructive/20"
            }`}
          >
            {message.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <p className="font-medium leading-relaxed">{message.text}</p>
          </div>
        )}

        {/* Feature 1: Local File Auto-Sync */}
        <Card className="p-5 space-y-3.5 bg-background/50 border border-border/60">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FolderSync className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold">Direct Local File Auto-Append</h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Link an Excel (.xlsx) file on your computer. When linked, adding or editing expenses in the UI automatically appends rows to your file on disk!
              </p>
            </div>
          </div>

          {linkedFileName ? (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                    Active: {linkedFileName}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleUnlink}
                  className="h-7 text-[11px] px-2.5 rounded-xl text-destructive hover:bg-destructive/10 border-destructive/30"
                >
                  <Unlink className="w-3 h-3 mr-1" /> Unlink
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                All changes you make in SpendWise are synced live to this file.
              </p>
            </div>
          ) : (
            <Button
              onClick={handleLinkFile}
              disabled={isLinking}
              className="w-full rounded-2xl text-xs font-semibold h-10 shadow-sm"
            >
              <Link2 className="w-3.5 h-3.5 mr-1.5" />
              {isLinking ? "Selecting..." : "Link or Create Local Excel File"}
            </Button>
          )}
        </Card>

        {/* Feature 2: Download / Export */}
        <Card className="p-5 space-y-3 bg-background/50 border border-border/60">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-bold">Download Excel Workbook</h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Download a clean, multi-tab .xlsx file with live totals, categorized expenses, monthly summaries, and people debt ledgers.
              </p>
            </div>
          </div>
          <Button
            onClick={handleExport}
            variant="outline"
            className="w-full rounded-2xl text-xs font-semibold h-10 border-border/60 hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export .xlsx Now
          </Button>
        </Card>

        {/* Feature 3: Import from Excel */}
        <Card className="p-5 space-y-3 bg-background/50 border border-border/60">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold">Import from Excel</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Have an existing SpendWise Excel file? Upload it to restore or merge your transactions into the UI.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls"
            onChange={handleFileUpload}
            className="hidden"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            variant="outline"
            className="w-full rounded-2xl text-xs font-semibold h-10 border-border/60 hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Upload className="w-3.5 h-3.5 mr-1.5" />
            {isImporting ? "Importing..." : "Choose Excel File to Import"}
          </Button>
        </Card>

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <Button size="sm" onClick={onClose} className="rounded-xl px-5 text-xs">
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
