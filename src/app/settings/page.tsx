"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { formatINR } from "@/lib/finance";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AppNav } from "@/components/app-nav";
import { localStore } from "@/lib/local-store";

const ExcelHubModal = dynamic(
  () => import("@/components/excel-hub-modal").then((m) => m.ExcelHubModal),
  { ssr: false }
);
import {
  FileSpreadsheet,
  Download,
  Upload,
  Link2,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  User,
} from "lucide-react";

export default function SettingsPage() {
  const [excelModalOpen, setExcelModalOpen] = React.useState(false);
  const [linkedFileName, setLinkedFileName] = React.useState<string | null>(
    null
  );
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [profileName, setProfileName] = React.useState("My Ledger");
  const [anthropicKey, setAnthropicKey] = React.useState("");
  const [keySavedMsg, setKeySavedMsg] = React.useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = React.useState(false);

  const [newAccName, setNewAccName] = React.useState("");
  const [newAccType, setNewAccType] = React.useState<
    "cash" | "bank" | "upi" | "credit_card"
  >("bank");
  const [newAccBalance, setNewAccBalance] = React.useState("0.00");
  const [editingBalanceId, setEditingBalanceId] = React.useState<string | null>(null);
  const [editingBalanceVal, setEditingBalanceVal] = React.useState("");

  const [newCatName, setNewCatName] = React.useState("");
  const [newCatType, setNewCatType] = React.useState<"expense" | "income">(
    "expense"
  );

  const [resetModalOpen, setResetModalOpen] = React.useState(false);
  const [resetConfirmText, setResetConfirmText] = React.useState("");

  const loadSettingsData = React.useCallback(async () => {
    const rawAccs = localStore.getAccounts();
    const rawCats = localStore.getCategories();
    const profile = localStore.getUserProfile();
    const key = localStore.getAnthropicApiKey();
    const fileName = await localStore.getLinkedExcelFileName();

    setAccounts(rawAccs);
    setCategories(rawCats);
    setProfileName(profile.name);
    setAnthropicKey(key);
    setLinkedFileName(fileName);
  }, []);

  React.useEffect(() => {
    loadSettingsData();
  }, [loadSettingsData]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    localStore.updateUserProfile({ name: profileName });
    setProfileSavedMsg(true);
    setTimeout(() => setProfileSavedMsg(false), 2500);
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    localStore.setAnthropicApiKey(anthropicKey);
    setKeySavedMsg(true);
    setTimeout(() => setKeySavedMsg(false), 2500);
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;

    localStore.addAccount({
      name: newAccName.trim(),
      type: newAccType,
      initialBalance: newAccBalance || "0.00",
    });

    setNewAccName("");
    setNewAccBalance("0.00");
    loadSettingsData();
  };

  const handleSaveAccountBalance = (id: string) => {
    localStore.updateAccountBalance(id, editingBalanceVal || "0.00");
    setEditingBalanceId(null);
    loadSettingsData();
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const currentCats = localStore.getCategories();
    currentCats.push({
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      type: newCatType,
      icon: "Tag",
      color: newCatType === "income" ? "#15803D" : "#C2410C",
    });
    localStorage.setItem(
      "spendwise_local_categories_v2",
      JSON.stringify(currentCats)
    );

    setNewCatName("");
    loadSettingsData();
  };

  const handleExportJSON = () => {
    const data = {
      transactions: localStore.getTransactions(),
      accounts: localStore.getAccounts(),
      categories: localStore.getCategories(),
      profile: localStore.getUserProfile(),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Vellum_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmReset = () => {
    if (resetConfirmText !== "RESET ALL DATA") return;
    localStore.resetAllData();
    setResetModalOpen(false);
    window.location.reload();
  };

  return (
    <AppNav onDataChanged={loadSettingsData}>
      {excelModalOpen && (
        <ExcelHubModal
          open={excelModalOpen}
          onClose={() => {
            setExcelModalOpen(false);
            loadSettingsData();
          }}
          onDataChanged={loadSettingsData}
        />
      )}

      <div className="container max-w-4xl py-7 sm:py-10 space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-muted-foreground">
            Preferences &amp; Storage
          </p>
          <h1 className="font-serif text-4xl text-foreground tracking-tight mt-1">
            Settings
          </h1>
        </div>

        {/* Excel Integration */}
        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl vellum-pill text-status-safe flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-foreground">
                  Excel Workbook Sync
                </h2>
                <p className="text-xs text-muted-foreground">
                  Auto-append entries directly to a local .xlsx workbook
                </p>
              </div>
            </div>
            <Badge variant={linkedFileName ? "income" : "outline"}>
              {linkedFileName ? "Linked & Active" : "Manual Export"}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button size="sm" onClick={() => setExcelModalOpen(true)}>
              <Link2 className="w-3.5 h-3.5 mr-1.5" />
              {linkedFileName ? `Manage (${linkedFileName})` : "Open Excel Hub"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => localStore.exportToExcel()}
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Export .xlsx
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExcelModalOpen(true)}
            >
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Import .xlsx
            </Button>
          </div>
        </Card>

        {/* Ledger Profile */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="w-9 h-9 rounded-2xl vellum-pill text-foreground flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-foreground">
                Ledger Profile
              </h2>
              <p className="text-xs text-muted-foreground">
                Personalize your ledger display title
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="flex flex-col sm:flex-row gap-3">
            <Input
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="e.g. Personal Ledger"
              className="max-w-md text-sm"
            />
            <Button type="submit" size="sm" className="px-5 text-xs">
              Save Title
            </Button>
          </form>
          {profileSavedMsg && (
            <p className="text-xs text-status-safe font-medium flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Profile updated
            </p>
          )}
        </Card>

        {/* Optional Claude OCR Key */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl vellum-pill text-foreground dark:text-primary flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-foreground">
                  Receipt &amp; UPI OCR Key
                </h2>
                <p className="text-xs text-muted-foreground">
                  Optional Anthropic API key stored locally in your browser
                </p>
              </div>
            </div>
            <Badge variant="outline">Optional</Badge>
          </div>

          <form onSubmit={handleSaveApiKey} className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="password"
                value={anthropicKey}
                onChange={(e) => setAnthropicKey(e.target.value)}
                placeholder="sk-ant-api03-..."
                className="max-w-md text-sm tabular-mono"
              />
              <Button type="submit" size="sm" variant="outline" className="px-5 text-xs">
                Save Key
              </Button>
            </div>
            {keySavedMsg && (
              <p className="text-xs text-status-safe font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> API key saved locally
              </p>
            )}
          </form>
        </Card>

        {/* Accounts Management */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <h2 className="font-serif text-xl text-foreground">
              Accounts &amp; Wallets
            </h2>
            <span className="text-xs tabular-mono text-muted-foreground">
              {accounts.length} active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="p-3.5 rounded-2xl vellum-pill flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-foreground block truncate">
                    {acc.name}
                  </span>
                  <span className="text-[10px] text-muted-foreground uppercase">
                    {acc.type}
                  </span>
                </div>
                {editingBalanceId === acc.id ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      step="0.01"
                      value={editingBalanceVal}
                      onChange={(e) => setEditingBalanceVal(e.target.value)}
                      className="h-8 w-24 text-xs tabular-mono text-right px-2"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleSaveAccountBalance(acc.id)}
                      className="h-8 px-2.5 text-[11px]"
                    >
                      Save
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBalanceId(acc.id);
                      setEditingBalanceVal(acc.initialBalance || "0.00");
                    }}
                    title="Click to adjust opening balance"
                    className="text-xs font-medium tabular-mono text-foreground hover:underline"
                  >
                    {formatINR(acc.initialBalance || "0.00")}
                  </button>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateAccount}
            className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end"
          >
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                Account Name
              </label>
              <Input
                value={newAccName}
                onChange={(e) => setNewAccName(e.target.value)}
                placeholder="e.g. HDFC Salary"
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                Type
              </label>
              <Select
                value={newAccType}
                onChange={(e) => setNewAccType(e.target.value as any)}
                className="h-9 text-xs"
              >
                <option value="bank">Bank</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="credit_card">Card</option>
              </Select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                Opening (₹)
              </label>
              <Input
                type="number"
                step="0.01"
                value={newAccBalance}
                onChange={(e) => setNewAccBalance(e.target.value)}
                placeholder="0.00"
                className="h-9 text-xs tabular-mono"
              />
            </div>
            <Button type="submit" size="sm" className="h-9 text-xs">
              <Plus className="w-3.5 h-3.5 mr-1" /> Add
            </Button>
          </form>
        </Card>

        {/* Categories Management */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <h2 className="font-serif text-xl text-foreground">Categories</h2>
            <span className="text-xs tabular-mono text-muted-foreground">
              {categories.length} total
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full vellum-pill text-xs font-medium"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.name}</span>
                <span className="text-[10px] text-muted-foreground uppercase">
                  ({cat.type})
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateCategory}
            className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
          >
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                New Category
              </label>
              <Input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="e.g. Subscriptions"
                className="h-9 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                Type
              </label>
              <Select
                value={newCatType}
                onChange={(e) => setNewCatType(e.target.value as any)}
                className="h-9 text-xs"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </Select>
            </div>
            <Button type="submit" size="sm" className="h-9 text-xs">
              <Plus className="w-3.5 h-3.5 mr-1" /> Add
            </Button>
          </form>
        </Card>

        {/* Data Backup & Reset */}
        <Card className="p-6 space-y-4">
          <div className="pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <h2 className="font-serif text-xl text-foreground">
              Data Backup &amp; Reset
            </h2>
            <p className="text-xs text-muted-foreground">
              Download portable backups or clear browser storage
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" size="sm" onClick={handleExportJSON}>
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export JSON Backup
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => localStore.exportToExcel()}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" /> Export Excel (.xlsx)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setResetModalOpen(true)}
              className="text-status-overspend ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Reset Local Data
            </Button>
          </div>
        </Card>
      </div>

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
        >
          <Card data-lenis-prevent className="w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3 text-status-overspend">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-serif text-2xl">Confirm Local Reset</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              This permanently clears all transactions, accounts, and categories
              in browser storage. Exported Excel files on disk are unaffected.
            </p>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Type <span className="tabular-mono font-semibold">RESET ALL DATA</span> to confirm:
              </label>
              <Input
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="RESET ALL DATA"
                className="text-sm tabular-mono"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setResetModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleConfirmReset}
                disabled={resetConfirmText !== "RESET ALL DATA"}
              >
                Confirm Wipe
              </Button>
            </div>
          </Card>
        </div>
      )}
    </AppNav>
  );
}
