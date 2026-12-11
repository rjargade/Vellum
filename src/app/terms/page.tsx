import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Card } from "@/components/ui/card";
import { ArrowLeft, AlertCircle } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="min-h-screen py-10 px-4 sm:px-8 max-w-4xl mx-auto space-y-8">
      <header className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-6">
        <Link
          href="/"
          className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Vellum
        </Link>
        <ThemeToggle />
      </header>

      <div className="space-y-3">
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-foreground">
          Terms of Service
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Please review these terms before using Vellum.
        </p>
      </div>

      <div className="space-y-5 text-sm text-foreground/90 leading-relaxed">
        <Card className="p-6 space-y-3">
          <h2 className="font-serif text-2xl text-foreground">
            1. Acceptance of Terms
          </h2>
          <p className="text-xs text-muted-foreground">
            By accessing or using Vellum, you agree to be bound by these Terms
            of Service.
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-serif text-2xl text-foreground">
            2. Financial Advisory Disclaimer (Not SEBI Registered)
          </h2>
          <div className="flex items-start gap-3 p-3.5 rounded-2xl vellum-pill text-status-warning text-xs">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              Vellum is a personal bookkeeping and informal debt tracking tool.
              It is NOT a registered investment advisor or financial planner
              under SEBI.
            </p>
          </div>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-serif text-2xl text-foreground">
            3. Data Sovereignty &amp; Account Deletion
          </h2>
          <p className="text-xs text-muted-foreground">
            You retain full ownership of your local browser storage, Excel
            workbooks, and exported backups, and may clear or delete your data
            at any time.
          </p>
        </Card>
      </div>
    </div>
  );
}
