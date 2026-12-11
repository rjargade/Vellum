import Link from "next/link";
import { ArrowRight, FileSpreadsheet, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col justify-between p-6 sm:p-10">
      <header className="flex items-center justify-between max-w-5xl mx-auto w-full">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-serif text-3xl tracking-tight text-foreground">
            Vellum
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/dashboard">
            <Button size="sm" className="rounded-2xl">
              Open Ledger <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </Link>
        </div>
      </header>

      <section className="max-w-3xl mx-auto text-center my-auto py-16 space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full vellum-pill text-xs font-medium text-muted-foreground">
          <FileSpreadsheet className="w-3.5 h-3.5 text-status-safe" />
          <span>Local-First &middot; Direct Excel Auto-Append &middot; Offline Ready</span>
        </div>

        <h1 className="font-serif text-5xl sm:text-7xl tracking-tight leading-[1.05] text-foreground">
          A tactile ledger for daily expenses &amp; personal splits.
        </h1>

        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
          Log daily entries in seconds, track category budgets with exact{" "}
          <span className="tabular-mono">₹</span> precision, and sync directly
          into your personal Excel workbook on disk.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
          <Link href="/dashboard">
            <Button size="lg" className="rounded-2xl px-8">
              Launch Vellum Ledger <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          <Link href="/design-preview">
            <Button size="lg" variant="outline" className="rounded-2xl px-6">
              Design System
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 text-left max-w-3xl mx-auto">
          <div className="vellum-surface rounded-3xl p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <FileSpreadsheet className="w-4 h-4 text-status-safe" />
              <span>Direct Excel Sync</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Links to your local .xlsx workbook and updates rows automatically.
            </p>
          </div>

          <div className="vellum-surface rounded-3xl p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <ShieldCheck className="w-4 h-4 text-foreground dark:text-primary" />
              <span>Zero-Server Privacy</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your ledger remains on your device with exact integer paise math.
            </p>
          </div>

          <div className="vellum-surface rounded-3xl p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Zap className="w-4 h-4 text-status-warning" />
              <span>Instant Logging</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Slide-over drawer, receipt OCR, and 1-click split settlements.
            </p>
          </div>
        </div>
      </section>

      <footer className="max-w-5xl mx-auto w-full border-t border-black/[0.08] dark:border-white/[0.08] pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-4">
        <p>&copy; {new Date().getFullYear()} Vellum &middot; Personal Expense Ledger.</p>
        <div className="flex gap-5">
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
          <Link href="/design-preview" className="hover:text-foreground">
            Design Preview
          </Link>
        </div>
      </footer>
    </main>
  );
}
