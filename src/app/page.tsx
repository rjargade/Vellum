import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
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
          <Link href="/login">
            <Button size="sm" variant="default">Sign In</Button>
          </Link>
        </div>
      </header>

      <section className="max-w-3xl mx-auto text-center my-auto py-16 space-y-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Privacy-First Expense Tracking for India</span>
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Track expenses &amp; debts without surrendering your privacy.
        </h1>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto">
          Log daily transactions, split with friends, scan UPI screenshots &amp; bills, and mirror data securely to your personal Google Sheet.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link href="/login">
            <Button size="lg" className="rounded-full shadow-lg">
              Get Started with Google <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          <Link href="/design-preview">
            <Button size="lg" variant="outline" className="rounded-full">
              Explore Design System
            </Button>
          </Link>
        </div>
      </section>

      <footer className="max-w-5xl mx-auto w-full border-t border-border/40 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-4">
        <p>&copy; {new Date().getFullYear()} SpendWise India. Privacy First.</p>
        <div className="flex gap-4">
          <Link href="/privacy" className="hover:underline">Privacy</Link>
          <Link href="/terms" className="hover:underline">Terms</Link>
          <Link href="/design-preview" className="hover:underline">Design Preview</Link>
        </div>
      </footer>
    </main>
  );
}
