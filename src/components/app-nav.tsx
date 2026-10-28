"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Receipt,
  PieChart,
  Settings,
  Plus,
  LogOut,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface AppNavProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  onOpenQuickAdd?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: Receipt },
  { href: "/reports", label: "Reports", icon: PieChart },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav({ user, onOpenQuickAdd, children }: AppNavProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col md:flex-row pb-20 md:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col justify-between w-64 lg:w-72 shrink-0 border-r border-border/40 p-6 bg-white/40 dark:bg-[#161824]/80 backdrop-blur-xl">
        <div className="space-y-8">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2.5 font-bold text-xl tracking-tight">
            <div className="w-10 h-10 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-lg shadow-sm">
              ₹
            </div>
            <div className="flex flex-col">
              <span className="leading-tight">SpendWise</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                Privacy First
              </span>
            </div>
          </Link>

          {/* Quick Add Button */}
          {onOpenQuickAdd && (
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="w-full h-12 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md dark:shadow-clay-btn transition-all active:scale-95 hover:opacity-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Log Transaction</span>
            </button>
          )}

          {/* Navigation links */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-150",
                    isActive
                      ? "bg-white text-slate-900 shadow-sm dark:bg-card dark:text-foreground dark:shadow-clay-btn"
                      : "text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User profile & footer controls */}
        <div className="pt-6 border-t border-border/40 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Theme</span>
            <ThemeToggle />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {user?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name || "User"}
                  className="w-8 h-8 rounded-full border border-border/50 shrink-0 object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                  {user?.name ? user.name[0].toUpperCase() : "U"}
                </div>
              )}
              <div className="min-w-0 flex flex-col">
                <span className="text-xs font-semibold truncate text-foreground">
                  {user?.name || "Account"}
                </span>
                <span className="text-[10px] text-muted-foreground truncate">
                  {user?.email || ""}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              title="Sign Out"
              aria-label="Sign out"
              className="p-2 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-border/40 bg-white/80 dark:bg-[#161824]/90 backdrop-blur-2xl flex items-center justify-around px-2 shadow-lg"
      >
        <Link
          href="/dashboard"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-3 text-[10px] font-semibold transition-colors",
            pathname === "/dashboard"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span>Home</span>
        </Link>

        <Link
          href="/transactions"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-3 text-[10px] font-semibold transition-colors",
            pathname === "/transactions"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Receipt className="w-5 h-5 mb-0.5" />
          <span>Passbook</span>
        </Link>

        {/* Center Floating Plus on Mobile */}
        {onOpenQuickAdd && (
          <button
            type="button"
            onClick={onOpenQuickAdd}
            aria-label="Add transaction"
            className="w-12 h-12 -mt-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg dark:shadow-clay-card active:scale-95 transition-transform"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        )}

        <Link
          href="/reports"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-3 text-[10px] font-semibold transition-colors",
            pathname === "/reports"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <PieChart className="w-5 h-5 mb-0.5" />
          <span>Reports</span>
        </Link>

        <Link
          href="/settings"
          className={cn(
            "flex flex-col items-center justify-center py-1 px-3 text-[10px] font-semibold transition-colors",
            pathname === "/settings"
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Settings className="w-5 h-5 mb-0.5" />
          <span>Settings</span>
        </Link>
      </nav>
    </div>
  );
}
