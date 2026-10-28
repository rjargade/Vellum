import Link from "next/link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ShieldCheck, Lock, FileSpreadsheet, ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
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
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" />
          <span>India DPDP Act Compliant</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Last updated: October 2026 &bull; Your privacy and financial confidentiality are our non-negotiable core foundation.
        </p>
      </div>

      <div className="space-y-6 text-sm text-foreground/90 leading-relaxed">
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">1. Our Privacy Philosophy</h2>
          <p>
            SpendWise was built from the ground up to respect user sovereignty over personal finance.
            We operate under the fundamental principle that your money, spending habits, debts, and bills
            belong strictly to you. We do not monetize your data, run behavioral ads, or sell data to brokers,
            lending apps, or credit bureaus.
          </p>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">2. Google API Permissions &amp; Limited Use Disclosure</h2>
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-primary/10 text-primary text-xs">
            <FileSpreadsheet className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              SpendWise explicitly requests only the <code>https://www.googleapis.com/auth/drive.file</code> scope.
              This restricted scope gives SpendWise permission to access <strong>ONLY files that SpendWise itself created</strong> (&ldquo;SpendWise Data&rdquo;).
              SpendWise cannot view, read, modify, or delete any of your personal Drive files, Google Docs, photos, or documents.
            </p>
          </div>
          <p>
            SpendWise&rsquo;s use and transfer to any other app of information received from Google APIs
            will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="underline font-semibold text-primary">Google API Services User Data Policy</a>,
            including the Limited Use requirements.
          </p>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">3. Cryptographic Token Protection</h2>
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-500/10 text-emerald-500 text-xs">
            <Lock className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              Your Google OAuth refresh token is encrypted at rest using military-grade <strong>AES-256-GCM</strong> encryption with a unique random initialization vector (IV) per entry. It is decrypted in memory solely when performing an authorized background sync to your own spreadsheet.
            </p>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">4. Bill &amp; Receipt Scanning Privacy</h2>
          <p>
            When you photograph a physical receipt or upload a UPI screenshot:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-muted-foreground">
            <li>Images are downscaled on your local device before transmission to minimize data transfer.</li>
            <li>Images are processed ephemeral-only via secure API strictly to parse structured receipt data (merchant, amount, items).</li>
            <li>We <strong>NEVER persist or store your image files</strong> on our database or disks. Once OCR extraction is completed, the image is immediately discarded.</li>
            <li>No personal or sensitive receipt data is logged to server diagnostics.</li>
          </ul>
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground">5. Your Rights: Export and Right to Erasure (DPDP Act)</h2>
          <p>
            Under the Digital Personal Data Protection (DPDP) Act of India, you hold full rights to your data:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-muted-foreground">
            <li><strong>Portability:</strong> You can download a complete offline JSON or CSV backup of all your transactions and account balances at any time in Settings.</li>
            <li><strong>Permanent Erasure:</strong> You can hard-delete your SpendWise account directly from the Settings screen. This permanently wipes your user profile, encrypted tokens, accounts, categories, and all transaction history from our database immediately.</li>
          </ul>
        </Card>
      </div>

      <footer className="pt-6 border-t border-border/40 text-center text-xs text-muted-foreground">
        Questions about our privacy practices? Contact privacy@spendwise.in &bull; &copy; {new Date().getFullYear()} SpendWise
      </footer>
    </div>
  );
}
