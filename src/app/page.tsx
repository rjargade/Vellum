import Link from "next/link";
import { Sparkles, ArrowRight, FileSpreadsheet, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col justify-between p-6 sm:p-12">
      <header className="flex items-center justify-between max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
          <div className="w-9 h-9 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-base shadow-sm">
            ₹
          </div>
          <span>SpendWise</span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/dashboard">
            <Button size="sm" variant="default" className="rounded-xl shadow-sm">
              Open App <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </Link>
        </div>
      </header>

      <section className="max-w-3xl mx-auto text-center my-auto py-16 space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold border border-emerald-500/20">
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Zero-Server &bull; Direct Excel Auto-Append &bull; 100% Offline</span>
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Your personal expense tracker with direct Excel synchronization.
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
          Log daily transactions, split with friends, calculate live totals, and automatically append every entry directly into your personal Excel (.xlsx) workbook on your computer.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link href="/dashboard">
            <Button size="lg" className="rounded-full shadow-lg h-12 px-8 text-sm font-semibold">
              Launch SpendWise Dashboard <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          <Link href="/design-preview">
            <Button size="lg" variant="outline" className="rounded-full h-12 px-6 text-sm">
              Explore Design System
            </Button>
          </Link>
        </div>

        {/* Feature Pills */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 text-left max-w-2xl mx-auto">
          <div className="p-4 rounded-2xl bg-white/40 dark:bg-card border border-border/50">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
              <span>Direct Excel Sync</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Links to your local .xlsx file on disk and auto-appends every transaction you record.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/40 dark:bg-card border border-border/50">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span>Zero-Server Privacy</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              No database server, no login required. Data stays 100% on your device and in your Excel file.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/40 dark:bg-card border border-border/50">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Instant Setup</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Open source &amp; ready to use immediately with zero configuration or complex cloud setup.
            </p>
          </div>
        </div>
      </section>

      <footer className="max-w-5xl mx-auto w-full border-t border-border/40 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-4">
        <p>&copy; {new Date().getFullYear()} SpendWise India &bull; Open Source &bull; Excel-Based.</p>
        <div className="flex gap-4">
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/design-preview" className="hover:underline">Design Preview</Link>
        </div>
      </footer>
    </main>
  );
}
