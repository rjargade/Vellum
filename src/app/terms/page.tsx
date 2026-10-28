import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Card } from "@/components/ui/card";
import { ArrowLeft, AlertCircle } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="min-h-screen py-10 px-4 sm:px-8 max-w-4xl mx-auto space-y-8">
      <header className="flex items-center justify-between border-b border-border/40 pb-6">
        <Link href="/" className="inline-flex items-center text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to SpendWise
        </Link>
        <ThemeToggle />
      </header>

      <div className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Terms of Service
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Last updated: October 2026 &bull; Please review these terms before using SpendWise.
        </p>
      </div>

      <div className="space-y-6 text-sm text-foreground/90 leading-relaxed">
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">1. Acceptance of Terms</h2>
          <p>
            By accessing or using SpendWise (&ldquo;the Service&rdquo;), you agree to be bound by these Terms of Service. If you disagree with any part of these terms, you may not use the Service.
          </p>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">2. Financial Advisory Disclaimer (Not SEBI Registered)</h2>
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              SpendWise is an informational software utility designed solely for personal bookkeeping, daily expense categorization, and informal debt tracking. SpendWise is <strong>NOT a registered investment advisor, portfolio manager, or financial planner under the Securities and Exchange Board of India (SEBI)</strong>. Nothing on the platform constitutes financial, tax, or legal advice.
            </p>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">3. User Responsibilities &amp; Authentication</h2>
          <p>
            You are responsible for safeguarding your Google account credentials used to log in to SpendWise. You agree to use the service in compliance with applicable laws and not to use SpendWise for fraudulent, illegal, or abusive money laundering purposes.
          </p>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">4. Google Sheets Synchronization &amp; Third-Party Services</h2>
          <p>
            SpendWise facilitates one-way mirroring of your bookkeeping records to your personal Google Sheet in Google Drive. We do not guarantee uninterrupted availability of third-party Google APIs. You retain complete ownership of your Google Drive and spreadsheet contents.
          </p>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">5. Termination &amp; Account Deletion</h2>
          <p>
            You may terminate your account at any time using the self-service deletion option in Settings. Upon confirmation, all your personal data, transactions, and encrypted tokens will be permanently deleted from our servers.
          </p>
        </Card>
      </div>

      <footer className="pt-6 border-t border-border/40 text-center text-xs text-muted-foreground">
        For legal or terms queries: legal@spendwise.in &bull; &copy; {new Date().getFullYear()} SpendWise
      </footer>
    </div>
  );
}
