"use client";

import * as React from "react";
import { formatINR } from "@/lib/finance";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AppNav } from "@/components/app-nav";
import {
  FileSpreadsheet,
  RefreshCw,
  Unlink,
  Link2,
  ExternalLink,
  Plus,
  Trash2,
  Download,
  AlertTriangle,
  Building2,
  Smartphone,
  Wallet,
  Check,
  CheckCircle2,
  Clock,
} from "lucide-react";

export default function SettingsPage() {
  const [sheetStatus, setSheetStatus] = React.useState<any>(null);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Sheet action states
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [sheetActionMsg, setSheetActionMsg] = React.useState<string | null>(null);

  // New Account state
  const [newAccName, setNewAccName] = React.useState("");
  const [newAccType, setNewAccType] = React.useState<"cash" | "bank" | "upi" | "wallet">("bank");
  const [newAccOpening, setNewAccOpening] = React.useState("0.00");
  const [isCreatingAccount, setIsCreatingAccount] = React.useState(false);

  // New Category state
  const [newCatName, setNewCatName] = React.useState("");
  const [newCatColor, setNewCatColor] = React.useState("#6366F1");
  const [newCatIcon, setNewCatIcon] = React.useState("Tag");
  const [isCreatingCategory, setIsCreatingCategory] = React.useState(false);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState("");
  const [isDeletingAccount, setIsDeletingAccount] = React.useState(false);

  const loadSettingsData = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const [sheetRes, accRes, catRes] = await Promise.all([
        fetch("/api/sheet/status"),
        fetch("/api/accounts"),
        fetch("/api/categories"),
      ]);

      if (sheetRes.ok) setSheetStatus(await sheetRes.json());
      if (accRes.ok) {
        const d = await accRes.json();
        setAccounts(d.accounts || []);
      }
      if (catRes.ok) {
        const d = await catRes.json();
        setCategories(d.categories || []);
      }
    } catch (err) {
      console.error("Error loading settings:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSettingsData();
  }, [loadSettingsData]);

  // Connect Google Sheet
  const handleConnectSheet = async () => {
    try {
      setIsSyncing(true);
      setSheetActionMsg("Connecting to Google Drive and creating spreadsheet...");
      const res = await fetch("/api/sheet/connect", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to connect Google Sheet");

      setSheetActionMsg("Connected successfully!");
      await loadSettingsData();
    } catch (err: any) {
      setSheetActionMsg(`Error: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Resync Sheet
  const handleResyncSheet = async () => {
    try {
      setIsSyncing(true);
      setSheetActionMsg("Resyncing all records from database to Google Sheets...");
      const res = await fetch("/api/sheet/resync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to resync Google Sheet");

      setSheetActionMsg("Sheet successfully rebuilt and synced!");
      await loadSettingsData();
    } catch (err: any) {
      setSheetActionMsg(`Error: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Disconnect Sheet
  const handleDisconnectSheet = async () => {
    if (
      !confirm(
        "Are you sure you want to disconnect Google Sheets sync? Your sheet in Drive will remain intact, but new transactions will no longer be mirrored."
      )
    )
      return;

    try {
      setIsSyncing(true);
      const res = await fetch("/api/sheet/disconnect", { method: "POST" });
      if (!res.ok) throw new Error("Failed to disconnect");

      setSheetActionMsg("Disconnected from Google Sheets.");
      await loadSettingsData();
    } catch (err: any) {
      setSheetActionMsg(`Error: ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // Create Account
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;

    try {
      setIsCreatingAccount(true);
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAccName.trim(),
          type: newAccType,
          openingBalance: newAccOpening,
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to create account");
      }

      setNewAccName("");
      setNewAccOpening("0.00");
      await loadSettingsData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsCreatingAccount(false);
    }
  };

  // Create Category
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    try {
      setIsCreatingCategory(true);
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCatName.trim(),
          color: newCatColor,
          icon: newCatIcon,
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to create category");
      }

      setNewCatName("");
      await loadSettingsData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsCreatingCategory(false);
    }
  };

  // Export JSON data
  const handleExportJSON = async () => {
    try {
      const res = await fetch("/api/account/export?format=json");
      if (!res.ok) throw new Error("Failed to export data");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SpendWise_Backup_${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err: any) {
      alert(err.message || "Export failed");
    }
  };

  // Export CSV data
  const handleExportAllCSV = async () => {
    try {
      const res = await fetch("/api/account/export?format=csv");
      if (!res.ok) throw new Error("Failed to export CSV");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SpendWise_All_Transactions_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err: any) {
      alert(err.message || "CSV export failed");
    }
  };

  // Delete Account
  const handleDeleteEntireAccount = async () => {
    if (deleteConfirmText !== "DELETE MY DATA") {
      alert("Please type 'DELETE MY DATA' to confirm.");
      return;
    }

    try {
      setIsDeletingAccount(true);
      const res = await fetch("/api/account/delete", { method: "POST" });
      if (!res.ok) throw new Error("Failed to delete account");
      window.location.href = "/login";
    } catch (err: any) {
      alert(err.message || "Account deletion failed");
      setIsDeletingAccount(false);
    }
  };

  return (
    <AppNav>
      <div className="container max-w-4xl py-6 sm:py-8 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Settings &amp; Preferences
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Manage Google Sheets mirroring, accounts, categories, and privacy.
          </p>
        </div>

        {/* Google Sheets Sync Card */}
        <Card className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Google Sheets Live Mirror
                </h2>
                <p className="text-xs text-muted-foreground">
                  One-way continuous sync to &ldquo;SpendWise Data&rdquo; in your Google Drive
                </p>
              </div>
            </div>

            <Badge
              variant={sheetStatus?.connected ? "income" : "outline"}
              className="w-fit"
            >
              {sheetStatus?.connected ? "Connected & Active" : "Not Connected"}
            </Badge>
          </div>

          {sheetStatus?.connected ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-white/40 dark:bg-card border border-border/50">
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Last Synced Time
                  </span>
                  <span className="font-semibold text-foreground mt-0.5 block">
                    {sheetStatus.lastSyncedAt
                      ? new Date(sheetStatus.lastSyncedAt).toLocaleString("en-IN")
                      : "Never"}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-white/40 dark:bg-card border border-border/50">
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Pending Sync Jobs
                  </span>
                  <span className="font-semibold text-foreground mt-0.5 block">
                    {sheetStatus.pendingCount || 0} queued
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-white/40 dark:bg-card border border-border/50">
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Failed Jobs
                  </span>
                  <span className="font-semibold text-foreground mt-0.5 block">
                    {sheetStatus.failedCount || 0} failed
                  </span>
                </div>
              </div>

              {sheetActionMsg && (
                <div className="p-3 rounded-2xl bg-primary/10 text-primary text-xs font-medium">
                  {sheetActionMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {sheetStatus.spreadsheetUrl && (
                  <a
                    href={sheetStatus.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="default" size="sm" className="rounded-2xl">
                      <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                      Open Google Sheet
                    </Button>
                  </a>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResyncSheet}
                  disabled={isSyncing}
                  className="rounded-2xl"
                >
                  <RefreshCw
                    className={cn(
                      "w-3.5 h-3.5 mr-1.5",
                      isSyncing && "animate-spin"
                    )}
                  />
                  Resync All from DB
                </Button>

                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDisconnectSheet}
                  disabled={isSyncing}
                  className="rounded-2xl"
                >
                  <Unlink className="w-3.5 h-3.5 mr-1.5" />
                  Disconnect
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                Connect your personal Google Drive to automatically mirror transactions,
                monthly formulas, and debt ledgers directly into a Google Sheet you own.
              </p>
              {sheetActionMsg && (
                <div className="p-3 rounded-2xl bg-primary/10 text-primary text-xs font-medium">
                  {sheetActionMsg}
                </div>
              )}
              <Button
                onClick={handleConnectSheet}
                disabled={isSyncing}
                size="sm"
                className="rounded-2xl"
              >
                <Link2 className="w-4 h-4 mr-1.5" />
                {isSyncing ? "Connecting..." : "Connect Google Sheet"}
              </Button>
            </div>
          )}
        </Card>

        {/* Accounts & Opening Balances Card */}
        <Card className="p-6 space-y-5">
          <div className="pb-3 border-b border-border/40">
            <h2 className="text-base font-bold text-foreground">
              Payment Accounts &amp; Opening Balances
            </h2>
            <p className="text-xs text-muted-foreground">
              Manage your Cash, Bank, UPI, and Wallet balances
            </p>
          </div>

          <div className="space-y-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="p-3.5 rounded-2xl bg-white/40 dark:bg-card border border-border/50 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-black/5 dark:bg-[#151722] flex items-center justify-center">
                    {acc.type === "bank" ? (
                      <Building2 className="w-4 h-4 text-primary" />
                    ) : acc.type === "upi" ? (
                      <Smartphone className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Wallet className="w-4 h-4 text-amber-500" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {acc.name}
                    </p>
                    <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                      {acc.type} &bull; Opening: {formatINR(acc.openingBalance)}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-sm font-extrabold text-foreground">
                    {formatINR(acc.balancePaise || "0", true)}
                  </span>
                  <span className="text-[10px] text-muted-foreground block">
                    Current Balance
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Add New Account Form */}
          <form
            onSubmit={handleCreateAccount}
            className="pt-3 border-t border-border/30 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                Account Name
              </label>
              <Input
                placeholder="e.g. SBI Savings"
                value={newAccName}
                onChange={(e) => setNewAccName(e.target.value)}
                className="h-10 text-xs"
                required
              />
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                Type
              </label>
              <Select
                value={newAccType}
                onChange={(e) => setNewAccType(e.target.value as any)}
                className="h-10 text-xs"
              >
                <option value="bank">Bank Account</option>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="wallet">Wallet</option>
              </Select>
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                Opening Balance (₹)
              </label>
              <Input
                type="text"
                placeholder="0.00"
                value={newAccOpening}
                onChange={(e) => setNewAccOpening(e.target.value)}
                className="h-10 text-xs"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={isCreatingAccount}
              size="sm"
              className="h-10 rounded-2xl"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Account
            </Button>
          </form>
        </Card>

        {/* Categories Card */}
        <Card className="p-6 space-y-5">
          <div className="pb-3 border-b border-border/40">
            <h2 className="text-base font-bold text-foreground">
              Expense &amp; Income Categories
            </h2>
            <p className="text-xs text-muted-foreground">
              Personalized categories for transaction classification
            </p>
          </div>

          <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1">
            {categories.map((c) => (
              <Badge
                key={c.id}
                variant="outline"
                className="text-xs py-1.5 px-3 flex items-center gap-2"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: c.color }}
                />
                <span>{c.name}</span>
                {c.isDefault && (
                  <span className="text-[9px] uppercase tracking-wider text-muted-foreground ml-1">
                    Default
                  </span>
                )}
              </Badge>
            ))}
          </div>

          {/* Add Category Form */}
          <form
            onSubmit={handleCreateCategory}
            className="pt-3 border-t border-border/30 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                Category Name
              </label>
              <Input
                placeholder="e.g. Subscriptions, Gym"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="h-10 text-xs"
                required
              />
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
                Color Tag
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newCatColor}
                  onChange={(e) => setNewCatColor(e.target.value)}
                  className="w-10 h-10 rounded-xl cursor-pointer bg-transparent border-0"
                />
                <Input
                  type="text"
                  value={newCatColor}
                  onChange={(e) => setNewCatColor(e.target.value)}
                  className="h-10 text-xs"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isCreatingCategory}
              size="sm"
              className="h-10 rounded-2xl"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Category
            </Button>
          </form>
        </Card>

        {/* Theme & Display Preferences Card */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Display Theme
              </h2>
              <p className="text-xs text-muted-foreground">
                Glassmorphism (Light) or Claymorphism (Dark)
              </p>
            </div>
            <ThemeToggle />
          </div>
        </Card>

        {/* Data Ownership & Privacy (Exports + Account Deletion) */}
        <Card className="p-6 space-y-5 border-destructive/20">
          <div className="pb-3 border-b border-border/40">
            <h2 className="text-base font-bold text-foreground">
              Data Privacy &amp; Portability
            </h2>
            <p className="text-xs text-muted-foreground">
              You own your data. Download offline copies or delete your account anytime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportJSON}
              className="rounded-2xl"
            >
              <Download className="w-4 h-4 mr-1.5" />
              Download Full JSON Backup
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportAllCSV}
              className="rounded-2xl"
            >
              <Download className="w-4 h-4 mr-1.5" />
              Download All Transactions CSV
            </Button>
          </div>

          <div className="pt-4 border-t border-border/30">
            <h3 className="text-xs font-bold uppercase tracking-wider text-destructive mb-1">
              Danger Zone
            </h3>
            <p className="text-xs text-muted-foreground mb-3">
              Hard-delete your SpendWise account, stored tokens, categories, and all transactions.
              This cannot be undone.
            </p>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteModalOpen(true)}
              className="rounded-2xl"
            >
              <Trash2 className="w-4 h-4 mr-1.5" />
              Delete Account &amp; Data
            </Button>
          </div>
        </Card>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <Card className="p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-destructive">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-bold">Hard Delete Account?</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              This will permanently wipe your user profile, encrypted tokens,
              accounts, categories, and all transaction history from our PostgreSQL database.
            </p>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-foreground">
                Type &ldquo;DELETE MY DATA&rdquo; to confirm:
              </label>
              <Input
                placeholder="DELETE MY DATA"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={
                  deleteConfirmText !== "DELETE MY DATA" || isDeletingAccount
                }
                onClick={handleDeleteEntireAccount}
              >
                {isDeletingAccount ? "Deleting..." : "Permanently Delete"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </AppNav>
  );
}
