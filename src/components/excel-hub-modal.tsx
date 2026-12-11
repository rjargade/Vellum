"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  FolderSync,
  AlertCircle,
  X,
  FilePlus2,
  FolderOpen,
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

export function ExcelHubModal({
  open,
  onClose,
  onDataChanged,
}: ExcelHubModalProps) {
  const [linkedFileName, setLinkedFileName] = React.useState<string | null>(
    null
  );
  const [isLinking, setIsLinking] = React.useState(false);
  const [isAttaching, setIsAttaching] = React.useState(false);
  const [isImporting, setIsImporting] = React.useState(false);
  const [message, setMessage] = React.useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (open) {
      localStore.getLinkedExcelFileName().then(setLinkedFileName);
      setMessage(null);
    }
  }, [open]);

  if (!open) return null;

  const handleCreateNewFile = async () => {
    try {
      setIsLinking(true);
      setMessage(null);
      const fileName = await localStore.linkLocalExcelFile();
      if (fileName) {
        setLinkedFileName(fileName);
        setMessage({
          type: "success",
          text: `Created "${fileName}". Every entry, edit, and balance now saves directly to this Excel file.`,
        });
        onDataChanged?.();
      }
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.message || "Failed to create local Excel file",
      });
    } finally {
      setIsLinking(false);
    }
  };

  const handleAttachExistingFile = async () => {
    try {
      setIsAttaching(true);
      setMessage(null);
      const res = await localStore.attachLocalExcelFile();
      if (res) {
        setLinkedFileName(res.fileName);
        setMessage({
          type: "success",
          text:
            res.importedCount > 0
              ? `Attached "${res.fileName}" and loaded ${res.importedCount} entries. All future changes will sync to it.`
              : `Attached "${res.fileName}". All transactions and accounts will be stored in this file.`,
        });
        onDataChanged?.();
      }
    } catch (err: any) {
      setMessage({
        type: "error",
        text: err.message || "Failed to attach existing Excel file",
      });
    } finally {
      setIsAttaching(false);
    }
  };

  const handleUnlink = async () => {
    await localStore.unlinkLocalExcelFile();
    setLinkedFileName(null);
    setMessage({
      type: "success",
      text: "Local Excel file unlinked. You can attach or create another workbook anytime.",
    });
  };

  const handleExport = () => {
    localStore.exportToExcel();
    setMessage({
      type: "success",
      text: "Excel workbook downloaded with Summary, Transactions, People Ledger, and Accounts.",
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
        text: `Imported ${res.importedCount} transactions from ${file.name}.`,
      });
      onDataChanged?.();
    } catch (err: any) {
      setMessage({
        type: "error",
        text:
          err.message ||
          "Could not read this Excel file. Ensure it contains a 'Transactions' sheet.",
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
    >
      <motion.div
        data-lenis-prevent
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        className="relative w-full max-w-lg rounded-3xl vellum-surface p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl vellum-pill text-status-safe flex items-center justify-center">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-foreground">
                Excel Storage Hub
              </h2>
              <p className="text-xs text-muted-foreground">
                Attach an existing .xlsx or create a new workbook
              </p>
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onClose}
            aria-label="Close Excel hub"
            className="p-2 rounded-xl vellum-pill text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        {/* Message banner */}
        {message && (
          <div
            className={`p-3.5 rounded-2xl text-xs flex items-start gap-2.5 ${
              message.type === "success"
                ? "bg-status-safe/10 text-status-safe border border-status-safe/25"
                : "bg-status-overspend/10 text-status-overspend border border-status-overspend/25"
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

        {/* Feature 1: Attach or Create Local Excel File */}
        <Card className="p-5 space-y-3.5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FolderSync className="w-4 h-4 text-foreground dark:text-primary" />
              <h3 className="text-sm font-semibold text-foreground">
                Live Excel Workbook (.xlsx)
              </h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Attach an existing Excel file from your computer or create a new
              one. All transactions, accounts, and totals are automatically
              stored in that file.
            </p>
          </div>

          {linkedFileName ? (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-status-safe/10 border border-status-safe/25">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-2 h-2 rounded-full bg-status-safe" />
                  <span className="text-xs font-medium text-status-safe truncate tabular-mono">
                    {linkedFileName}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleUnlink}
                  className="h-7 text-[11px] px-2.5 rounded-xl text-status-overspend"
                >
                  <Unlink className="w-3 h-3 mr-1" /> Unlink
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                onClick={handleAttachExistingFile}
                disabled={isAttaching || isLinking}
                variant="outline"
                className="w-full text-xs h-10"
              >
                <FolderOpen className="w-3.5 h-3.5 mr-1.5" />
                {isAttaching ? "Attaching..." : "Attach Existing Excel"}
              </Button>
              <Button
                onClick={handleCreateNewFile}
                disabled={isLinking || isAttaching}
                className="w-full text-xs h-10"
              >
                <FilePlus2 className="w-3.5 h-3.5 mr-1.5" />
                {isLinking ? "Creating..." : "Create New Excel"}
              </Button>
            </div>
          )}
        </Card>

        {/* Feature 2 & 3: Download / Import fallback */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Card className="p-4 space-y-3">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-foreground">
                Download Snapshot
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Save a multi-tab .xlsx copy anytime.
              </p>
            </div>
            <Button
              onClick={handleExport}
              variant="outline"
              size="sm"
              className="w-full text-xs"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export .xlsx
            </Button>
          </Card>

          <Card className="p-4 space-y-3">
            <div className="space-y-1">
              <h3 className="text-xs font-semibold text-foreground">
                Import File Copy
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Upload a .xlsx workbook to merge entries.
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
              size="sm"
              className="w-full text-xs"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              {isImporting ? "Importing..." : "Upload .xlsx"}
            </Button>
          </Card>
        </div>

        <div className="pt-1 flex justify-end">
          <Button size="sm" onClick={onClose} className="px-5 text-xs">
            Done
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
