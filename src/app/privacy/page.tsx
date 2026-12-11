import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Card } from "@/components/ui/card";
import { ShieldCheck, Lock, FileSpreadsheet, ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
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
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full vellum-pill text-status-safe text-xs font-medium">
          <ShieldCheck className="w-4 h-4" />
          <span>India DPDP Act Compliant</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-foreground">
          Privacy Policy
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Your privacy and financial confidentiality are our non-negotiable core foundation.
        </p>
      </div>

      <div className="space-y-5 text-sm text-foreground/90 leading-relaxed">
        <Card className="p-6 space-y-3">
          <h2 className="font-serif text-2xl text-foreground">
            1. Our Privacy Philosophy
          </h2>
          <p className="text-muted-foreground">
            Vellum was built to respect user sovereignty over personal finance.
            Your money, spending habits, debts, and bills belong strictly to you.
            We do not monetize your data, run behavioral ads, or sell data to
            third parties.
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-serif text-2xl text-foreground">
            2. Google API Permissions &amp; Limited Use
          </h2>
          <div className="flex items-start gap-3 p-3.5 rounded-2xl vellum-pill text-xs text-muted-foreground">
            <FileSpreadsheet className="w-5 h-5 text-status-safe shrink-0 mt-0.5" />
            <p>
              When cloud sync is used, we request only{" "}
              <code className="tabular-mono text-foreground">
                https://www.googleapis.com/auth/drive.file
              </code>
              , accessing strictly files created by the app.
            </p>
          </div>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-serif text-2xl text-foreground">
            3. Cryptographic Token Protection
          </h2>
          <div className="flex items-start gap-3 p-3.5 rounded-2xl vellum-pill text-xs text-muted-foreground">
            <Lock className="w-5 h-5 text-foreground dark:text-primary shrink-0 mt-0.5" />
            <p>
              OAuth refresh tokens are encrypted at rest using{" "}
              <strong className="text-foreground">AES-256-GCM</strong> with a
              unique random initialization vector per entry.
            </p>
          </div>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-serif text-2xl text-foreground">
            4. Bill &amp; Receipt Scanning Privacy
          </h2>
          <p className="text-xs text-muted-foreground">
            Images are downscaled on your device before transmission, processed
            ephemerally for OCR extraction, and never persisted to server disks
            or databases.
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-serif text-2xl text-foreground">
            5. Portability &amp; Right to Erasure
          </h2>
          <p className="text-xs text-muted-foreground">
            You can export JSON, CSV, or Excel (.xlsx) backups or permanently
            erase your data anytime from Settings.
          </p>
        </Card>
      </div>
    </div>
  );
}
