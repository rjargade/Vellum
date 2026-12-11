"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { sanitizeCallbackUrl } from "@/lib/ledger-helpers";
import {
  ShieldCheck,
  FileSpreadsheet,
  Lock,
  AlertCircle,
} from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const callbackUrl = sanitizeCallbackUrl(searchParams.get("callbackUrl"));

  const [isLoading, setIsLoading] = React.useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      await signIn("google", { callbackUrl });
    } catch (err) {
      console.error("Sign in error:", err);
      setIsLoading(false);
    }
  };

  return (
    <Card className="p-8 sm:p-10 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="font-serif text-3xl tracking-tight text-foreground">
          Sign in to Vellum
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Optional cloud sync for your personal expense ledger and Google Drive workbook.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-status-overspend/10 text-status-overspend text-xs font-medium border border-status-overspend/25">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            {error === "OAuthSignin" || error === "OAuthCallback"
              ? "Authentication failed. Please try signing in again."
              : `Sign in error: ${error}`}
          </span>
        </div>
      )}

      <Button
        className="w-full h-12 text-sm font-semibold rounded-2xl flex items-center justify-center gap-3"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
      >
        {isLoading ? (
          <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
        ) : (
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
        )}
        <span>Continue with Google</span>
      </Button>

      <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5 text-xs text-muted-foreground">
        <div className="flex items-start gap-2.5">
          <FileSpreadsheet className="w-4 h-4 text-status-safe shrink-0 mt-0.5" />
          <p>
            <strong className="text-foreground">Drive File Scope Only:</strong>{" "}
            Accesses only spreadsheets created by this app.
          </p>
        </div>

        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-foreground dark:text-primary shrink-0 mt-0.5" />
          <p>
            <strong className="text-foreground">Encrypted Tokens:</strong>{" "}
            OAuth refresh tokens are encrypted with AES-256-GCM.
          </p>
        </div>

        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-status-warning shrink-0 mt-0.5" />
          <p>
            <strong className="text-foreground">Data Ownership:</strong>{" "}
            Export or delete your data anytime.
          </p>
        </div>
      </div>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between p-5 sm:p-8">
      <header className="flex items-center justify-between max-w-4xl mx-auto w-full">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-serif text-3xl tracking-tight text-foreground">
            Vellum
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
        </Link>
        <ThemeToggle />
      </header>

      <main className="max-w-md w-full mx-auto my-auto py-8">
        <Suspense
          fallback={
            <div className="p-8 rounded-3xl vellum-inset-track animate-pulse h-96 w-full" />
          }
        >
          <LoginForm />
        </Suspense>
      </main>

      <footer className="text-center text-xs text-muted-foreground py-4">
        By signing in, you agree to our{" "}
        <Link href="/terms" className="underline hover:text-foreground">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline hover:text-foreground">
          Privacy Policy
        </Link>
        .
      </footer>
    </div>
  );
}
