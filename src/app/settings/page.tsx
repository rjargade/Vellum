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
import { ExcelHubModal } from "@/components/excel-hub-modal";
import { localStore } from "@/lib/local-store";
import {
  FileSpreadsheet,
  Download,
  FolderSync,
  Upload,
  Link2,
  Unlink,
  Plus,
  Trash2,
  AlertTriangle,
  Building2,
  Smartphone,
  Wallet,
  CheckCircle2,
  Key,
  User,
  Sparkles,
} from "lucide-react";

export default function SettingsPage() {
  const [excelModalOpen, setExcelModalOpen] = React.useState(false);
  const [linkedFileName, setLinkedFileName] = React.useState<string | null>(null);
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [categories, setCategories] = React.useState<any[]>([]);
  const [profileName, setProfileName] = React.useState("My Ledger");
  const [anthropicKey, setAnthropicKey] = React.useState("");
  const [keySavedMsg, setKeySavedMsg] = React.useState(false);

  // New Account state
  const [newAccName, setNewAccName] = React.useState("");
  const [newAccType, setNewAccType] = React.useState<"cash" | "bank" | "upi" | "credit_card">("bank");
  const [newAccOpening, setNewAccOpening] = React.useState("0.00");

  // New Category state
  const [newCatName, setNewCatName] = React.useState("");
  const [newCatColor, setNewCatColor] = React.useState("#6366F1");
  const [newCatType, setNewCatType] = React.useState<"expense" | "income">("expense");

  // Reset modal state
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

  // Profile Save
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    localStore.updateUserProfile({ name: profileName });
    alert("Profile saved successfully!");
  };

  // API Key Save
  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    localStore.setAnthropicApiKey(anthropicKey);
    setKeySavedMsg(true);
    setTimeout(() => setKeySavedMsg(false), 2500);
  };

  // Create Account
  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;

    localStore.addAccount({
      name: newAccName.trim(),
      type: newAccType,
      initialBalance: newAccOpening || "0.00",
    });

    setNewAccName("");
    setNewAccOpening("0.00");
    loadSettingsData();
  };

  // Create Category
  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const currentCats = localStore.getCategories();
    currentCats.push({
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      type: newCatType,
      icon: "Tag",
      color: newCatColor,
    });
    localStorage.setItem("spendwise_local_categories_v2", JSON.stringify(currentCats));

    setNewCatName("");
    loadSettingsData();
  };

  // Export JSON Backup
  const handleExportJSON = () => {
    const data = {
      transactions: localStore.getTransactions(),
      accounts: localStore.getAccounts(),
      categories: localStore.getCategories(),
      profile: localStore.getUserProfile(),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SpendWise_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Reset All Local Data
  const handleConfirmReset = () => {
    if (resetConfirmText !== "RESET ALL DATA") {
      alert("Please type 'RESET ALL DATA' exactly to confirm.");
      return;
    }

    localStore.resetAllData();
    setResetModalOpen(false);
    window.location.reload();
  };

  return (
    <AppNav onDataChanged={loadSettingsData}>
      <ExcelHubModal
        open={excelModalOpen}
        onClose={() => {
          setExcelModalOpen(false);
          loadSettingsData();
        }}
        onDataChanged={loadSettingsData}
      />

      <div className="container max-w-4xl py-6 sm:py-8 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Settings &amp; Preferences
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Zero-server, local-first configuration. Your data stays in your personal Excel file.
          </p>
        </div>

        {/* 1. Excel Integration Hub Card */}
        <Card className="p-6 space-y-5 border-l-4 border-l-emerald-500">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Excel Synchronization &amp; Storage
                </h2>
                <p className="text-xs text-muted-foreground">
                  Auto-append transactions directly to your local Excel (.xlsx) file
                </p>
              </div>
            </div>

            <Badge
              variant={linkedFileName ? "income" : "outline"}
              className="w-fit"
            >
              {linkedFileName ? "File Linked & Auto-Syncing" : "Standalone / Manual Export"}
            </Badge>
          </div>

          <div className="space-y-4">
            {linkedFileName ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <div>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      Linked: {linkedFileName}
                    </span>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      New entries in SpendWise automatically append to this Excel sheet on your disk.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => localStore.exportToExcel()}
                    className="h-8 text-xs rounded-xl"
                  >
                    <Download className="w-3.5 h-3.5 mr-1" /> Download
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setExcelModalOpen(true)}
                    className="h-8 text-xs rounded-xl"
                  >
                    Manage
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-white/40 dark:bg-card border border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-foreground">
                    Link Your Local Excel File
                  </span>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Connect an Excel workbook on your computer to enable continuous automatic appending.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => setExcelModalOpen(true)}
                    className="h-8 text-xs rounded-xl shadow-sm"
                  >
                    <Link2 className="w-3.5 h-3.5 mr-1" /> Open Excel Hub
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => localStore.exportToExcel()}
                className="text-xs rounded-xl"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Export Full Excel Workbook (.xlsx)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setExcelModalOpen(true)}
                className="text-xs rounded-xl"
              >
                <Upload className="w-3.5 h-3.5 mr-1.5" />
                Import Existing Excel
              </Button>
            </div>
          </div>
        </Card>

        {/* 2. User Profile / Ledger Personalization */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-border/40">
            <div className="w-9 h-9 rounded-2xl bg-primary/15 text-primary flex items-center justify-center font-bold">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">Ledger Profile</h2>
              <p className="text-xs text-muted-foreground">Customize your personal ledger title</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="flex flex-col sm:flex-row gap-3">
            <Input
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="e.g. Jayant's Ledger"
              className="max-w-md text-sm"
            />
            <Button type="submit" size="sm" className="rounded-xl px-5 text-xs">
              Save Title
            </Button>
          </form>
        </Card>

        {/* 3. Anthropic Claude API Key (Optional for OCR) */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/40">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-purple-500/15 text-purple-500 flex items-center justify-center font-bold">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">
                  Receipt &amp; UPI OCR Scanning Key (Optional)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Provide your own Claude API key to scan physical receipts and UPI screenshots
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-[10px]">
              Optional
            </Badge>
          </div>

          <form onSubmit={handleSaveApiKey} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                type="password"
                value={anthropicKey}
                onChange={(e) => setAnthropicKey(e.target.value)}
                placeholder="sk-ant-api03-..."
                className="max-w-md text-sm font-mono"
              />
              <Button type="submit" size="sm" variant="outline" className="rounded-xl px-5 text-xs">
                Save Key
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Stored strictly inside your browser&apos;s local storage. Never sent to any server.
            </p>
            {keySavedMsg && (
              <p className="text-xs text-emerald-500 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> API key saved locally!
              </p>
            )}
          </form>
        </Card>

        {/* 4. Accounts Management */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-border/40">
            <h2 className="text-base font-bold text-foreground">Accounts &amp; Wallets</h2>
            <span className="text-xs text-muted-foreground">{accounts.length} configured</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="p-3.5 rounded-2xl bg-white/40 dark:bg-card border border-border/50 flex items-center justify-between"
              >
                <div>
                  <span className="text-xs font-bold text-foreground block">{acc.name}</span>
                  <span className="text-[10px] text-muted-foreground uppercase">{acc.type}</span>
                </div>
                <span className="text-xs font-bold text-foreground">
                  Opening: ₹{parseFloat(acc.initialBalance || "0").toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateAccount} className="pt-2 border-t border-border/30 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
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
                <option value="bank">Bank Account</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="credit_card">Credit Card</option>
              </Select>
            </div>
            <Button type="submit" size="sm" className="h-9 text-xs rounded-xl">
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Account
            </Button>
          </form>
        </Card>

        {/* 5. Categories Management */}
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-border/40">
            <h2 className="text-base font-bold text-foreground">Spending &amp; Income Categories</h2>
            <span className="text-xs text-muted-foreground">{categories.length} total</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/50 text-xs font-semibold"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.name}</span>
                <span className="text-[10px] text-muted-foreground uppercase ml-1">
                  ({cat.type})
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateCategory} className="pt-2 border-t border-border/30 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                New Category Name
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
            <Button type="submit" size="sm" className="h-9 text-xs rounded-xl">
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Category
            </Button>
          </form>
        </Card>

        {/* 6. Data Backup & Reset */}
        <Card className="p-6 space-y-4 border-destructive/30">
          <div className="flex items-center justify-between pb-3 border-b border-border/40">
            <div>
              <h2 className="text-base font-bold text-foreground">Data Sovereignty &amp; Reset</h2>
              <p className="text-xs text-muted-foreground">
                Export offline backup or wipe local storage
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportJSON}
              className="text-xs rounded-xl"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export Offline JSON Backup
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => localStore.exportToExcel()}
              className="text-xs rounded-xl"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" /> Export Excel (.xlsx)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setResetModalOpen(true)}
              className="text-xs rounded-xl text-destructive hover:bg-destructive/10 border-destructive/40 ml-auto"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Reset Local Data
            </Button>
          </div>
        </Card>
      </div>

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <Card className="w-full max-w-md p-6 space-y-4 border-destructive">
            <div className="flex items-center gap-3 text-destructive">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold">Confirm Local Data Reset</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              This will permanently wipe all local transactions, accounts, and categories stored in your browser. If you have an exported Excel file, that file will not be affected.
            </p>
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">
                Type <span className="text-destructive font-mono">RESET ALL DATA</span> to confirm:
              </label>
              <Input
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="RESET ALL DATA"
                className="text-sm font-mono"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setResetModalOpen(false)}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleConfirmReset}
                disabled={resetConfirmText !== "RESET ALL DATA"}
                className="rounded-xl text-xs"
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
