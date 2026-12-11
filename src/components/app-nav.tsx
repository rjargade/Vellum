"use client";

import * as React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
  FileSpreadsheet,
  LayoutDashboard,
  Receipt,
  PieChart,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { localStore } from "@/lib/local-store";

const ExcelHubModal = dynamic(
  () => import("./excel-hub-modal").then((m) => m.ExcelHubModal),
  { ssr: false }
);

const VellumGuide = dynamic(
  () => import("./vellum-guide").then((m) => m.VellumGuide),
  { ssr: false }
);

interface AppNavProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  onOpenQuickAdd?: () => void;
  onDataChanged?: () => void;
  selectedMonth?: string; // YYYY-MM
  onMonthChange?: (month: string) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Ledger", icon: LayoutDashboard },
  { href: "/transactions", label: "Passbook", icon: Receipt },
  { href: "/reports", label: "Reports", icon: PieChart },
  { href: "/settings", label: "Settings", icon: Settings },
];

function shiftYearMonth(ym: string, delta: number): string {
  const [yStr, mStr] = ym.split("-");
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(y) || isNaN(m)) return ym;
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(ym: string): string {
  const [yStr, mStr] = ym.split("-");
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(y) || isNaN(m)) return ym;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function AppNav({
  onOpenQuickAdd,
  onDataChanged,
  selectedMonth,
  onMonthChange,
  searchQuery,
  onSearchChange,
  children,
}: AppNavProps) {
  const pathname = usePathname();
  const [excelModalOpen, setExcelModalOpen] = React.useState(false);
  const [linkedFile, setLinkedFile] = React.useState<string | null>(null);

  React.useEffect(() => {
    const refreshLinked = () => {
      localStore.getLinkedExcelFileName().then(setLinkedFile);
    };
    refreshLinked();
    const openHub = () => setExcelModalOpen(true);
    window.addEventListener("vellum-open-excel-hub", openHub);
    window.addEventListener("vellum-excel-linked", refreshLinked);
    return () => {
      window.removeEventListener("vellum-open-excel-hub", openHub);
      window.removeEventListener("vellum-excel-linked", refreshLinked);
    };
  }, [excelModalOpen]);

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-10">
      {excelModalOpen && (
        <ExcelHubModal
          open={excelModalOpen}
          onClose={() => {
            setExcelModalOpen(false);
            localStore.getLinkedExcelFileName().then(setLinkedFile);
          }}
          onDataChanged={onDataChanged}
        />
      )}

      {/* Top Editorial Utility Bar */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] dark:border-white/[0.08] bg-[#EFECE6]/85 dark:bg-[#09090B]/80 backdrop-blur-xl">
        <div className="container max-w-6xl py-3.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Vellum Brand Wordmark & Subtle Page Navigation */}
          <div className="flex items-center gap-5 lg:gap-7">
            <Link
              href="/dashboard"
              className="flex items-baseline gap-2 group focus-visible:outline-none"
            >
              <span className="font-serif text-3xl tracking-tight text-foreground leading-none">
                Vellum
              </span>
              <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-primary mb-1" />
            </Link>

            <nav aria-label="Primary" className="hidden md:flex items-center gap-1 p-1 rounded-2xl vellum-inset-track">
              {NAV_ITEMS.map(({ href, label }) => {
                const isActive = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "relative px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors",
                      isActive
                        ? "text-primary-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="vellum-nav-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl vellum-cta"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Month Switcher, Search, Excel Pill, Theme Toggle, + Log Entry */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {selectedMonth && onMonthChange && (
              <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-2xl vellum-pill">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onMonthChange(shiftYearMonth(selectedMonth, -1))}
                  aria-label="Previous month"
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </motion.button>
                <span className="px-2 text-xs font-medium tabular-mono text-foreground min-w-[76px] text-center">
                  {formatMonthLabel(selectedMonth)}
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onMonthChange(shiftYearMonth(selectedMonth, 1))}
                  aria-label="Next month"
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </motion.button>
              </div>
            )}

            {onSearchChange !== undefined && (
              <div className="relative hidden sm:block w-44 lg:w-56">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery || ""}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search entries..."
                  aria-label="Search ledger entries"
                  className="w-full h-9 pl-8 pr-3 rounded-2xl text-xs vellum-pill text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.975 }}
              onClick={() => setExcelModalOpen(true)}
              title={linkedFile ? `Excel linked: ${linkedFile}` : "Excel Integration Hub"}
              aria-label="Excel sync hub"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-2xl vellum-pill text-xs font-medium text-foreground hover:opacity-90 transition-opacity"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-status-safe" />
              <span className="hidden lg:inline">
                {linkedFile ? "Synced" : "Excel"}
              </span>
              {linkedFile && (
                <span className="w-1.5 h-1.5 rounded-full bg-status-safe" />
              )}
            </motion.button>

            <ThemeToggle />

            {onOpenQuickAdd && (
              <Button
                type="button"
                size="sm"
                onClick={onOpenQuickAdd}
                className="h-9 rounded-2xl px-4 text-xs font-semibold gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.25]" />
                <span>Log Entry</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0">{children}</main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-black/[0.08] dark:border-white/[0.08] bg-[#F9F7F3]/95 dark:bg-[#09090B]/90 backdrop-blur-2xl flex items-center justify-around px-2"
      >
        <Link
          href="/dashboard"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-3 text-[10px] font-medium transition-colors",
            pathname === "/dashboard"
              ? "text-foreground dark:text-primary font-semibold"
              : "text-muted-foreground"
          )}
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span>Ledger</span>
        </Link>

        <Link
          href="/transactions"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-3 text-[10px] font-medium transition-colors",
            pathname === "/transactions"
              ? "text-foreground dark:text-primary font-semibold"
              : "text-muted-foreground"
          )}
        >
          <Receipt className="w-4 h-4 mb-0.5" />
          <span>Passbook</span>
        </Link>

        {onOpenQuickAdd && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onOpenQuickAdd}
            aria-label="Log entry"
            className="-mt-5 w-12 h-12 rounded-full vellum-cta flex items-center justify-center"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </motion.button>
        )}

        <Link
          href="/reports"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-3 text-[10px] font-medium transition-colors",
            pathname === "/reports"
              ? "text-foreground dark:text-primary font-semibold"
              : "text-muted-foreground"
          )}
        >
          <PieChart className="w-4 h-4 mb-0.5" />
          <span>Reports</span>
        </Link>

        <Link
          href="/settings"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-3 text-[10px] font-medium transition-colors",
            pathname === "/settings"
              ? "text-foreground dark:text-primary font-semibold"
              : "text-muted-foreground"
          )}
        >
          <Settings className="w-4 h-4 mb-0.5" />
          <span>Settings</span>
        </Link>
      </nav>

      <VellumGuide />
    </div>
  );
}
